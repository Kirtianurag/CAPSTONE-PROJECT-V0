const mongoose = require('mongoose');
const Project = require('../models/Project');
const Vendor = require('../models/Vendor');
const { analyzeProject } = require('./aiService');
const { getStoredRiskWeights } = require('../controllers/settingsController');

/**
 * Apply an approved bill/disbursement amount and/or certified physical progress
 * onto the linked Project and Vendor contract metrics, then refresh AI risk scoring.
 */
async function syncProjectContractMetrics(projectRef, {
  addedAmount = 0,
  paymentAmount = 0,
  reportedProgress,
  vendorRef
} = {}) {
  if (mongoose.connection.readyState !== 1) return null;
  const projectId = projectRef?._id || projectRef;
  if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) return null;

  const project = await Project.findById(projectId);
  if (!project) return null;

  let changed = false;

  const deltaSpent = Number(addedAmount);
  if (Number.isFinite(deltaSpent) && deltaSpent !== 0) {
    project.amountSpent = Math.max(0, Math.round((Number(project.amountSpent) || 0) + deltaSpent));
    changed = true;
  }

  if (reportedProgress !== undefined && reportedProgress !== null && reportedProgress !== '') {
    const pct = Number(reportedProgress);
    if (Number.isFinite(pct) && pct >= 0 && pct <= 100) {
      const nextPct = Math.max(Number(project.physicalProgress) || 0, Math.round(pct * 10) / 10);
      if (nextPct !== project.physicalProgress) {
        project.physicalProgress = nextPct;
        changed = true;
      }
      if (nextPct >= 100 && project.status !== 'Completed') {
        project.status = 'Completed';
        project.actualCompletion = project.actualCompletion || new Date();
        changed = true;
      } else if (nextPct > 0 && project.status === 'Planned') {
        project.status = 'In Progress';
        changed = true;
      }
    }
  }

  if (changed) {
    try {
      const weights = await getStoredRiskWeights();
      const riskResult = await analyzeProject({
        approvedBudget: project.approvedBudget,
        amountSpent: project.amountSpent,
        physicalProgress: project.physicalProgress,
        expectedProgress: project.expectedProgress,
        startDate: project.startDate,
        expectedCompletion: project.expectedCompletion,
        status: project.status,
        projectType: project.projectType,
        weights
      });
      if (riskResult) {
        if (typeof riskResult.riskScore === 'number') project.riskScore = riskResult.riskScore;
        if (riskResult.riskLevel) project.riskLevel = riskResult.riskLevel;
        if (riskResult.factorBreakdown) project.riskFactors = riskResult.factorBreakdown;
        if (riskResult.recommendations) project.aiRecommendations = riskResult.recommendations;
        project.lastAiAnalysis = new Date();
      }
    } catch {
      // Non-fatal if AI service unavailable
    }
    await project.save();
  }

  // Update linked Vendor cumulative disbursements cleanly
  const targetVendorId = vendorRef?._id || vendorRef || project.vendor;
  const deltaPaid = Number(paymentAmount);
  if (targetVendorId && mongoose.Types.ObjectId.isValid(targetVendorId) && Number.isFinite(deltaPaid) && deltaPaid !== 0) {
    const vendorDoc = await Vendor.findById(targetVendorId);
    if (vendorDoc) {
      vendorDoc.totalPaymentsReceived = Math.max(0, Math.round((Number(vendorDoc.totalPaymentsReceived) || 0) + deltaPaid));
      await vendorDoc.save();
    }
  }

  return project;
}

module.exports = { syncProjectContractMetrics };
