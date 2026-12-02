const mongoose = require('mongoose');
const Project = require('../models/Project');
const Anomaly = require('../models/Anomaly');
const { analyzeProject, detectAnomaly, predictDelay, detectDuplicates } = require('../services/aiService');
const { getStoredRiskWeights } = require('./settingsController');
const { createAuditLog } = require('../services/auditService');
const { createNotification, notifyRoleStakeholders, getVendorUserIds, getProjectStakeholderIds } = require('../services/notificationService');
const User = require('../models/User');
const Vendor = require('../models/Vendor');

async function resolveVendorRecord(user) {
  if (!user || mongoose.connection.readyState !== 1) return null;
  if (user.vendor && mongoose.Types.ObjectId.isValid(user.vendor)) {
    const byRef = await Vendor.findById(user.vendor);
    if (byRef) return byRef;
  }
  const clauses = [];
  if (user.email) {
    const escaped = String(user.email).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    clauses.push({ email: new RegExp(`^${escaped}$`, 'i') });
  }
  if (user.department) clauses.push({ name: user.department });
  if (String(user.email || '').toLowerCase() === 'vendor@govinsight.in') {
    clauses.push({ registrationNumber: 'INFRA-MH-2019-4421' }, { email: 'vikram@bharatinfra.in' });
  }
  if (clauses.length === 0) return null;
  return Vendor.findOne({ $or: clauses });
}

async function findProjectByIdentifier(identifier, withPopulate = false) {
  const idStr = String(identifier || '').trim();
  if (!idStr || mongoose.connection.readyState !== 1) return null;

  const applyPopulate = (query) =>
    withPopulate
      ? query.populate('vendor').populate('assignedOfficer', 'name email role')
      : query;

  if (mongoose.Types.ObjectId.isValid(idStr)) {
    const byId = await applyPopulate(Project.findById(idStr));
    if (byId) return byId;
  }

  return applyPopulate(Project.findOne({ projectId: idStr }));
}

function buildOfficerProjectFilter(user) {
  if (!user || user.role !== 'officer') return {};
  const clauses = [
    { assignedOfficer: null },
    { assignedOfficer: { $exists: false } }
  ];
  if (user._id && mongoose.Types.ObjectId.isValid(user._id)) {
    clauses.unshift({ assignedOfficer: user._id }, { createdBy: user._id });
  }
  return { $or: clauses };
}

async function validateVendorAssignment(vendorInput) {
  if (vendorInput === undefined || vendorInput === null || vendorInput === '') {
    return { valid: true, vendorId: vendorInput === null ? null : undefined, vendorDoc: null };
  }
  const vendorId = String(vendorInput._id || vendorInput).trim();
  if (!mongoose.Types.ObjectId.isValid(vendorId)) {
    return { valid: false, status: 400, message: 'Invalid vendor ID' };
  }
  if (mongoose.connection.readyState !== 1) {
    return { valid: false, status: 503, message: 'Database unavailable' };
  }
  const vendorDoc = await Vendor.findById(vendorId);
  if (!vendorDoc) {
    return { valid: false, status: 404, message: 'Selected vendor not found' };
  }
  if (vendorDoc.blacklisted || vendorDoc.isActive === false) {
    return {
      valid: false,
      status: 400,
      message: `Vendor "${vendorDoc.name}" is blacklisted or inactive and cannot be assigned`
    };
  }
  return { valid: true, vendorId: vendorDoc._id, vendorDoc };
}

async function syncVendorProjectLink(projectId, previousVendorId, nextVendorId) {
  if (mongoose.connection.readyState !== 1 || !projectId) return;
  const prevStr = previousVendorId ? String(previousVendorId._id || previousVendorId) : null;
  const nextStr = nextVendorId ? String(nextVendorId._id || nextVendorId) : null;
  if (prevStr === nextStr) return;
  if (prevStr && mongoose.Types.ObjectId.isValid(prevStr)) {
    await Vendor.findByIdAndUpdate(prevStr, { $pull: { projects: projectId } });
  }
  if (nextStr && mongoose.Types.ObjectId.isValid(nextStr)) {
    await Vendor.findByIdAndUpdate(nextStr, { $addToSet: { projects: projectId } });
  }
}

