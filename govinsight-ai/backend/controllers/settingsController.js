const mongoose = require('mongoose');
const Setting = require('../models/Setting');
const { createAuditLog } = require('../services/auditService');
const { notifyRoleStakeholders } = require('../services/notificationService');

const DEFAULT_RISK_WEIGHTS = {
  financialMismatch: 25,
  progressAnomaly: 20,
  delayDays: 20,
  costOutlier: 15,
  duplicateSimilarity: 10,
  vendorPattern: 5,
  documentInconsistency: 5
};

let cachedRiskWeights = { ...DEFAULT_RISK_WEIGHTS };

function sanitizeWeights(raw = {}) {
  const cleaned = {};
  for (const key of Object.keys(DEFAULT_RISK_WEIGHTS)) {
    const num = Number(raw[key] ?? DEFAULT_RISK_WEIGHTS[key]);
    cleaned[key] = Number.isFinite(num) && num >= 0 ? num : DEFAULT_RISK_WEIGHTS[key];
  }
  return cleaned;
}

exports.getStoredRiskWeights = async () => {
  try {
    if (mongoose.connection.readyState === 1) {
      const doc = await Setting.findOne({ key: 'risk_weights' }).maxTimeMS(2000);
      if (doc && doc.value) {
        cachedRiskWeights = sanitizeWeights(doc.value);
      }
    }
  } catch {
    // Fallback cleanly to in-memory/default weights
  }
  return cachedRiskWeights;
};

exports.getRiskWeights = async (req, res) => {
  try {
    const weights = await exports.getStoredRiskWeights();
    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['admin', 'officer', 'investigator', 'auditor'],
      type: 'system',
      title: 'AI Risk Weights Recalibrated',
      message: `${req.user?.name || 'Admin'} (${req.user?.role || 'system'}) updated composite risk weights (Financial Mismatch ${weights.financialMismatch}%, Timeline Delay ${weights.delayDays}%).`,
      entityType: 'Setting',
      actionLink: '/settings',
      icon: 'shield'
    });

    res.json({ success: true, data: weights });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateRiskWeights = async (req, res) => {
  try {
    const weights = sanitizeWeights(req.body);
    const total = Object.values(weights).reduce((acc, v) => acc + v, 0);
    if (Math.round(total) !== 100) {
      return res.status(400).json({
        success: false,
        message: `Risk weights must sum to 100% (currently ${total}%)`
      });
    }

    const previousValue = { ...cachedRiskWeights };
    cachedRiskWeights = weights;

    try {
      if (mongoose.connection.readyState === 1) {
        await Setting.findOneAndUpdate(
          { key: 'risk_weights' },
          { value: weights, updatedBy: req.user?._id },
          { upsert: true, new: true, runValidators: true }
        );
      }
    } catch (dbErr) {
      console.warn('Settings persistence fallback:', dbErr.message);
    }

    try {
      await createAuditLog({
        req,
        user: req.user,
        action: 'SETTINGS_UPDATED',
        entity: 'Setting',
        entityName: 'risk_weights',
        previousValue,
        newValue: weights,
        description: `Updated AI composite risk weights (mismatch=${weights.financialMismatch}%, delay=${weights.delayDays}%, outlier=${weights.costOutlier}%)`
      });
    } catch {
      // Non-fatal audit logging failure
    }

    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['admin', 'officer', 'investigator', 'auditor'],
      type: 'system',
      title: 'AI Risk Weights Recalibrated',
      message: `${req.user?.name || 'Admin'} (${req.user?.role || 'system'}) updated composite risk weights (Financial Mismatch ${weights.financialMismatch}%, Timeline Delay ${weights.delayDays}%).`,
      entityType: 'Setting',
      actionLink: '/settings',
      icon: 'shield'
    });

    res.json({ success: true, data: weights });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.DEFAULT_RISK_WEIGHTS = DEFAULT_RISK_WEIGHTS;
