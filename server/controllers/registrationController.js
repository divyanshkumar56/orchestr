const { EventBooking } = require("../models/EventBooking");
const Registration = require("../models/Registration");
const {
  registerStudentForEvent,
  cancelRegistrationAndPromote,
} = require("../services/registrationService");
const {
  createCertificatePdfStream,
  getCertificateCode,
} = require("../services/certificateStream");
const crypto = require("crypto");
const auditBus = require("../services/auditBus");

// POST /api/events/:eventId/register
async function registerForEvent(req, res, next) {
  try {
    const result = await registerStudentForEvent(req.params.eventId, req.user._id);
    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

// PATCH /api/registrations/:id/cancel
async function cancelMyRegistration(req, res, next) {
  try {
    const result = await cancelRegistrationAndPromote(req.params.id, req.user._id);
    return res.json(result);
  } catch (err) {
    next(err);
  }
}

// GET /api/registrations/me — Student's tickets (with live FIFO waitlist position)
async function listMyRegistrations(req, res, next) {
  try {
    const registrations = await Registration.find({ studentId: req.user._id })
      .populate({
        path: "eventId",
        select: "title clubName startTime endTime status requestedSeats confirmedCount venueId",
        populate: { path: "venueId", select: "name building" },
      })
      .sort({ createdAt: -1 })
      .lean();

    await Promise.all(
      registrations
        .filter((r) => r.status === "WAITLISTED")
        .map(async (r) => {
          const ahead = await Registration.countDocuments({
            eventId: r.eventId?._id || r.eventId,
            status: "WAITLISTED",
            createdAt: { $lt: r.createdAt },
          });
          r.waitlistPosition = ahead + 1;
        })
    );

    return res.json({ registrations });
  } catch (err) {
    next(err);
  }
}

// GET /api/events/:eventId/registrations — Organizer door roster (QR tokens never exposed)
async function listEventRegistrations(req, res, next) {
  try {
    const event = await EventBooking.findById(req.params.eventId);
    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }
    const allowed =
      event.organizerId.equals(req.user._id) || ["osa_dean", "admin"].includes(req.user.role);
    if (!allowed) {
      return res.status(403).json({ error: "Forbidden: Not the organizer of this event" });
    }

    const registrations = await Registration.find({ eventId: event._id })
      .select("-qrToken")
      .populate("studentId", "name email department")
      .sort({ createdAt: 1 });

    return res.json({ registrations });
  } catch (err) {
    next(err);
  }
}

// POST /api/events/:eventId/checkin — Verified Door QR Check-In
async function doorCheckIn(req, res, next) {
  try {
    const { eventId } = req.params;
    const { qrToken } = req.body;

    if (!qrToken) {
      return res.status(400).json({ error: "qrToken is required" });
    }

    const event = await EventBooking.findById(eventId);
    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    // Rule 3A: Verify the scanning user is the authorized organizer of this event (or admin/dean)
    const isAuthorizedScanner =
      event.organizerId.equals(req.user._id) ||
      ["osa_dean", "admin"].includes(req.user.role);

    if (!isAuthorizedScanner) {
      return res.status(403).json({
        error: "Forbidden: Only the authorized event organizer can scan tickets for this event",
      });
    }

    if (event.status !== "APPROVED_OPEN") {
      return res.status(400).json({
        error: `Door check-in is only available for APPROVED_OPEN events (current: ${event.status})`,
      });
    }

    // Rule 3B: Atomically claim CONFIRMED ticket for THIS specific eventId + qrToken (race-safe)
    const tokenFilter = {
      eventId: event._id,
      qrToken: String(qrToken).trim(),
    };
    const registration = await Registration.findOneAndUpdate(
      { ...tokenFilter, status: "CONFIRMED" },
      {
        $set: {
          status: "CHECKED_IN",
          checkedInAt: new Date(),
          checkedInBy: req.user._id,
        },
      },
      { new: true }
    ).populate("studentId", "name email department");

    if (!registration) {
      const existing = await Registration.findOne(tokenFilter).populate(
        "studentId",
        "name email department"
      );

      if (!existing) {
        return res.status(404).json({
          error: "Invalid QR token or ticket does not belong to this event",
        });
      }

      if (existing.status === "CHECKED_IN") {
        return res.status(409).json({
          error: "DUPLICATE_SCAN_BLOCKED: Ticket has already been scanned",
          checkedInAt: existing.checkedInAt,
          student: existing.studentId,
        });
      }

      return res.status(400).json({
        error: `Ticket cannot be checked in from status: ${existing.status}`,
      });
    }

    auditBus.emit("log", {
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "QR_DOOR_CHECKIN_VERIFIED",
      targetModel: "Registration",
      targetId: registration._id,
      previousStatus: "CONFIRMED",
      newStatus: "CHECKED_IN",
      metadata: { eventId: event._id, studentId: registration.studentId._id },
    });

    return res.json({
      message: "Check-in verified",
      registration,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/events/:eventId/registrations/:registrationId/manual-checkin — Audit-logged dead-phone fallback
async function manualDoorCheckIn(req, res, next) {
  try {
    const { eventId, registrationId } = req.params;
    const rawReason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
    const reason = rawReason.slice(0, 200) || "Manual door override (QR unavailable)";

    const event = await EventBooking.findById(eventId);
    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    const isAuthorizedScanner =
      event.organizerId.equals(req.user._id) ||
      ["osa_dean", "admin"].includes(req.user.role);

    if (!isAuthorizedScanner) {
      return res.status(403).json({
        error: "Forbidden: Only the authorized event organizer can check in attendees for this event",
      });
    }

    if (event.status !== "APPROVED_OPEN") {
      return res.status(400).json({
        error: `Door check-in is only available for APPROVED_OPEN events (current: ${event.status})`,
      });
    }

    // Atomically transition CONFIRMED -> CHECKED_IN (prevents simultaneous double check-in)
    const regFilter = { _id: registrationId, eventId: event._id };
    const registration = await Registration.findOneAndUpdate(
      { ...regFilter, status: "CONFIRMED" },
      {
        $set: {
          status: "CHECKED_IN",
          checkedInAt: new Date(),
          checkedInBy: req.user._id,
        },
      },
      { new: true }
    )
      .select("-qrToken")
      .populate("studentId", "name email department");

    if (!registration) {
      const existing = await Registration.findOne(regFilter)
        .select("-qrToken")
        .populate("studentId", "name email department");

      if (!existing) {
        return res.status(404).json({
          error: "Registration not found for this event",
        });
      }

      if (existing.status === "CHECKED_IN") {
        return res.status(409).json({
          error: "DUPLICATE_SCAN_BLOCKED: Student is already checked in",
          checkedInAt: existing.checkedInAt,
          student: existing.studentId,
        });
      }

      return res.status(400).json({
        error: `Manual check-in is only allowed for CONFIRMED tickets (current: ${existing.status})`,
      });
    }

    auditBus.emit("log", {
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "MANUAL_DOOR_OVERRIDE",
      targetModel: "Registration",
      targetId: registration._id,
      previousStatus: "CONFIRMED",
      newStatus: "CHECKED_IN",
      metadata: {
        eventId: event._id,
        studentId: registration.studentId._id,
        reason,
      },
    });

    return res.json({
      message: "Manual check-in verified",
      registration,
    });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ error: "Invalid event or registration ID" });
    }
    next(err);
  }
}

// GET /api/registrations/:id/certificate — Backend-verified Attendance Certificate Stream
async function downloadCertificate(req, res, next) {
  try {
    const registration = await Registration.findById(req.params.id)
      .populate("studentId", "name email department")
      .populate({
        path: "eventId",
        populate: { path: "venueId", select: "name" },
      });

    if (!registration) {
      return res.status(404).json({ error: "Registration record not found" });
    }

    // Explicit Access Check: Attending student OR authorized admin/osa_dean
    const isOwnerStudent =
      req.user.role === "student" &&
      registration.studentId._id.equals(req.user._id);
    const isAdminOrDean = ["osa_dean", "admin"].includes(req.user.role);

    if (!isOwnerStudent && !isAdminOrDean) {
      return res.status(403).json({
        error: "Forbidden: Certificates are restricted to the attending student or authorized administration",
      });
    }

    // Independent Backend Verification: Never trust client state; status MUST be CHECKED_IN
    if (registration.status !== "CHECKED_IN") {
      return res.status(403).json({
        error: `Certificate unavailable: Attendance not verified (Current status: ${registration.status})`,
      });
    }

    const safeTitle = (registration.eventId.title || "Event").replace(/[^a-zA-Z0-9_-]+/g, "_");
    const filename = `Certificate-${safeTitle}-${registration._id}.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    const certCode = getCertificateCode(
      registration._id,
      registration.studentId._id,
      registration.eventId._id
    );
    const proto = (req.get("x-forwarded-proto") || req.protocol || "https").split(",")[0].trim();
    const host = req.get("x-forwarded-host") || req.get("host") || "";
    const baseOrigin = (req.get("origin") || (host ? `${proto}://${host}` : "")).replace(/\/+$/, "");
    const verifyUrl = baseOrigin
      ? `${baseOrigin}/verify/${registration._id}?code=${certCode}`
      : "";

    const stream = createCertificatePdfStream({
      registration,
      student: registration.studentId,
      event: registration.eventId,
      venueName: registration.eventId.venueId?.name || "Campus Venue",
      verifyUrl,
    });

    stream.pipe(res);
  } catch (err) {
    next(err);
  }
}

// GET /api/certificates/verify/:registrationId?code=CERT-... — Public certificate authenticity check
async function verifyCertificate(req, res, next) {
  try {
    const { registrationId } = req.params;
    const suppliedCode = String(req.query.code || "").trim().toUpperCase();

    const registration = await Registration.findById(registrationId)
      .populate("studentId", "name department")
      .populate({
        path: "eventId",
        select: "title clubName startTime endTime venueId",
        populate: { path: "venueId", select: "name building" },
      })
      .lean();

    if (!registration || !registration.studentId || !registration.eventId) {
      return res.status(404).json({
        valid: false,
        error: "Certificate record not found",
      });
    }

    if (registration.status !== "CHECKED_IN") {
      return res.status(400).json({
        valid: false,
        error: "Attendance has not been verified at the door for this registration",
      });
    }

    const expectedCode = getCertificateCode(
      registration._id,
      registration.studentId._id,
      registration.eventId._id
    );

    if (suppliedCode) {
      const a = Buffer.from(suppliedCode, "utf8");
      const b = Buffer.from(expectedCode, "utf8");
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return res.status(400).json({
          valid: false,
          error: "Verification code mismatch — certificate may have been altered",
        });
      }
    }

    return res.json({
      valid: true,
      certificate: {
        verificationCode: expectedCode,
        registrationId: registration._id,
        studentName: registration.studentId.name,
        department: registration.studentId.department,
        eventTitle: registration.eventId.title,
        clubName: registration.eventId.clubName,
        venueName: registration.eventId.venueId?.name || "Campus Venue",
        venueBuilding: registration.eventId.venueId?.building || "",
        eventStartTime: registration.eventId.startTime,
        eventEndTime: registration.eventId.endTime,
        checkedInAt: registration.checkedInAt,
      },
    });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ valid: false, error: "Invalid certificate reference ID" });
    }
    next(err);
  }
}

module.exports = {
  registerForEvent,
  cancelMyRegistration,
  listMyRegistrations,
  listEventRegistrations,
  doorCheckIn,
  manualDoorCheckIn,
  downloadCertificate,
  verifyCertificate,
};
