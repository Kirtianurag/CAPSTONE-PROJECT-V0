const mongoose = require('mongoose');
const ReportReview = require('../models/ReportReview');
const Project = require('../models/Project');
const User = require('../models/User');
const { createAuditLog } = require('../services/auditService');
const { notifyRoleStakeholders } = require('../services/notificationService');

const VALID_FINDING_STATUSES = [
  'Verified & Accurate',
  'Flaw Confirmed & Corrected',
  'Escalation Recommended'
];

exports.getReviewOfficers = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({
        success: true,
        data: [{ _id: '66d000000000000000000002', name: 'Suresh Patel', email: 'officer@govinsight.in', department: 'NHAI' }]
      });
    }
    const officers = await User.find({ role: 'officer', isActive: { $ne: false } })
      .select('_id name email department state')
      .sort('name');
    res.json({ success: true, data: officers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getReportReviews = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({ success: true, data: [] });
    }

    const { status, reportType } = req.query;
    const query = {};
    if (status) query.status = status;
    if (reportType) query.reportType = reportType;

    if (req.user?.role === 'officer') {
      const myProjects = await Project.find({
        $or: [{ assignedOfficer: req.user._id }, { createdBy: req.user._id }]
      }).select('_id');
      const pids = myProjects.map(p => p._id);
      query.$or = [
        { assignedOfficer: req.user._id },
        { assignedOfficer: null },
        { assignedOfficer: { $exists: false } },
        ...(pids.length > 0 ? [{ project: { $in: pids } }] : [])
      ];
    }

    const reviews = await ReportReview.find(query)
      .populate('project', 'projectId name state riskScore riskLevel')
      .populate('requestedBy', 'name email role department')
      .populate('assignedOfficer', 'name email role department')
      .populate('respondedBy', 'name email role department')
      .populate('closedBy', 'name email role')
      .sort('-createdAt')
      .limit(50);

    res.json({ success: true, data: reviews });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createReportReview = async (req, res) => {
  try {
    const { reportType, stateScope, project, projectLabel, flawSummary, assignedOfficer } = req.body;
    const summaryText = String(flawSummary || '').trim();
    if (!summaryText) {
      return res.status(400).json({ success: false, message: 'Please describe the flaw or discrepancy found in the report' });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable' });
    }

    let projectDoc = null;
    if (project && mongoose.Types.ObjectId.isValid(project)) {
      projectDoc = await Project.findById(project).select('_id projectId name assignedOfficer');
    }

    let targetOfficerId = null;
    if (assignedOfficer && mongoose.Types.ObjectId.isValid(assignedOfficer)) {
      const offDoc = await User.findOne({ _id: assignedOfficer, role: 'officer', isActive: { $ne: false } }).select('_id');
      if (!offDoc) return res.status(404).json({ success: false, message: 'Selected officer account not found or inactive' });
      targetOfficerId = offDoc._id;
    } else if (projectDoc?.assignedOfficer) {
      targetOfficerId = projectDoc.assignedOfficer;
    } else {
      const defaultOfficer = await User.findOne({ role: 'officer', isActive: { $ne: false } }).select('_id').sort('createdAt');
      if (defaultOfficer) targetOfficerId = defaultOfficer._id;
    }

    const count = await ReportReview.countDocuments();
    const reviewId = `RPT-REV-${String(count + 1).padStart(4, '0')}`;
    const allowedReportTypes = ['project-risk', 'investigations', 'state-audit'];

    const review = await ReportReview.create({
      reviewId,
      reportType: allowedReportTypes.includes(reportType) ? reportType : 'project-risk',
      stateScope: String(stateScope || 'All').trim() || 'All',
      ...(projectDoc ? { project: projectDoc._id } : {}),
      projectLabel: projectLabel || (projectDoc ? `${projectDoc.projectId} — ${projectDoc.name}` : undefined),
      flawSummary: summaryText,
      requestedBy: req.user._id,
      ...(targetOfficerId ? { assignedOfficer: targetOfficerId } : {})
    });

    const populated = await ReportReview.findById(review._id)
      .populate('project', 'projectId name state riskScore riskLevel')
      .populate('requestedBy', 'name email role department')
      .populate('assignedOfficer', 'name email role department');

    try {
      await createAuditLog({
        req,
        user: req.user,
        action: 'REPORT_FLAW_FORWARDED',
        entity: 'ReportReview',
        entityId: review._id,
        entityName: reviewId,
        description: `Admin forwarded report flaw request ${reviewId} (${review.reportType}, scope=${review.stateScope}) to officer`
      });
    } catch {}

    await notifyRoleStakeholders({
      actor: req.user,
      roles: targetOfficerId ? ['auditor'] : ['officer', 'auditor'],
      userIds: targetOfficerId ? [targetOfficerId] : [],
      type: 'warning',
      title: `Report Check Requested: ${reviewId}`,
      message: `${req.user?.name || 'Admin'} spotted a flaw in the ${review.reportType} report (${review.stateScope}): "${summaryText.slice(0, 100)}"`,
      entityType: 'ReportReview',
      entityId: review._id,
      actionLink: '/reports?tab=reviews',
      icon: 'alert-triangle'
    });

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.respondToReportReview = async (req, res) => {
  try {
    const responseText = String(req.body?.officerResponse || '').trim();
    const findingStatus = req.body?.officerFindingStatus;
    if (!responseText) {
      return res.status(400).json({ success: false, message: 'Officer verification response is required' });
    }
    if (findingStatus && !VALID_FINDING_STATUSES.includes(findingStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid officer finding status' });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable' });
    }
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid report review ID' });
    }

    const review = await ReportReview.findById(req.params.id);
    if (!review) return res.status(404).json({ success: false, message: 'Report review request not found' });

    review.officerResponse = responseText;
    review.officerFindingStatus = VALID_FINDING_STATUSES.includes(findingStatus)
      ? findingStatus
      : 'Verified & Accurate';
    review.status = 'Officer Responded';
    review.respondedBy = req.user._id;
    review.respondedAt = new Date();
    if (!review.assignedOfficer) review.assignedOfficer = req.user._id;
    await review.save();

    const populated = await ReportReview.findById(review._id)
      .populate('project', 'projectId name state riskScore riskLevel')
      .populate('requestedBy', 'name email role department')
      .populate('assignedOfficer', 'name email role department')
      .populate('respondedBy', 'name email role department');

    try {
      await createAuditLog({
        req,
        user: req.user,
        action: 'REPORT_FLAW_RESPONDED',
        entity: 'ReportReview',
        entityId: review._id,
        entityName: review.reviewId,
        description: `Officer ${req.user?.name || ''} submitted final report verification response for ${review.reviewId} (${review.officerFindingStatus})`.trim()
      });
    } catch {}

    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['admin', 'auditor'],
      userIds: [review.requestedBy],
      type: 'success',
      title: `Officer Final Response: ${review.reviewId}`,
      message: `${req.user?.name || 'Officer'} verified ${review.reviewId} (${review.officerFindingStatus}): "${responseText.slice(0, 100)}"`,
      entityType: 'ReportReview',
      entityId: review._id,
      actionLink: '/reports?tab=reviews',
      icon: 'check-circle'
    });

    res.json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.closeReportReview = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable' });
    }
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid report review ID' });
    }

    const review = await ReportReview.findById(req.params.id);
    if (!review) return res.status(404).json({ success: false, message: 'Report review request not found' });

    review.status = 'Closed';
    review.closedBy = req.user._id;
    review.closedAt = new Date();
    await review.save();

    const populated = await ReportReview.findById(review._id)
      .populate('project', 'projectId name state riskScore riskLevel')
      .populate('requestedBy', 'name email role department')
      .populate('assignedOfficer', 'name email role department')
      .populate('respondedBy', 'name email role department')
      .populate('closedBy', 'name email role');

    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['auditor'],
      userIds: [review.respondedBy, review.assignedOfficer],
      type: 'info',
      title: `Report Review Closed: ${review.reviewId}`,
      message: `${req.user?.name || 'Admin'} acknowledged and closed report verification ${review.reviewId}.`,
      entityType: 'ReportReview',
      entityId: review._id,
      actionLink: '/reports?tab=reviews',
      icon: 'check-circle'
    });

    res.json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
