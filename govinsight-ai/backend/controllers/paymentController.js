const mongoose = require('mongoose');
const Payment = require('../models/Payment');
const Project = require('../models/Project');
const { createAuditLog } = require('../services/auditService');
const { notifyRoleStakeholders, getVendorUserIds, getProjectStakeholderIds } = require('../services/notificationService');
const { resolveVendorRecord } = require('./projectController');
const { syncProjectContractMetrics } = require('../services/contractSyncService');

exports.getPayments = async (req, res) => {
  try {
    const { project, vendor, status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (project) query.project = project;
    if (vendor) query.vendor = vendor;
    if (status) query.status = status;

    if (req.user?.role === 'vendor') {
      const vendorDoc = await resolveVendorRecord(req.user);
      query.vendor = vendorDoc ? vendorDoc._id : new mongoose.Types.ObjectId();
    }

    const payments = await Payment.find(query)
      .populate('project', 'name projectId')
      .populate('vendor', 'name')
      .populate('verifiedBy', 'name')
      .sort('-date')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    const total = await Payment.countDocuments(query);

    res.json({ success: true, data: payments, pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createPayment = async (req, res) => {
  try {
    const payload = { ...req.body };

    if (req.user?.role === 'vendor') {
      if (mongoose.connection.readyState !== 1) {
        return res.status(503).json({ success: false, message: 'Database unavailable' });
      }
      const vendorDoc = await resolveVendorRecord(req.user);
      if (!vendorDoc) {
        return res.status(400).json({ success: false, message: 'No linked contractor profile found for this account' });
      }
      if (!payload.project || !mongoose.Types.ObjectId.isValid(payload.project)) {
        return res.status(400).json({ success: false, message: 'Valid awarded project selection is required' });
      }
      const targetProject = await Project.findOne({ _id: payload.project, vendor: vendorDoc._id });
      if (!targetProject) {
        return res.status(403).json({ success: false, message: 'You can only submit invoice claims for contracts awarded to your company' });
      }
      payload.vendor = vendorDoc._id;
      payload.status = 'Pending'; // Separation of duties: vendor claims always enter Pending verification
    }

    const payment = await Payment.create(payload);
    let updatedProject = null;
    if (['Approved', 'Processed'].includes(payment.status)) {
      updatedProject = await syncProjectContractMetrics(payment.project, {
        addedAmount: payment.amount,
        paymentAmount: payment.amount,
        reportedProgress: req.body?.certifiedProgress,
        vendorRef: payment.vendor
      });
    }

    await createAuditLog({
      req,
      user: req.user,
      action: 'PAYMENT_CREATED',
      entity: 'Payment',
      entityId: payment._id,
      description: `${req.user?.role === 'vendor' ? 'Vendor submitted invoice claim' : 'Recorded payment'} of ₹${payment.amount}${payment.status ? ` (${payment.status})` : ''}`
    });

    const linkedProj = mongoose.Types.ObjectId.isValid(payment.project)
      ? await Project.findById(payment.project).select('name projectId assignedOfficer vendor')
      : null;
    const stakeholders = await getProjectStakeholderIds(linkedProj);
    const amountCr = `₹${((Number(payment.amount) || 0) / 10000000).toFixed(2)} Cr`;
    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['admin', 'auditor', ...(req.user?.role === 'vendor' ? ['officer'] : [])],
      userIds: stakeholders,
      type: 'payment',
      title: req.user?.role === 'vendor'
        ? `New RA Invoice Claim (${amountCr})`
        : `Disbursement Recorded (${amountCr})`,
      message: `${req.user?.name || 'User'} submitted ${payment.invoiceNumber || 'tranche'} for ${linkedProj?.name || 'contract'} — Status: ${payment.status}.`,
      entityType: 'Payment',
      entityId: payment._id,
      actionLink: linkedProj ? `/projects/${linkedProj._id}` : undefined,
      icon: 'payment'
    });

    res.status(201).json({
      success: true,
      data: payment,
      ...(updatedProject ? {
        projectSummary: {
          amountSpent: updatedProject.amountSpent,
          physicalProgress: updatedProject.physicalProgress,
          riskScore: updatedProject.riskScore,
          riskLevel: updatedProject.riskLevel,
          status: updatedProject.status
        }
      } : {})
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updatePayment = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid payment ID' });
    }
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable' });
    }

    const previousPayment = await Payment.findById(req.params.id);
    if (!previousPayment) return res.status(404).json({ success: false, message: 'Payment not found' });

    const updates = { ...req.body };
    if (updates.status && ['Approved', 'Processed', 'Rejected'].includes(updates.status) && req.user?._id && mongoose.Types.ObjectId.isValid(req.user._id)) {
      updates.verifiedBy = req.user._id;
    }

    const payment = await Payment.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true })
      .populate('project', 'name projectId assignedOfficer');
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });

    const wasApproved = ['Approved', 'Processed'].includes(previousPayment.status);
    const isNowApproved = ['Approved', 'Processed'].includes(payment.status);
    let updatedProject = null;
    if (!wasApproved && isNowApproved) {
      updatedProject = await syncProjectContractMetrics(payment.project?._id || payment.project, {
        addedAmount: payment.amount,
        paymentAmount: payment.amount,
        reportedProgress: req.body?.certifiedProgress,
        vendorRef: payment.vendor
      });
    } else if (wasApproved && !isNowApproved) {
      const prevAmt = Math.abs(Number(previousPayment.amount) || 0);
      updatedProject = await syncProjectContractMetrics(payment.project?._id || payment.project, {
        addedAmount: -prevAmt,
        paymentAmount: -prevAmt,
        vendorRef: payment.vendor
      });
    }

    try {
      await createAuditLog({
        req,
        user: req.user,
        action: 'PAYMENT_UPDATED',
        entity: 'Payment',
        entityId: payment._id,
        entityName: payment.invoiceNumber || payment.purpose,
        description: `Updated payment status to ${payment.status} for ${payment.project?.name || 'project'}${updatedProject ? ` (spent=₹${(updatedProject.amountSpent / 10000000).toFixed(2)} Cr, progress=${updatedProject.physicalProgress}%)` : ''}`
      });
    } catch {}

    const vendorUsers = await getVendorUserIds(payment.vendor);
    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['admin', 'auditor'],
      userIds: [...vendorUsers, payment.project?.assignedOfficer],
      type: payment.status === 'Rejected' ? 'warning' : 'payment',
      title: `Payment ${payment.status}: ${payment.invoiceNumber || 'Tranche'}`,
      message: `Officer ${req.user?.name || ''} marked ₹${((Number(payment.amount) || 0) / 10000000).toFixed(2)} Cr claim as ${payment.status} (${payment.project?.name || 'Contract'}).${updatedProject ? ` Contract updated: ₹${(updatedProject.amountSpent / 10000000).toFixed(2)} Cr spent (${updatedProject.physicalProgress}% progress).` : ''}`.trim(),
      entityType: 'Payment',
      entityId: payment._id,
      actionLink: payment.project?._id ? `/projects/${payment.project._id}` : undefined,
      icon: 'payment'
    });

    res.json({
      success: true,
      data: payment,
      ...(updatedProject ? {
        projectSummary: {
          amountSpent: updatedProject.amountSpent,
          physicalProgress: updatedProject.physicalProgress,
          riskScore: updatedProject.riskScore,
          riskLevel: updatedProject.riskLevel,
          status: updatedProject.status
        }
      } : {})
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
