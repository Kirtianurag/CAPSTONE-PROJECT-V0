const Anomaly = require('../models/Anomaly');
const Project = require('../models/Project');
const { createAuditLog } = require('../services/auditService');
const { notifyRoleStakeholders } = require('../services/notificationService');

exports.getAnomalies = async (req, res) => {
  try {
    const { project, severity, status, type, page = 1, limit = 20 } = req.query;
    const query = {};
    if (project) query.project = project;
    if (severity) query.severity = severity;
    if (status) query.status = status;
    if (type) query.type = type;

    const anomalies = await Anomaly.find(query)
      .populate('project', 'name projectId state district riskScore')
      .populate('reviewedBy', 'name')
      .sort('-detectedAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    const total = await Anomaly.countDocuments(query);

    res.json({ success: true, data: anomalies, pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAnomaly = async (req, res) => {
  try {
    const anomaly = await Anomaly.findById(req.params.id)
      .populate('project')
      .populate('reviewedBy', 'name email');
    if (!anomaly) return res.status(404).json({ success: false, message: 'Anomaly not found' });
    res.json({ success: true, data: anomaly });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateAnomalyStatus = async (req, res) => {
  try {
    const { status, reviewRemarks } = req.body;
    const anomaly = await Anomaly.findByIdAndUpdate(
      req.params.id,
      { status, reviewRemarks, reviewedBy: req.user._id },
      { new: true, runValidators: true }
    ).populate('project', 'name projectId state district riskScore');
    if (!anomaly) return res.status(404).json({ success: false, message: 'Anomaly not found' });

    try {
      await createAuditLog({
        req,
        user: req.user,
        action: 'ANOMALY_UPDATED',
        entity: 'Anomaly',
        entityId: anomaly._id,
        entityName: anomaly.project?.name || anomaly.type,
        description: `Updated anomaly (${anomaly.type}) status to ${status}`
      });
    } catch {}

    const linkedProject = anomaly.project?._id ? await Project.findById(anomaly.project._id).select('assignedOfficer') : null;
    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['admin', 'officer', 'investigator', 'auditor'],
      userIds: [linkedProject?.assignedOfficer],
      type: 'anomaly',
      title: `Alert ${status}: ${anomaly.type}`,
      message: `${req.user?.name || 'Official'} (${req.user?.role}) updated AI anomaly status for ${anomaly.project?.name || 'project'} to ${status}.`,
      entityType: 'Anomaly',
      entityId: anomaly._id,
      actionLink: '/alerts',
      icon: 'alert-triangle'
    });

    res.json({ success: true, data: anomaly });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAnomalyStats = async (req, res) => {
  try {
    const [byType, bySeverity, byMonth] = await Promise.all([
      Anomaly.aggregate([{ $group: { _id: '$type', count: { $sum: 1 } } }]),
      Anomaly.aggregate([{ $group: { _id: '$severity', count: { $sum: 1 } } }]),
      Anomaly.aggregate([
        { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$detectedAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
        { $limit: 12 }
      ])
    ]);

    res.json({ success: true, data: { byType, bySeverity, byMonth } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