exports.buildOfficerProjectFilter = buildOfficerProjectFilter;
exports.resolveVendorRecord = resolveVendorRecord;
exports.validateVendorAssignment = validateVendorAssignment;

exports.getProjects = async (req, res) => {
  try {
    const { state, district, status, riskLevel, projectType, search, page = 1, limit = 20, isPublic } = req.query;
    const query = {};

    if (state) query.state = state;
    if (district) query.district = district;
    if (status) query.status = status;
    if (riskLevel) query.riskLevel = riskLevel;
    if (projectType) query.projectType = projectType;
    if (isPublic === 'true') query.isPublic = { $ne: false };

    const andClauses = [];
    if (search) {
      andClauses.push({
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { projectId: { $regex: search, $options: 'i' } },
          { department: { $regex: search, $options: 'i' } }
        ]
      });
    }

    // Officers see assigned/created/unassigned pool; vendors see strictly projects awarded to their company
    if (isPublic !== 'true' && req.user?.role === 'officer') {
      andClauses.push(buildOfficerProjectFilter(req.user));
    } else if (isPublic !== 'true' && req.user?.role === 'vendor') {
      const vendorDoc = await resolveVendorRecord(req.user);
      query.vendor = vendorDoc ? vendorDoc._id : new mongoose.Types.ObjectId();
    }

    if (andClauses.length === 1) Object.assign(query, andClauses[0]);
    else if (andClauses.length > 1) query.$and = andClauses;

    const projects = await Project.find(query)
      .populate('vendor', 'name registrationNumber')
      .populate('assignedOfficer', 'name email')
      .sort('-updatedAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    
    const total = await Project.countDocuments(query);

    res.json({ success: true, data: projects, pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getProject = async (req, res) => {
  try {
    const project = await findProjectByIdentifier(req.params.id, true);

    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    if (req.user?.role === 'vendor') {
      const vendorDoc = await resolveVendorRecord(req.user);
      const projVendorId = project.vendor?._id || project.vendor;
      if (!vendorDoc || String(projVendorId) !== String(vendorDoc._id)) {
        return res.status(403).json({ success: false, message: 'Access denied: project is not assigned to your vendor account' });
      }
    }

    res.json({ success: true, data: project });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createProject = async (req, res) => {
  try {
    const payload = { ...req.body };
    if (!payload.assignedOfficer) delete payload.assignedOfficer;
    if (!payload.vendor) delete payload.vendor;

    if (payload.vendor) {
      const vCheck = await validateVendorAssignment(payload.vendor);
      if (!vCheck.valid) {
        return res.status(vCheck.status).json({ success: false, message: vCheck.message });
      }
      payload.vendor = vCheck.vendorId;
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable' });
    }

    if (req.user?._id && mongoose.Types.ObjectId.isValid(req.user._id)) {
      if (!payload.createdBy) payload.createdBy = req.user._id;
      if (!payload.assignedOfficer && req.user.role === 'officer') {
        payload.assignedOfficer = req.user._id;
      }
    }
    const project = await Project.create(payload);
    if (project.vendor) {
      await syncVendorProjectLink(project._id, null, project.vendor);
    }

    await createAuditLog({
      req,
      user: req.user,
      action: 'PROJECT_CREATED',
      entity: 'Project',
      entityId: project._id,
      entityName: project.name,
      description: `Created project ${project.projectId || ''} (${project.name}) in ${project.state || 'India'}`.trim()
    });

    const stakeholders = await getProjectStakeholderIds(project);
    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['admin', 'auditor'],
      userIds: stakeholders,
      type: 'project',
      title: `New Work Registered: ${project.name}`,
      message: `${req.user?.name || 'Officer'} created project ${project.projectId || ''} (${project.state || 'India'}).`.trim(),
      entityType: 'Project',
      entityId: project._id,
      actionLink: `/projects/${project._id}`,
      icon: 'folder'
    });

    res.status(201).json({ success: true, data: project });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateProject = async (req, res) => {
  try {
    const updatePayload = { ...req.body };
    let vendorDoc = null;
    if ('vendor' in updatePayload) {
      if (updatePayload.vendor === '' || updatePayload.vendor === null) {
        updatePayload.vendor = null;
      } else {
        const vCheck = await validateVendorAssignment(updatePayload.vendor);
        if (!vCheck.valid) {
          return res.status(vCheck.status).json({ success: false, message: vCheck.message });
        }
        updatePayload.vendor = vCheck.vendorId;
        vendorDoc = vCheck.vendorDoc;
      }
    }
    if ('assignedOfficer' in updatePayload && !updatePayload.assignedOfficer) {
      updatePayload.assignedOfficer = null;
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable' });
    }

    const previousProject = await Project.findById(req.params.id);
    if (!previousProject) return res.status(404).json({ success: false, message: 'Project not found' });

    const project = await Project.findByIdAndUpdate(req.params.id, updatePayload, { new: true, runValidators: true })
      .populate('vendor', 'name registrationNumber');

    const prevVendorId = previousProject.vendor ? String(previousProject.vendor) : '';
    const nextVendorId = project.vendor?._id ? String(project.vendor._id) : (project.vendor ? String(project.vendor) : '');
    const vendorChanged = prevVendorId !== nextVendorId;
    if (vendorChanged) {
      await syncVendorProjectLink(project._id, previousProject.vendor, project.vendor?._id || project.vendor);
    }

    await createAuditLog({
      req,
      user: req.user,
      action: 'PROJECT_UPDATED',
      entity: 'Project',
      entityId: project._id,
      entityName: project.name,
      previousValue: { status: previousProject.status, physicalProgress: previousProject.physicalProgress, amountSpent: previousProject.amountSpent, vendor: prevVendorId || null },
      newValue: { status: project.status, physicalProgress: project.physicalProgress, amountSpent: project.amountSpent, vendor: nextVendorId || null },
      description: `Updated project ${project.name}: status=${project.status}, progress=${project.physicalProgress}%${vendorChanged && vendorDoc ? `, vendor=${vendorDoc.name}` : ''}`
    });

    const stakeholders = await getProjectStakeholderIds(project);
    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['admin', 'auditor'],
      userIds: stakeholders,
      type: 'project',
      title: vendorChanged && vendorDoc ? `Contractor Assigned: ${project.name}` : `Project Updated: ${project.name}`,
      message: vendorChanged && vendorDoc
        ? `${req.user?.name || 'Officer'} assigned ${vendorDoc.name} to ${project.projectId || project.name}.`
        : `${req.user?.name || 'Officer'} updated status to ${project.status} (${project.physicalProgress}% progress).`,
      entityType: 'Project',
      entityId: project._id,
      actionLink: `/projects/${project._id}`,
      icon: 'folder'
    });

    res.json({ success: true, data: project });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteProject = async (req, res) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
    if (project.vendor) {
      await syncVendorProjectLink(project._id, project.vendor, null);
    }

    await createAuditLog({
      req,
      user: req.user,
      action: 'PROJECT_DELETED',
      entity: 'Project',
      entityId: project._id,
      entityName: project.name,
      description: `Deleted project ${project.projectId || ''} (${project.name})`.trim()
    });

    const vendorUsers = await getVendorUserIds(project.vendor);
    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['officer', 'auditor'],
      userIds: [project.assignedOfficer, ...vendorUsers],
      type: 'warning',
      title: `Project Removed: ${project.name}`,
      message: `${req.user?.name || 'Admin'} deleted project ${project.projectId || project.name}.`,
      entityType: 'Project',
      icon: 'alert-triangle'
    });

    res.json({ success: true, message: 'Project deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.analyzeProjectRisk = async (req, res) => {
  try {
    const project = await findProjectByIdentifier(req.params.id, false);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    const weights = await getStoredRiskWeights();
    const vendorProjectCount = project.vendor
      ? await Project.countDocuments({ vendor: project.vendor })
      : 1;

    const projectData = {
      approvedBudget: project.approvedBudget,
      amountSpent: project.amountSpent,
      physicalProgress: project.physicalProgress,
      expectedProgress: project.expectedProgress,
      startDate: project.startDate,
      expectedCompletion: project.expectedCompletion,
      status: project.status,
      projectType: project.projectType,
      state: project.state,
      vendorProjectCount,
      metricsSource: project.metricsSource || 'verified-portal',
      metricsAvailable: project.metricsSource !== 'metadata-only',
      weights
    };

    // Run AI analysis
    const riskResult = await analyzeProject(projectData);
    const anomalyResult = await detectAnomaly(projectData);

    // Update project risk score
    project.riskScore = riskResult.riskScore;
    project.riskLevel = riskResult.riskLevel;
    project.lastAiAnalysis = new Date();
    if (riskResult.factorBreakdown) project.riskFactors = riskResult.factorBreakdown;
    if (riskResult.recommendations) project.aiRecommendations = riskResult.recommendations;
    await project.save();

    // Create anomaly record if detected
    if (anomalyResult.anomalyDetected) {
      const anomaly = await Anomaly.create({
        project: project._id,
        type: anomalyResult.anomalyType || 'Budget Anomaly',
        severity: riskResult.riskLevel,
        description: `AI analysis detected anomalies in project ${project.name}`,
        reasons: riskResult.reasons,
        aiConfidence: riskResult.riskScore,
        metrics: riskResult.metrics
      });

      project.anomalyCount = await Anomaly.countDocuments({ project: project._id, status: { $ne: 'Resolved' } });
      await project.save();

      // Notify admin and assigned officer
      const admins = await User.find({ role: 'admin' });
      for (const admin of admins) {
        await createNotification({
          user: admin._id,
          type: 'alert',
          title: `High-Risk Project Detected`,
          message: `AI analysis flagged "${project.name}" with risk score ${riskResult.riskScore}/100`,
          entityType: 'Project',
          entityId: project._id,
          icon: 'alert-triangle'
        });
      }
    }

    await createAuditLog({
      req,
      user: req.user,
      action: 'AI_ANALYSIS_EXECUTED',
      entity: 'Project',
      entityId: project._id,
      entityName: project.name,
      newValue: { riskScore: riskResult.riskScore, riskLevel: riskResult.riskLevel },
      description: `AI risk analysis executed on ${project.name}: Score ${riskResult.riskScore}/100 (${riskResult.riskLevel})`
    });

    const isHighRisk = ['HIGH', 'CRITICAL'].includes(riskResult.riskLevel);
    const stakeholders = await getProjectStakeholderIds(project);
    await notifyRoleStakeholders({
      actor: req.user,
      roles: isHighRisk ? ['admin', 'auditor', 'investigator'] : ['admin', 'auditor'],
      userIds: stakeholders,
      type: isHighRisk ? 'anomaly' : 'info',
      title: `AI Evaluation: ${project.name} (${riskResult.riskLevel})`,
      message: `${req.user?.name || 'Official'} ran AI scoring — Risk Score ${riskResult.riskScore}/100 (${riskResult.riskLevel}).`,
      entityType: 'Project',
      entityId: project._id,
      actionLink: `/projects/${project._id}`,
      icon: isHighRisk ? 'alert-triangle' : 'info'
    });

    res.json({
      success: true,
      data: {
        project: { _id: project._id, name: project.name, riskScore: project.riskScore, riskLevel: project.riskLevel },
        analysis: riskResult,
        anomaly: anomalyResult
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getProjectStats = async (req, res) => {
  try {
    const [total, byStatus, byRisk, byState, byType] = await Promise.all([
      Project.countDocuments(),
      Project.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Project.aggregate([{ $group: { _id: '$riskLevel', count: { $sum: 1 } } }]),
      Project.aggregate([{ $group: { _id: '$state', count: { $sum: 1 }, totalBudget: { $sum: '$approvedBudget' }, totalSpent: { $sum: '$amountSpent' } } }, { $sort: { count: -1 } }]),
      Project.aggregate([{ $group: { _id: '$projectType', count: { $sum: 1 } } }])
    ]);

    const totalBudget = await Project.aggregate([{ $group: { _id: null, total: { $sum: '$approvedBudget' }, spent: { $sum: '$amountSpent' } } }]);

    res.json({
      success: true,
      data: { total, byStatus, byRisk, byState, byType, budget: totalBudget[0] || { total: 0, spent: 0 } }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.checkDuplicateProjects = async (req, res) => {
  try {
    const { projectName, projectDescription, latitude, longitude, excludeId } = req.body;
    if (!projectName || !String(projectName).trim()) {
      return res.status(400).json({ success: false, message: 'projectName is required' });
    }

    let existingProjects = [];
    if (mongoose.connection.readyState === 1) {
      const filter = excludeId && mongoose.Types.ObjectId.isValid(excludeId) ? { _id: { $ne: excludeId } } : {};
      existingProjects = await Project.find(filter)
        .select('projectId name description state district latitude longitude')
        .limit(100)
        .lean();
    }

    const aiRes = await detectDuplicates({
      projectName: String(projectName).trim(),
      projectDescription: String(projectDescription || '').trim(),
      latitude: latitude ? Number(latitude) : undefined,
      longitude: longitude ? Number(longitude) : undefined,
      existingProjects
    });

    if (aiRes && Array.isArray(aiRes.matches) && aiRes.matches.length > 0) {
      return res.json({ success: true, data: aiRes });
    }

    // Local Jaccard + coordinate proximity check fallback
    const tokens = new Set(String(projectName).toLowerCase().split(/\W+/).filter(w => w.length > 2));
    const localMatches = existingProjects
      .map(p => {
        const pTokens = new Set(String(p.name || '').toLowerCase().split(/\W+/).filter(w => w.length > 2));
        const intersection = [...tokens].filter(t => pTokens.has(t)).length;
        const union = new Set([...tokens, ...pTokens]).size || 1;
        const similarity = Number((intersection / union).toFixed(2));
        let distanceKm = null;
        if (latitude && longitude && p.latitude && p.longitude) {
          const toRad = (v) => (v * Math.PI) / 180;
          const dLat = toRad(p.latitude - Number(latitude));
          const dLon = toRad(p.longitude - Number(longitude));
          const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(Number(latitude))) * Math.cos(toRad(p.latitude)) * Math.sin(dLon / 2) ** 2;
          distanceKm = Number((6371 * 2 * Math.asin(Math.sqrt(a))).toFixed(2));
        }
        return { projectId: p.projectId, name: p.name, state: p.state, district: p.district, similarity, distanceKm };
      })
      .filter(m => m.similarity >= 0.45 || (m.distanceKm !== null && m.distanceKm < 5))
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 5);

    res.json({
      success: true,
      data: { hasPotentialDuplicate: localMatches.length > 0, matches: localMatches }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.forecastProjectDelay = async (req, res) => {
  try {
    const project = await findProjectByIdentifier(req.params.id, false);
    const payload = project
      ? {
          approvedBudget: project.approvedBudget,
          amountSpent: project.amountSpent,
          physicalProgress: project.physicalProgress,
          expectedProgress: project.expectedProgress,
          startDate: project.startDate,
          expectedCompletion: project.expectedCompletion,
          projectType: project.projectType
        }
      : req.body;

    if (!payload || !payload.approvedBudget) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const aiForecast = await predictDelay(payload);
    if (aiForecast && (aiForecast.delayRisk || aiForecast.predictedDelayDays > 0)) {
      return res.json({ success: true, data: aiForecast });
    }

    // Deterministic schedule variance forecast fallback
    const now = new Date();
    const expectedDt = payload.expectedCompletion ? new Date(payload.expectedCompletion) : now;
    const rawDelayDays = Math.max(0, Math.floor((now - expectedDt) / (1000 * 60 * 60 * 24)));
    const util = payload.approvedBudget > 0 ? (payload.amountSpent / payload.approvedBudget) * 100 : 0;
    const progress = Number(payload.physicalProgress) || 0;
    const estLagDays = Math.max(rawDelayDays, Math.round(Math.max(0, (payload.expectedProgress || progress) - progress) * 2.5));
    const delayRisk = estLagDays > 60 ? 'HIGH' : estLagDays > 20 ? 'MEDIUM' : 'LOW';

    res.json({
      success: true,
      data: {
        predictedDelayDays: estLagDays,
        delayRisk,
        budgetUtilization: Number(util.toFixed(1)),
        physicalProgress: Number(progress.toFixed(1)),
        source: 'fallback'
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
