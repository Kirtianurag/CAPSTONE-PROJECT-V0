const mongoose = require('mongoose');
const {
  syncLiveGovData,
  getSyncStatus,
  ingestGovDataset,
  recalibrateAiEngine
} = require('../services/govDataSyncService');
const { getModelStatus } = require('../services/aiService');
const { createAuditLog } = require('../services/auditService');
const { notifyRoleStakeholders } = require('../services/notificationService');

exports.status = async (req, res) => {
  try {
    const info = await getSyncStatus();
    res.json({ success: true, data: info });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.aiModelStatus = async (req, res) => {
  try {
    const status = await getModelStatus();
    res.json({ success: true, data: status });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.retrainAiModel = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable for corpus retraining' });
    }
    const result = await recalibrateAiEngine();
    await createAuditLog({
      req,
      user: req.user,
      action: 'AI_ANALYSIS_EXECUTED',
      entity: 'Project',
      entityName: 'ML Risk & Peer Benchmark Engine',
      description: `Recalibrated AI models from ${result.corpusCount} real projects (${result.confirmedFraudLabels || 0} confirmed irregularities, ${result.clearedLabels || 0} cleared cases)`
    });
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.importGovDataset = async (req, res) => {
  try {
    const uploadedContent = req.file ? req.file.buffer.toString('utf8') : (req.body?.content || '');
    const ext = req.file?.originalname?.toLowerCase().endsWith('.json') ? 'json' : 'csv';
    const format = req.body?.format || ext;
    const sourceLabel = req.body?.sourceLabel || req.file?.originalname || 'Uploaded Government CSV/JSON';

    const summary = await ingestGovDataset({
      format,
      content: uploadedContent,
      rows: req.body?.rows,
      sourceLabel
    });

    await createAuditLog({
      req,
      user: req.user,
      action: 'DATA_SYNC_EXECUTED',
      entity: 'Project',
      entityName: sourceLabel,
      description: `Imported ${summary.totalImported} projects from ${sourceLabel} across ${summary.statesCovered} states (${summary.createdCount} new, ${summary.updatedCount} updated)`
    });

    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['admin', 'officer', 'investigator', 'auditor'],
      type: 'system',
      title: `Dataset Imported (${summary.totalImported} Projects)`,
      message: `${req.user?.name || 'Official'} imported ${summary.totalImported} works from "${sourceLabel}" (${summary.highRiskCount} flagged high-risk).`,
      entityType: 'Project',
      actionLink: '/projects',
      icon: 'globe'
    });

    res.json({ success: true, data: summary });
  } catch (error) {
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
};

exports.triggerLiveSync = async (req, res) => {
  try {
    const { source = 'all', limit = 16, ogdApiKey, ogdResourceId } = req.body || {};
    const summary = await syncLiveGovData({
      source,
      limit: Math.min(35, Math.max(5, Number(limit) || 16)),
      ogdApiKey,
      ogdResourceId
    });

    await createAuditLog({
      req,
      user: req.user,
      action: 'DATA_SYNC_EXECUTED',
      entity: 'Project',
      entityName: summary.sourcesUsed.join(', ') || 'Public Dataset',
      description: `Synced ${summary.totalSynced} live public projects across ${summary.statesCovered} states (${summary.createdCount} new, ${summary.updatedCount} updated)`
    });

    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['admin', 'officer', 'investigator', 'auditor'],
      type: 'system',
      title: `Live Gov Data Synced (${summary.totalSynced} Projects)`,
      message: `${req.user?.name || 'Official'} (${req.user?.role}) synced ${summary.totalSynced} public works across ${summary.statesCovered} states (${summary.highRiskCount} high-risk).`,
      entityType: 'Project',
      actionLink: '/projects',
      icon: 'globe'
    });

    res.json({ success: true, data: summary });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
