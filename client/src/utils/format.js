export const ROLE_LABELS = {
  student: "Student",
  organizer: "Club Organizer",
  incharge: "Venue In-Charge",
  osa_dean: "Dean",
  admin: "Administrator",
};

export const ACTIVE_HOLD_STATUSES = ["PENDING_INCHARGE", "PENDING_OSA_DEAN", "APPROVED_OPEN"];

export function fmtDateTime(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function fmtTime(value) {
  if (!value) return "—";
  return new Date(value).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

export function fmtRange(start, end) {
  return `${fmtDateTime(start)} – ${fmtTime(end)}`;
}

export function fmtRelative(value) {
  const diff = (Date.now() - new Date(value).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

/** Date -> value usable by <input type="datetime-local"> in the user's timezone */
export function toLocalInput(date) {
  const d = new Date(date);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export function firstName(name = "") {
  return name.replace(/^(Dr\.|Prof\.)\s+/i, "").split(" ")[0];
}

export function idOf(ref) {
  return ref && typeof ref === "object" ? ref._id : ref;
}

/**
 * Extracts normalized `[{ _id, name, quantity }]` from a booking.
 * Supports quantity-aware `equipmentRequests` and legacy `equipmentIds`.
 */
export function getBookingEquipment(booking) {
  if (!booking) return [];
  if (Array.isArray(booking.equipmentRequests) && booking.equipmentRequests.length > 0) {
    return booking.equipmentRequests
      .map((item) => {
        const res = item.resourceId;
        const name = typeof res === "object" && res?.name ? res.name : "Equipment";
        return {
          _id: idOf(res),
          name,
          quantity: Number(item.quantity) || 1,
        };
      })
      .filter((item) => item.quantity > 0);
  }
  if (Array.isArray(booking.equipmentIds) && booking.equipmentIds.length > 0) {
    return booking.equipmentIds.map((eq) => ({
      _id: idOf(eq),
      name: typeof eq === "object" && eq?.name ? eq.name : "Equipment",
      quantity: 1,
    }));
  }
  return [];
}

export function fmtEquipmentList(booking, emptyLabel = "None") {
  const items = getBookingEquipment(booking);
  if (items.length === 0) return emptyLabel;
  return items.map((item) => `${item.name} × ${item.quantity}`).join(", ");
}

export function slugify(text = "") {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "export";
}

function escapeCsvCell(value) {
  let str = value == null ? "" : String(value);
  // Prevent spreadsheet formula injection (CSV cells starting with =, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Triggers a browser CSV download with UTF-8 BOM so Excel opens names cleanly. */
export function downloadCsv(filename, headers, rows) {
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ];
  const blob = new Blob([`\uFEFF${lines.join("\r\n")}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
