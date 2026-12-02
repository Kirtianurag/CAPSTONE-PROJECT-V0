const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const Investigation = require('../models/Investigation');
const Project = require('../models/Project');
const Anomaly = require('../models/Anomaly');
const Evidence = require('../models/Evidence');
const User = require('../models/User');
const { createAuditLog } = require('../services/auditService');
const { createNotification, notifyRoleStakeholders } = require('../services/notificationService');

async function findInvestigationByIdentifier(identifier) {
  const key = String(identifier || '').trim();
  if (!key) return null;
  const query = mongoose.Types.ObjectId.isValid(key)
    ? Investigation.findById(key)
    : Investigation.findOne({ investigationId: key });
  return query
    .populate('project')
    .populate('anomaly')
    .populate('assignedTo', 'name email role department')
    .populate('createdBy', 'name email role department')
    .populate({ path: 'evidence', populate: { path: 'uploadedBy', select: 'name role' } })
    .populate('remarks.user', 'name role')
    .populate('timeline.user', 'name role department');
}

exports.getInvestigatorsList = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({
        success: true,
        data: [{ _id: '66d000000000000000000003', name: 'Priya Sharma', email: 'investigator@govinsight.in', department: 'CBI' }]
      });
    }
    const list = await User.find({ role: 'investigator', isActive: { $ne: false } })
      .select('_id name email department')
      .sort('name');
    res.json({ success: true, data: list });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getInvestigations = async (req, res) => {
  try {
    const { status, priority, assignedTo, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (assignedTo) query.assignedTo = assignedTo;

    // Investigators see assigned and unassigned triage cases; officers see cases linked to their works
    if (req.user.role === 'investigator') {
      query.$or = [{ assignedTo: req.user._id }, { assignedTo: null }, { assignedTo: { $exists: false } }];
    } else if (req.user.role === 'officer') {
      const officerProjects = await Project.find({
        $or: [
          { assignedOfficer: req.user._id },
          { createdBy: req.user._id },
          { assignedOfficer: null },
          { assignedOfficer: { $exists: false } }
        ]
      }).select('_id');
      const pids = officerProjects.map(p => p._id);
      query.$or = [{ createdBy: req.user._id }, ...(pids.length > 0 ? [{ project: { $in: pids } }] : [])];
    }

    const investigations = await Investigation.find(query)
      .populate('project', 'name projectId state district riskScore riskLevel')
      .populate('anomaly', 'type severity description')
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name')
      .sort('-updatedAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    const total = await Investigation.countDocuments(query);

    res.json({ success: true, data: investigations, pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getInvestigation = async (req, res) => {
  try {
    const investigation = await findInvestigationByIdentifier(req.params.id);
    if (!investigation) return res.status(404).json({ success: false, message: 'Investigation not found' });
    res.json({ success: true, data: investigation });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createInvestigation = async (req, res) => {
  try {
    const count = await Investigation.countDocuments();
    const investigationId = `INV-${String(count + 1).padStart(5, '0')}`;

    const payload = { ...req.body };
    if (!payload.project || !mongoose.Types.ObjectId.isValid(payload.project)) {
      return res.status(400).json({ success: false, message: 'A persisted project must be selected to open an investigation' });
    }
    if (payload.anomaly && !mongoose.Types.ObjectId.isValid(payload.anomaly)) {
      delete payload.anomaly;
    }
    if (payload.assignedTo && !mongoose.Types.ObjectId.isValid(payload.assignedTo)) {
      delete payload.assignedTo;
    }
    if (!payload.assignedTo) {
      const defaultInvestigator = await User.findOne({ role: 'investigator', isActive: { $ne: false } })
        .select('_id')
        .sort('createdAt');
      if (defaultInvestigator) payload.assignedTo = defaultInvestigator._id;
    }

    const investigation = await Investigation.create({
      ...payload,
      investigationId,
      createdBy: req.user._id,
      timeline: [{ action: 'Investigation Created', description: 'Investigation case opened', user: req.user._id }]
    });

    if (payload.anomaly) {
      await Anomaly.findByIdAndUpdate(payload.anomaly, { status: 'Under Review', reviewedBy: req.user._id });
    }

    if (investigation.assignedTo) {
      await createNotification({
        user: investigation.assignedTo,
        type: 'investigation',
        title: 'New Investigation Assigned',
        message: `Investigation ${investigationId} (${investigation.title}) has been assigned to you`,
        entityType: 'Investigation',
        entityId: investigation._id,
        actorName: req.user?.name,
        actorRole: req.user?.role,
        actionLink: `/investigations/${investigation._id}`,
        icon: 'search'
      });
    }

    const linkedProj = await Project.findById(investigation.project).select('assignedOfficer name');
    await notifyRoleStakeholders({
      actor: req.user,
      roles: investigation.assignedTo ? ['admin', 'auditor'] : ['admin', 'auditor', 'investigator'],
      userIds: [linkedProj?.assignedOfficer],
      type: 'investigation',
      title: `Case Opened: ${investigationId}`,
      message: `${req.user?.name || 'Official'} opened investigation "${investigation.title}" for ${linkedProj?.name || 'project'}.`,
      entityType: 'Investigation',
      entityId: investigation._id,
      actionLink: `/investigations/${investigation._id}`,
      icon: 'search'
    });

    await createAuditLog({
      req,
      user: req.user,
      action: 'INVESTIGATION_CREATED',
      entity: 'Investigation',
      entityId: investigation._id,
      entityName: investigationId,
      description: `Opened investigation ${investigationId}: ${investigation.title}`
    });

    const populated = await findInvestigationByIdentifier(investigation._id);
    res.status(201).json({ success: true, data: populated || investigation });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateInvestigation = async (req, res) => {
  try {
    const { status, priority, decision, decisionRemarks, assignedTo } = req.body;
    const isAdminOnly = req.user?.role === 'admin';
    const isInvestigator = req.user?.role === 'investigator';

    // Real-world separation of duties: only the Investigator records case verdicts/resolutions or forensic status
    if (!isInvestigator && (decision !== undefined || decisionRemarks !== undefined || (status && ['Resolved', 'False Positive', 'Evidence Collection'].includes(status)))) {
      return res.status(403).json({
        success: false,
        message: 'Only the investigating authority (Investigator) can record forensic findings or close an investigation'
      });
    }
    if (isAdminOnly && status && !['Escalated', 'Open', 'Under Review'].includes(status)) {
      return res.status(403).json({ success: false, message: 'Admin can only assign, prioritize, or escalate investigation cases' });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable' });
    }

    const investigation = await Investigation.findById(req.params.id);
    if (!investigation) return res.status(404).json({ success: false, message: 'Investigation not found' });

    if (status && status !== investigation.status) {
      investigation.status = status;
      investigation.timeline.push({ action: `Status changed to ${status}`, description: req.body.statusRemarks || '', user: req.user._id });
    }
    if (priority) investigation.priority = priority;
    if (isInvestigator && decision) {
      investigation.decision = decision;
      investigation.decisionRemarks = decisionRemarks;
      if (['Irregularity Confirmed', 'No Irregularity Found'].includes(decision)) {
        investigation.resolvedAt = new Date();
        investigation.status = decision === 'No Irregularity Found' ? 'False Positive' : 'Resolved';
        investigation.timeline.push({ action: `Decision: ${decision}`, description: decisionRemarks || '', user: req.user._id });
      }
    }
    if (assignedTo && mongoose.Types.ObjectId.isValid(assignedTo)) {
      if (String(investigation.assignedTo || '') !== String(assignedTo)) {
        investigation.assignedTo = assignedTo;
        investigation.timeline.push({ action: 'Investigator assigned', user: req.user._id });
      }
    } else if (isInvestigator && !investigation.assignedTo && req.user?._id && mongoose.Types.ObjectId.isValid(req.user._id)) {
      investigation.assignedTo = req.user._id;
    }

    await investigation.save();
    if (isInvestigator && decision && ['Irregularity Confirmed', 'No Irregularity Found'].includes(decision)) {
      try {
        const { recalibrateAiEngine } = require('../services/govDataSyncService');
        recalibrateAiEngine().catch(() => {});
      } catch {}
    }
    await createAuditLog({
      req,
      user: req.user,
      action: 'INVESTIGATION_UPDATED',
      entity: 'Investigation',
      entityId: investigation._id,
      entityName: investigation.investigationId,
      description: `Updated investigation ${investigation.investigationId}: status=${investigation.status}${decision ? `, decision=${decision}` : ''}`
    });

    const linkedProj = await Project.findById(investigation.project).select('assignedOfficer');
    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['admin', 'auditor'],
      userIds: [investigation.assignedTo, investigation.createdBy, linkedProj?.assignedOfficer],
      type: 'investigation',
      title: `Case Updated: ${investigation.investigationId}`,
      message: `${req.user?.name || 'User'} updated "${investigation.title}" — Status: ${investigation.status}${decision ? `, Decision: ${decision}` : ''}.`,
      entityType: 'Investigation',
      entityId: investigation._id,
      actionLink: `/investigations/${investigation._id}`,
      icon: 'search'
    });

    res.json({ success: true, data: investigation });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.addRemark = async (req, res) => {
  try {
    const investigation = await Investigation.findById(req.params.id);
    if (!investigation) return res.status(404).json({ success: false, message: 'Investigation not found' });

    investigation.remarks.push({ user: req.user._id, text: req.body.text });
    investigation.timeline.push({ action: 'Remark added', description: req.body.text.substring(0, 100), user: req.user._id });
    await investigation.save();

    const linkedProj = await Project.findById(investigation.project).select('assignedOfficer');
    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['admin'],
      userIds: [investigation.assignedTo, investigation.createdBy, linkedProj?.assignedOfficer],
      type: 'investigation',
      title: `New Case Remark: ${investigation.investigationId}`,
      message: `${req.user?.name || 'User'} (${req.user?.role}) commented on ${investigation.investigationId}: "${String(req.body.text || '').slice(0, 90)}"`,
      entityType: 'Investigation',
      entityId: investigation._id,
      actionLink: `/investigations/${investigation._id}`,
      icon: 'search'
    });

    res.json({ success: true, data: investigation });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const evidenceUploadDir = path.join(__dirname, '../uploads/evidence');
fs.mkdirSync(evidenceUploadDir, { recursive: true });

const evidenceStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, evidenceUploadDir),
  filename: (req, file, cb) => {
    const safeName = String(file.originalname || 'evidence').replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  }
});

const ALLOWED_EVIDENCE_EXT = ['.pdf', '.jpg', '.jpeg', '.png', '.webp', '.doc', '.docx', '.txt'];

const evidenceMulter = multer({
  storage: evidenceStorage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ALLOWED_EVIDENCE_EXT.includes(ext)) return cb(null, true);
    const err = new Error('Unsupported file format. Attach .pdf for reports or .jpg/.jpeg/.png/.webp for work images.');
    err.statusCode = 400;
    return cb(err);
  }
}).single('file');

const removeUploadedTempFile = (file) => {
  if (file?.path && fs.existsSync(file.path)) {
    try { fs.unlinkSync(file.path); } catch {}
  }
};

exports.uploadEvidenceMiddleware = (req, res, next) => {
  if (!req.is('multipart/form-data')) return next();
  evidenceMulter(req, res, (err) => {
    if (err) {
      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.code === 'LIMIT_FILE_SIZE'
          ? 'Evidence file exceeds maximum 25 MB limit'
          : (err.message || 'Invalid evidence file upload')
      });
    }
    next();
  });
};

exports.addEvidence = async (req, res) => {
  try {
    const allowedTypes = ['Document', 'Photo', 'Statement', 'Financial Record', 'Communication', 'Other'];
    const evidenceType = allowedTypes.includes(req.body.type) ? req.body.type : 'Document';
    const rawTitle = String(req.body.title || req.file?.originalname || '').trim();
    const rawDesc = String(req.body.description || '').trim();

    if (!rawTitle) {
      removeUploadedTempFile(req.file);
      return res.status(400).json({ success: false, message: 'Evidence title is required' });
    }

    if (req.file) {
      const ext = path.extname(req.file.originalname || '').toLowerCase();
      if (evidenceType === 'Financial Record' && ext !== '.pdf') {
        removeUploadedTempFile(req.file);
        return res.status(400).json({
          success: false,
          message: 'Financial Report evidence must be uploaded as a .pdf file'
        });
      }
      if (evidenceType === 'Photo' && !['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
        removeUploadedTempFile(req.file);
        return res.status(400).json({
          success: false,
          message: 'Work / Geo-Tag Photo evidence must be uploaded as a .jpg, .jpeg, .png, or .webp image'
        });
      }
    } else if (!req.body.fileUrl) {
      return res.status(400).json({
        success: false,
        message: 'Please attach a .pdf financial report or .jpg geo-tagged site photo'
      });
    }

    let parsedGeo = null;
    if (req.body.geoTag) {
      try {
        parsedGeo = typeof req.body.geoTag === 'string' ? JSON.parse(req.body.geoTag) : req.body.geoTag;
      } catch {
        parsedGeo = null;
      }
    }
    const latRaw = parsedGeo?.latitude ?? req.body.latitude;
    const lngRaw = parsedGeo?.longitude ?? req.body.longitude;
    const hasCoords = latRaw !== undefined && latRaw !== '' && lngRaw !== undefined && lngRaw !== '' &&
      Number.isFinite(Number(latRaw)) && Number.isFinite(Number(lngRaw));
    const capturedRaw = parsedGeo?.capturedAt || req.body.capturedAt;
    const capturedDate = capturedRaw ? new Date(capturedRaw) : null;
    const validCaptured = capturedDate && !Number.isNaN(capturedDate.getTime()) ? capturedDate : undefined;
    const labelRaw = parsedGeo?.locationLabel || req.body.locationLabel;
    const sourceRaw = parsedGeo?.source || req.body.geoSource;

    const geoTag = (hasCoords || labelRaw) ? {
      ...(hasCoords ? { latitude: Number(latRaw), longitude: Number(lngRaw) } : {}),
      ...(validCaptured ? { capturedAt: validCaptured } : {}),
      ...(labelRaw ? { locationLabel: String(labelRaw).trim() } : {}),
      source: ['EXIF', 'GPS', 'MANUAL', 'PROJECT_SITE'].includes(sourceRaw) ? sourceRaw : 'MANUAL'
    } : undefined;

    if (mongoose.connection.readyState !== 1) {
      removeUploadedTempFile(req.file);
      return res.status(503).json({ success: false, message: 'Database unavailable' });
    }

    const investigation = await Investigation.findById(req.params.id);
    if (!investigation) {
      removeUploadedTempFile(req.file);
      return res.status(404).json({ success: false, message: 'Investigation not found' });
    }

    const fileUrl = req.file ? `/uploads/evidence/${req.file.filename}` : req.body.fileUrl;
    const evidence = await Evidence.create({
      investigation: investigation._id,
      type: evidenceType,
      title: rawTitle,
      description: rawDesc,
      fileUrl,
      fileName: req.file?.originalname || req.body.fileName,
      mimeType: req.file?.mimetype || req.body.mimeType,
      fileSize: req.file?.size || (req.body.fileSize ? Number(req.body.fileSize) : undefined),
      ...(geoTag ? { geoTag } : {}),
      uploadedBy: req.user._id
    });

    investigation.evidence.push(evidence._id);
    if (req.user?.role === 'investigator' && !investigation.assignedTo && req.user?._id && mongoose.Types.ObjectId.isValid(req.user._id)) {
      investigation.assignedTo = req.user._id;
    }
    investigation.timeline.push({
      action: 'Evidence uploaded',
      description: `${evidence.title}${evidence.fileName ? ` (${evidence.fileName})` : ''}${geoTag?.latitude !== undefined ? ` · Geo: ${geoTag.latitude.toFixed(4)}, ${geoTag.longitude.toFixed(4)}` : ''}`,
      user: req.user._id
    });
    await investigation.save();

    await createAuditLog({
      req,
      user: req.user,
      action: 'EVIDENCE_UPLOADED',
      entity: 'Evidence',
      entityId: evidence._id,
      entityName: evidence.title || investigation.investigationId,
      description: `Uploaded evidence "${evidence.title}" (${evidence.fileName || evidence.type}) to investigation ${investigation.investigationId}`
    });

    const linkedProj = await Project.findById(investigation.project).select('assignedOfficer');
    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['admin', 'auditor'],
      userIds: [investigation.createdBy, linkedProj?.assignedOfficer],
      type: 'investigation',
      title: `Evidence Filed: ${investigation.investigationId}`,
      message: `Investigator ${req.user?.name || ''} attached "${evidence.title}" (${evidence.type || 'Document'}) to case ${investigation.investigationId}.`.trim(),
      entityType: 'Investigation',
      entityId: investigation._id,
      actionLink: `/investigations/${investigation._id}`,
      icon: 'file'
    });

    res.status(201).json({ success: true, data: evidence });
  } catch (error) {
    removeUploadedTempFile(req.file);
    res.status(500).json({ success: false, message: error.message });
  }
};
