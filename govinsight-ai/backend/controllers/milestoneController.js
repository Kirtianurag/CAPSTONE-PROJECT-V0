const mongoose = require('mongoose');
const Milestone = require('../models/Milestone');
const Project = require('../models/Project');
const { createAuditLog } = require('../services/auditService');
const { notifyRoleStakeholders, getProjectStakeholderIds } = require('../services/notificationService');

exports.getMilestones = async (req, res) => {
  try {
    const { project } = req.query;
    const query = {};
    if (project) {
      if (!mongoose.Types.ObjectId.isValid(project)) {
        return res.json({ success: true, data: [] });
      }
      query.project = project;
    }

    const milestones = await Milestone.find(query).sort({ expectedDate: 1, createdAt: 1 });
    res.json({ success: true, data: milestones });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createMilestone = async (req, res) => {
  try {
    const { project, title, description, expectedDate, status, progress, remarks } = req.body;
    if (!project || !mongoose.Types.ObjectId.isValid(project)) {
      return res.status(400).json({ success: false, message: 'Valid persisted project ID is required' });
    }

    const milestone = await Milestone.create({
      project,
      title,
      description,
      expectedDate: expectedDate || new Date(),
      status: status || 'Pending',
      progress: Number(progress) || 0,
      remarks,
      ...(status === 'Completed' ? { completionDate: new Date(), progress: 100 } : {})
    });

    await createAuditLog({
      req,
      user: req.user,
      action: 'MILESTONE_CREATED',
      entity: 'Milestone',
      entityId: milestone._id,
      entityName: milestone.title,
      description: `Added milestone "${milestone.title}" for project ${project}`
    });

    const projectDoc = await Project.findById(project).select('name assignedOfficer vendor');
    const stakeholders = await getProjectStakeholderIds(projectDoc);
    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['admin', 'auditor'],
      userIds: stakeholders,
      type: 'project',
      title: `Milestone Added: ${milestone.title}`,
      message: `${req.user?.name || 'Official'} (${req.user?.role}) added milestone "${milestone.title}" on ${projectDoc?.name || 'project'}.`,
      entityType: 'Milestone',
      entityId: milestone._id,
      actionLink: projectDoc ? `/projects/${projectDoc._id}` : undefined,
      icon: 'check'
    });

    res.status(201).json({ success: true, data: milestone });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateMilestone = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Milestone not found' });
    }

    const updates = { ...req.body };
    if (updates.status === 'Completed') {
      updates.completionDate = updates.completionDate || new Date();
      if (updates.progress === undefined) updates.progress = 100;
    }

    const milestone = await Milestone.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );
    if (!milestone) return res.status(404).json({ success: false, message: 'Milestone not found' });

    await createAuditLog({
      req,
      user: req.user,
      action: 'MILESTONE_UPDATED',
      entity: 'Milestone',
      entityId: milestone._id,
      entityName: milestone.title,
      description: `Updated milestone "${milestone.title}": status=${milestone.status}, progress=${milestone.progress}%`
    });

    const projectDoc = await Project.findById(milestone.project).select('name assignedOfficer vendor');
    const stakeholders = await getProjectStakeholderIds(projectDoc);
    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['admin', 'auditor', 'officer'],
      userIds: stakeholders,
      type: milestone.status === 'Delayed' ? 'warning' : 'project',
      title: `Milestone ${milestone.status}: ${milestone.title}`,
      message: `${req.user?.name || 'Official'} (${req.user?.role}) updated "${milestone.title}" on ${projectDoc?.name || 'project'} (${milestone.progress}%).`,
      entityType: 'Milestone',
      entityId: milestone._id,
      actionLink: projectDoc ? `/projects/${projectDoc._id}` : undefined,
      icon: 'check'
    });

    res.json({ success: true, data: milestone });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
