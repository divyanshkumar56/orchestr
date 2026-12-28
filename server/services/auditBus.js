const EventEmitter = require("events");
const AuditLog = require("../models/AuditLog");

async function logAudit(payload) {
  try {
    return await AuditLog.create({
      actorId: payload.actorId,
      actorRole: payload.actorRole,
      action: payload.action,
      targetModel: payload.targetModel,
      targetId: payload.targetId,
      previousStatus: payload.previousStatus || null,
      newStatus: payload.newStatus || null,
      metadata: payload.metadata || {},
    });
  } catch (err) {
    console.error("Failed to write AuditLog:", err.message);
    return null;
  }
}

class AuditEmitter extends EventEmitter {}
const auditBus = new AuditEmitter();

auditBus.on("log", (payload) => {
  void logAudit(payload);
});

auditBus.log = logAudit;
module.exports = auditBus;
