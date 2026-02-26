const ActivityLog = require("../models/ActivityLog");

const createActivityLog = async ({ userId, action, module, details, ipAddress }) => {
  await ActivityLog.create({
    user: userId || null,
    action,
    module,
    details,
    ipAddress
  });
};

module.exports = { createActivityLog };
