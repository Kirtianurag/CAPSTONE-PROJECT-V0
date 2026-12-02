const AuditLog = require('../models/AuditLog');
const { extractClientIp, normalizeIp, isLoopbackIp, buildAuditDescription } = require('../services/auditService');

exports.getAuditLogs = async (req, res) => {
  try {
    const { user, action, entity, page = 1, limit = 50 } = req.query;
    const query = {};
    if (user) query.user = user;
    if (action) query.action = action;
    if (entity) query.entity = entity;

    const logs = await AuditLog.find(query)
      .populate('user', 'name email role department')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    const total = await AuditLog.countDocuments(query);

    const requestIp = extractClientIp(req);

    const formattedLogs = logs.map((doc) => {
      const log = doc.toObject();
      const userObj = (log.user && typeof log.user === 'object')
        ? log.user
        : {
            _id: log.user || null,
            name: log.userName || 'System',
            role: log.userRole || 'system'
          };
      const resolvedDetails = buildAuditDescription({
        action: log.action,
        entity: log.entity,
        entityName: log.entityName,
        description: log.description,
        details: log.details,
        user: userObj
      });
      const savedIp = normalizeIp(log.ipAddress || log.ip);
      const resolvedIp = (!savedIp || isLoopbackIp(savedIp)) ? requestIp : savedIp;
      const resolvedTimestamp = log.createdAt || log.timestamp || new Date();

      return {
        ...log,
        user: userObj,
        timestamp: resolvedTimestamp,
        details: resolvedDetails,
        description: resolvedDetails,
        ip: resolvedIp,
        ipAddress: resolvedIp
      };
    });

    res.json({
      success: true,
      data: formattedLogs,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
