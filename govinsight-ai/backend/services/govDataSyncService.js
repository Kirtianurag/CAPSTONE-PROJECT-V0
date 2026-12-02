const axios = require('axios');
const mongoose = require('mongoose');
const Project = require('../models/Project');
const Vendor = require('../models/Vendor');
const Anomaly = require('../models/Anomaly');
const Investigation = require('../models/Investigation');
const {
  analyzeProject,
  detectAnomaly,
  generateFallbackAnalysis,
  generateFallbackAnomaly,
  retrainModels,
  getModelStatus,
  AI_SERVICE_URL
} = require('./aiService');
const { resolveIndiaLocation, hashSeed } = require('../data/indiaLocations');

const FALLBACK_USD_TO_INR = 84.5;
let cachedFxRate = { rate: FALLBACK_USD_TO_INR, fetchedAt: 0, live: false };
const WB_API_URL = 'https://search.worldbank.org/api/v2/projects';

async function getUsdToInrRate() {
  const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;
  if (Date.now() - cachedFxRate.fetchedAt < TWELVE_HOURS_MS && cachedFxRate.rate > 0) {
    return cachedFxRate;
  }
  try {
    const res = await axios.get('https://open.er-api.com/v6/latest/USD', { timeout: 4000 });
    const inr = Number(res.data?.rates?.INR);
    if (Number.isFinite(inr) && inr > 50 && inr < 200) {
      cachedFxRate = { rate: Number(inr.toFixed(2)), fetchedAt: Date.now(), live: true };
      return cachedFxRate;
    }
  } catch {
    // Offline fallback stays deterministic
  }
  return { rate: cachedFxRate.rate || FALLBACK_USD_TO_INR, fetchedAt: Date.now(), live: false };
}

function parseCurrencyString(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (!val) return 0;
  const cleaned = String(val).replace(/[^0-9.]/g, '');
  return parseFloat(cleaned) || 0;
}

function parseFlexibleRupeeAmount(val, headerHint = '') {
  if (typeof val === 'number' && Number.isFinite(val)) {
    const hint = String(headerHint || '').toLowerCase();
    if (/cr|crore/.test(hint) && val < 500000) return Math.round(val * 1e7);
    if (/lakh|lac/.test(hint) && val < 5000000) return Math.round(val * 1e5);
    return Math.round(val);
  }
  const raw = String(val || '').trim();
  if (!raw) return 0;
  const lower = `${raw} ${headerHint}`.toLowerCase();
  const num = parseCurrencyString(raw);
  if (!num) return 0;
  if (/\bcr\b|crore/.test(lower) && num < 500000) return Math.round(num * 1e7);
  if (/lakh|lac/.test(lower) && num < 5000000) return Math.round(num * 1e5);
  return Math.round(num);
}

function inferProjectType(text = '') {
  const t = text.toLowerCase();
  if (/road|highway|bridge|corridor|transport|logistics|metro|rail|mobility|pmgsy/.test(t)) return 'Road Construction';
  if (/water|irrigation|river|flood|drainage|canal|sanitation|sewer|jal/.test(t)) return 'Water Supply';
  if (/solar|power|energy|renewable|grid|electric/.test(t)) return 'Energy';
  if (/health|hospital|medical|clinic|aiims/.test(t)) return 'Healthcare';
  if (/school|education|learning|university|skill|technical/.test(t)) return 'Education';
  if (/housing|shelter|slum|resettlement|awas/.test(t)) return 'Housing';
  if (/agri|farm|watershed|crop|ecosystem|landscape/.test(t)) return 'Agriculture';
  if (/digital|infotech|e-gov|cyber|tech|data|smart city/.test(t)) return 'Digital Infrastructure';
  if (/sanitation|swachh|waste/.test(t)) return 'Sanitation';
  return 'Infrastructure';
}

function parseDateSafe(val, fallback) {
  if (!val) return fallback;
  const parsed = new Date(val);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

/**
 * Derive honest timeline & utilization state without inventing fake expenditure or progress.
 */
function deriveHonestMetrics({ startDate, expectedCompletion, wbStatus, explicitSpentPct, explicitProgress, explicitStatus }) {
  const now = Date.now();
  const startMs = startDate.getTime();
  const endMs = Math.max(startMs + 86400000 * 180, expectedCompletion.getTime());
  const rawElapsed = (now - startMs) / (endMs - startMs);
  const expectedProgress = Math.min(98, Math.max(5, Math.round(Math.min(1, Math.max(0.05, rawElapsed)) * 100)));

  if (wbStatus === 'Closed' || explicitStatus === 'Completed') {
    return {
      status: 'Completed',
      physicalProgress: typeof explicitProgress === 'number' ? explicitProgress : 100,
      expectedProgress: 100,
      hasRealExecutionMetrics: true,
      spentPct: typeof explicitSpentPct === 'number' ? Math.min(100, Math.max(0, explicitSpentPct)) : null
    };
  }

  const hasExplicitExec = typeof explicitProgress === 'number' || typeof explicitSpentPct === 'number';
  if (hasExplicitExec) {
    const resolvedProg = typeof explicitProgress === 'number' ? Math.min(100, Math.max(0, explicitProgress)) : 0;
    const delayed = expectedProgress - resolvedProg > 20 || endMs < now;
    return {
      status: explicitStatus || (delayed ? 'Delayed' : 'In Progress'),
      physicalProgress: resolvedProg,
      expectedProgress,
      hasRealExecutionMetrics: true,
      spentPct: typeof explicitSpentPct === 'number' ? Math.min(120, Math.max(0, explicitSpentPct)) : null
    };
  }

  // Metadata-only feed (e.g. World Bank Open Search API without disbursement details)
  return {
    status: endMs < now ? 'Delayed' : 'In Progress',
    physicalProgress: 0,
    expectedProgress,
    hasRealExecutionMetrics: false,
    spentPct: null
  };
}

async function fetchWorldBankIndiaProjects(limit = 20) {
  const rows = Math.min(40, Math.max(limit * 2, 25));
  const [fx, response] = await Promise.all([
    getUsdToInrRate(),
    axios.get(WB_API_URL, {
      params: {
        format: 'json',
        countrycode_exact: 'IN',
        rows,
        os: 0,
        fl: 'id,project_name,status,totalamt,lendprojectcost,boardapprovaldate,closingdate,sector1,impagency,project_abstract,url'
      },
      timeout: 15000
    })
  ]);

  const rawMap = response.data?.projects || {};
  const list = Object.values(rawMap).filter(p => p && p.project_name);

  // Prefer funded projects first, keeping active + closed mix
  const funded = list.filter(p => parseCurrencyString(p.totalamt) > 0 || parseCurrencyString(p.lendprojectcost) > 0);
  const selected = (funded.length >= limit ? funded : list).slice(0, limit);

  return selected.map((p) => {
    const usd = parseCurrencyString(p.totalamt) || parseCurrencyString(p.lendprojectcost) || 45000000;
    const approvedBudget = Math.round(usd * fx.rate);
    const abstractText = p.project_abstract?.['cdata!'] || p.project_abstract || '';
    const agency = p.impagency || 'Government Infrastructure Agency';
    const textContext = `${p.project_name} ${agency} ${abstractText.slice(0, 350)}`;
    const geo = resolveIndiaLocation(textContext, '', '', p.id);

    const startDate = parseDateSafe(p.boardapprovaldate, new Date('2023-04-01'));
    const expectedCompletion = parseDateSafe(p.closingdate, new Date('2027-03-31'));
    const metrics = deriveHonestMetrics({
      startDate,
      expectedCompletion,
      wbStatus: p.status
    });

    const amountSpent = metrics.spentPct !== null
      ? Math.round(approvedBudget * (metrics.spentPct / 100))
      : 0;
    const isClosed = p.status === 'Closed';

    return {
      source: 'worldbank-india',
      sourceLabel: `World Bank India Open API (USD/INR=${fx.rate})`,
      sourceUrl: p.url || `https://projects.worldbank.org/en/projects-operations/project-detail/${p.id}`,
      projectId: `WB-${p.id}`,
      name: p.project_name.trim(),
      description: abstractText
        ? `${abstractText.replace(/\s+/g, ' ').trim().slice(0, 420)} [Source: World Bank India API]`
        : `Federated public infrastructure operation implemented by ${agency}. [Source: World Bank India API]`,
      department: agency.split(',')[0].trim().slice(0, 80),
      state: geo.state,
      district: geo.district,
      location: geo.location,
      latitude: geo.latitude,
      longitude: geo.longitude,
      projectType: inferProjectType(textContext),
      approvedBudget,
      amountSpent,
      physicalProgress: metrics.physicalProgress,
      expectedProgress: metrics.expectedProgress,
      startDate,
      expectedCompletion,
      status: metrics.status,
      vendorName: agency.split(',')[0].trim().slice(0, 70),
      metricsSource: 'metadata-only',
      verifiedDisbursement: Boolean(isClosed),
      tags: ['live-synced', 'worldbank-india', ...(isClosed ? [] : ['awaiting-utilization-feed'])]
    };
  });
}

async function fetchOgdIndiaRecords({ apiKey, resourceId, limit = 15 }) {
  if (!apiKey || !resourceId) return { records: [], skippedReason: 'OGD API key or resource ID not provided' };

  const response = await axios.get(`https://api.data.gov.in/resource/${encodeURIComponent(resourceId.trim())}`, {
    params: {
      'api-key': apiKey.trim(),
      format: 'json',
      limit
    },
    timeout: 15000
  });

  const rows = Array.isArray(response.data?.records) ? response.data.records : [];
  const normalized = rows.map((r, idx) => {
    const rawState = r.state_name || r.state || r.statename || r.state_ut || '';
    const rawDistrict = r.district_name || r.district || r.constituency || '';
    const workName = r.work_name || r.work_description || r.project_name || r.work || r.scheme_name || `MPLADS Regional Work #${idx + 1}`;
    const rawBudget = parseCurrencyString(r.sanctioned_amount || r.cost || r.amount_sanctioned || r.estimated_cost || 0);
    // OGD MPLADS amounts are commonly in Lakhs unless > 100000
    const approvedBudget = rawBudget > 100000 ? Math.round(rawBudget) : Math.round((rawBudget || 45) * 100000);
    const rawSpent = parseCurrencyString(r.expenditure || r.amount_spent || r.utilization || 0);
    const amountSpentRaw = rawSpent > 100000 ? Math.round(rawSpent) : Math.round(rawSpent * 100000);
    const explicitProgRaw = r.physical_progress ?? r.physicalProgress ?? r.completion_pct ?? r.progress;
    const explicitProg = explicitProgRaw !== undefined && explicitProgRaw !== '' && Number.isFinite(Number(explicitProgRaw))
      ? Math.min(100, Math.max(0, Number(explicitProgRaw)))
      : undefined;
    const statusText = String(r.work_status || r.status || '').toLowerCase();
    const isCompleted = /complet|finish|closed/.test(statusText);

    const projectId = `OGD-${resourceId.slice(0, 6).toUpperCase()}-${r.id || r.work_code || (idx + 1)}`;
    const geo = resolveIndiaLocation(workName, rawState, rawDistrict, projectId);
    const startDate = parseDateSafe(r.sanction_date || r.year, new Date('2023-06-01'));
    const expectedCompletion = parseDateSafe(r.completion_date, new Date('2025-12-31'));

    const metrics = deriveHonestMetrics({
      startDate,
      expectedCompletion,
      explicitStatus: isCompleted ? 'Completed' : undefined,
      explicitProgress: isCompleted ? 100 : explicitProg,
      explicitSpentPct: approvedBudget > 0 && amountSpentRaw > 0 ? (amountSpentRaw / approvedBudget) * 100 : undefined
    });
    const hasReportedExec = amountSpentRaw > 0 || explicitProg !== undefined || isCompleted;

    return {
      source: 'ogd-india',
      sourceLabel: 'OGD India (data.gov.in)',
      sourceUrl: `https://data.gov.in/resource/${encodeURIComponent(resourceId.trim())}`,
      projectId,
      name: String(workName).trim().slice(0, 140),
      description: `Synced from Open Government Data Platform India (Resource: ${resourceId}). Work status: ${r.work_status || r.status || metrics.status}.`,
      department: r.implementing_agency || r.department || 'MPLADS / District Administration',
      state: geo.state,
      district: geo.district,
      location: geo.location,
      latitude: geo.latitude,
      longitude: geo.longitude,
      projectType: inferProjectType(workName),
      approvedBudget,
      amountSpent: amountSpentRaw,
      physicalProgress: metrics.physicalProgress,
      expectedProgress: metrics.expectedProgress,
      startDate,
      expectedCompletion,
      status: metrics.status,
      vendorName: r.implementing_agency || r.contractor || `${geo.district} Civic Works Division`,
      metricsSource: hasReportedExec ? 'ogd-reported' : 'metadata-only',
      verifiedDisbursement: hasReportedExec,
      tags: ['live-synced', 'ogd-india', ...(hasReportedExec ? [] : ['awaiting-utilization-feed'])]
    };
  });

  return { records: normalized, skippedReason: null };
}

function parseCsvRows(csvText = '') {
  const clean = String(csvText || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);

  if (rows.length < 2) return [];
  const headers = rows[0].map(h => h.trim());
  return rows.slice(1).map((cols) => {
    const obj = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = cols[idx] !== undefined ? cols[idx] : '';
    });
    return obj;
  });
}

function findColumnMatch(rowObj, candidatePatterns) {
  const keys = Object.keys(rowObj || {});
  for (const pat of candidatePatterns) {
    const foundKey = keys.find(k => pat.test(k.trim().toLowerCase()));
    if (foundKey && rowObj[foundKey] !== '' && rowObj[foundKey] !== undefined && rowObj[foundKey] !== null) {
      return { key: foundKey, value: rowObj[foundKey] };
    }
  }
  return { key: '', value: '' };
}

function normalizeDatasetRows(rawRows = [], sourceLabel = 'Government CSV/JSON Dataset') {
  return rawRows
    .map((row, idx) => {
      const idMatch = findColumnMatch(row, [/^project.?id$/, /^work.?code$/, /^code$/, /^id$/]);
      const nameMatch = findColumnMatch(row, [/project.?name/, /work.?name/, /work.?title/, /project.?title/, /scheme/, /^name$/, /^title$/]);
      const rawName = String(nameMatch.value || '').trim();
      if (!rawName) return null;

      const stateMatch = findColumnMatch(row, [/^state/, /state.?name/, /state.?ut/]);
      const distMatch = findColumnMatch(row, [/^district/, /constituency/, /city/]);
      const deptMatch = findColumnMatch(row, [/department/, /ministry/, /agency/, /implementing/]);
      const sectorMatch = findColumnMatch(row, [/project.?type/, /sector/, /category/]);
      const vendorMatch = findColumnMatch(row, [/contractor/, /vendor/, /agency/, /builder/]);

      const budgetMatch = findColumnMatch(row, [/approved.?budget/, /sanctioned.?amount/, /revised.?cost/, /estimated.?cost/, /original.?cost/, /budget/, /cost/, /outlay/]);
      const spentMatch = findColumnMatch(row, [/amount.?spent/, /expenditure/, /spent/, /disbursed/, /utilization/]);
      const progMatch = findColumnMatch(row, [/physical.?progress/, /completion/, /progress/, /physical/]);
      const startMatch = findColumnMatch(row, [/start.?date/, /sanction.?date/, /approval.?date/]);
      const endMatch = findColumnMatch(row, [/expected.?completion/, /completion.?date/, /closing.?date/, /target.?date/]);
      const statusMatch = findColumnMatch(row, [/^status$/, /work.?status/, /project.?status/]);

      const approvedBudget = parseFlexibleRupeeAmount(budgetMatch.value, budgetMatch.key) || 50000000;
      const amountSpent = parseFlexibleRupeeAmount(spentMatch.value, spentMatch.key);
      const rawProg = parseFloat(String(progMatch.value || '').replace(/[^0-9.]/g, ''));
      const hasProg = !Number.isNaN(rawProg);
      const hasSpend = spentMatch.value !== '' && amountSpent >= 0 && Number.isFinite(amountSpent);
      const statusText = String(statusMatch.value || '').trim();
      const isCompleted = /complet|closed|finish/i.test(statusText);

      const projectId = String(idMatch.value || `CSV-${Date.now().toString().slice(-5)}-${idx + 1}`).trim();
      const geo = resolveIndiaLocation(rawName, String(stateMatch.value || ''), String(distMatch.value || ''), projectId);
      const startDate = parseDateSafe(startMatch.value, new Date('2023-06-01'));
      const expectedCompletion = parseDateSafe(endMatch.value, new Date('2026-06-30'));
      const hasExecData = hasProg || (hasSpend && amountSpent > 0) || isCompleted;

      const metrics = deriveHonestMetrics({
        startDate,
        expectedCompletion,
        explicitStatus: ['Planned', 'In Progress', 'Delayed', 'Completed', 'Under Review'].includes(statusText) ? statusText : (isCompleted ? 'Completed' : undefined),
        explicitProgress: hasProg ? rawProg : (isCompleted ? 100 : undefined),
        explicitSpentPct: approvedBudget > 0 && amountSpent > 0 ? (amountSpent / approvedBudget) * 100 : undefined
      });

      const validTypes = ['Infrastructure', 'Healthcare', 'Education', 'Water Supply', 'Road Construction', 'Housing', 'Sanitation', 'Energy', 'Agriculture', 'Digital Infrastructure', 'Other'];
      const matchedType = validTypes.find(t => t.toLowerCase() === String(sectorMatch.value || '').trim().toLowerCase());

      return {
        source: 'csv-import',
        sourceLabel,
        projectId,
        name: rawName.slice(0, 140),
        description: `Imported from ${sourceLabel}. ${deptMatch.value ? `Agency: ${deptMatch.value}.` : ''}`.trim(),
        department: String(deptMatch.value || 'State Public Works Department').slice(0, 80),
        state: geo.state,
        district: geo.district,
        location: geo.location,
        latitude: geo.latitude,
        longitude: geo.longitude,
        projectType: matchedType || inferProjectType(`${rawName} ${sectorMatch.value}`),
        approvedBudget,
        amountSpent: Number.isFinite(amountSpent) ? amountSpent : 0,
        physicalProgress: metrics.physicalProgress,
        expectedProgress: metrics.expectedProgress,
        startDate,
        expectedCompletion,
        status: metrics.status,
        vendorName: String(vendorMatch.value || deptMatch.value || `${geo.district} Infrastructure Contractor`).slice(0, 70),
        metricsSource: hasExecData ? 'csv-import' : 'metadata-only',
        verifiedDisbursement: hasExecData,
        tags: ['csv-imported', ...(hasExecData ? [] : ['awaiting-utilization-feed'])]
      };
    })
    .filter(Boolean);
}

async function buildAiTrainingCorpus() {
  if (mongoose.connection.readyState !== 1) return [];

  const [projects, resolvedCases] = await Promise.all([
    Project.find({}).select('projectId name projectType state approvedBudget amountSpent physicalProgress expectedProgress startDate expectedCompletion status vendor metricsSource').lean(),
    Investigation.find({ decision: { $in: ['Irregularity Confirmed', 'No Irregularity Found'] } })
      .select('project decision')
      .sort('-resolvedAt -updatedAt')
      .lean()
  ]);

  const verdictByProject = new Map();
  resolvedCases.forEach((inv) => {
    const pid = String(inv.project || '');
    if (pid && !verdictByProject.has(pid)) {
      verdictByProject.set(pid, inv.decision);
    }
  });

  const vendorCounts = new Map();
  projects.forEach((p) => {
    const vid = String(p.vendor || '');
    if (vid) vendorCounts.set(vid, (vendorCounts.get(vid) || 0) + 1);
  });

  return projects.map((p) => ({
    projectId: p.projectId,
    name: p.name,
    projectType: p.projectType || 'Other',
    state: p.state || 'Unknown',
    approvedBudget: p.approvedBudget || 0,
    amountSpent: p.amountSpent || 0,
    physicalProgress: p.physicalProgress || 0,
    expectedProgress: p.expectedProgress || 50,
    startDate: p.startDate,
    expectedCompletion: p.expectedCompletion,
    status: p.status,
    metricsSource: p.metricsSource || 'verified-portal',
    metricsAvailable: p.metricsSource !== 'metadata-only',
    vendorProjectCount: p.vendor ? (vendorCounts.get(String(p.vendor)) || 1) : 1,
    investigationDecision: verdictByProject.get(String(p._id)) || null
  }));
}

async function recalibrateAiEngine() {
  if (mongoose.connection.readyState !== 1) {
    const modelStatus = await getModelStatus();
    return { recalibrated: false, reason: 'MongoDB disconnected', corpusCount: 0, modelStatus };
  }
  const corpus = await buildAiTrainingCorpus();
  if (corpus.length === 0) {
    const modelStatus = await getModelStatus();
    return { recalibrated: false, reason: 'No project records in corpus yet', corpusCount: 0, modelStatus };
  }
  const trainRes = await retrainModels(corpus);
  return {
    recalibrated: Boolean(trainRes?.retrained),
    corpusCount: corpus.length,
    confirmedFraudLabels: corpus.filter(c => c.investigationDecision === 'Irregularity Confirmed').length,
    clearedLabels: corpus.filter(c => c.investigationDecision === 'No Irregularity Found').length,
    modelStatus: trainRes?.status || trainRes
  };
}

async function isAiServiceReachable() {
  try {
    await axios.get(`${AI_SERVICE_URL}/health`, { timeout: 1000 });
    return true;
  } catch {
    return false;
  }
}

async function upsertProjectWithAi(item, useLiveAi = true) {
  // Upsert implementing agency / contractor vendor
  const vendorReg = `GOV-${hashSeed(item.vendorName).toString(16).toUpperCase().slice(0, 8)}`;
  const vendor = await Vendor.findOneAndUpdate(
    { registrationNumber: vendorReg },
    {
      $setOnInsert: {
        name: item.vendorName || `${item.state} Infrastructure Agency`,
        registrationNumber: vendorReg,
        type: 'Construction',
        state: item.state,
        isActive: true
      }
    },
    { upsert: true, new: true }
  );

  // Score project via FastAPI AI service when running, or instant deterministic fallback
  const payload = {
    approvedBudget: item.approvedBudget,
    amountSpent: item.amountSpent,
    physicalProgress: item.physicalProgress,
    expectedProgress: item.expectedProgress,
    startDate: item.startDate,
    expectedCompletion: item.expectedCompletion,
    status: item.status,
    projectType: item.projectType,
    state: item.state,
    metricsSource: item.metricsSource || 'verified-portal',
    metricsAvailable: item.metricsSource !== 'metadata-only'
  };

  const [riskResult, anomalyResult] = useLiveAi
    ? await Promise.all([analyzeProject(payload), detectAnomaly(payload)])
    : [generateFallbackAnalysis(payload), generateFallbackAnomaly(payload)];

  const existing = await Project.findOne({ projectId: item.projectId });
  const project = await Project.findOneAndUpdate(
    { projectId: item.projectId },
    {
      $set: {
        name: item.name,
        description: item.description,
        department: item.department,
        state: item.state,
        district: item.district,
        location: item.location,
        latitude: item.latitude,
        longitude: item.longitude,
        projectType: item.projectType,
        approvedBudget: item.approvedBudget,
        amountSpent: item.amountSpent,
        physicalProgress: item.physicalProgress,
        expectedProgress: item.expectedProgress,
        startDate: item.startDate,
        expectedCompletion: item.expectedCompletion,
        status: item.status,
        vendor: vendor._id,
        riskScore: riskResult.riskScore,
        riskLevel: riskResult.riskLevel,
        lastAiAnalysis: new Date(),
        riskFactors: riskResult.factorBreakdown || [],
        aiRecommendations: riskResult.recommendations || [],
        tags: item.tags,
        dataSource: item.source || 'gov-sync',
        sourceUrl: item.sourceUrl,
        metricsSource: item.metricsSource || 'metadata-only',
        verifiedDisbursement: Boolean(item.verifiedDisbursement),
        isPublic: true
      }
    },
    { upsert: true, new: true }
  );

  // Link project to vendor & aggregate vendor risk
  await Vendor.updateOne(
    { _id: vendor._id },
    {
      $addToSet: { projects: project._id },
      $set: {
        riskScore: riskResult.riskScore,
        riskLevel: riskResult.riskLevel === 'CRITICAL' ? 'HIGH' : riskResult.riskLevel
      }
    }
  );

  // Record AI anomaly alert when flagged
  const VALID_ANOMALY_TYPES = new Set([
    'Cost Overrun',
    'Payment Irregularity',
    'Progress Discrepancy',
    'Timeline Anomaly',
    'Vendor Pattern',
    'Document Inconsistency',
    'Budget Anomaly',
    'Other'
  ]);
  const safeAnomalyType = VALID_ANOMALY_TYPES.has(anomalyResult.anomalyType)
    ? anomalyResult.anomalyType
    : 'Budget Anomaly';

  if (anomalyResult.anomalyDetected || riskResult.riskLevel === 'HIGH' || riskResult.riskLevel === 'CRITICAL') {
    const existingAnomaly = await Anomaly.findOne({ project: project._id, status: { $ne: 'Resolved' } });
    if (!existingAnomaly) {
      await Anomaly.create({
        project: project._id,
        type: safeAnomalyType,
        severity: riskResult.riskLevel,
        description: riskResult.reasons?.[0] || `AI risk engine flagged ${item.name} during live sync`,
        reasons: riskResult.reasons || [],
        aiConfidence: riskResult.riskScore,
        metrics: riskResult.metrics
      });
    }
    const anomalyCount = await Anomaly.countDocuments({ project: project._id, status: { $ne: 'Resolved' } });
    await Project.updateOne({ _id: project._id }, { $set: { anomalyCount } });
  }

  return {
    project,
    isNew: !existing
  };
}

async function syncLiveGovData({ source = 'all', limit = 16, ogdApiKey, ogdResourceId } = {}) {
  if (mongoose.connection.readyState !== 1) {
    throw new Error('MongoDB is disconnected. Start MongoDB before syncing live datasets.');
  }

  const effectiveOgdKey = ogdApiKey || process.env.DATA_GOV_API_KEY;
  const effectiveOgdRes = ogdResourceId || process.env.DATA_GOV_RESOURCE_ID;

  const collected = [];
  const sourcesUsed = [];
  const warnings = [];

  if (source === 'all' || source === 'worldbank') {
    const wbItems = await fetchWorldBankIndiaProjects(limit);
    collected.push(...wbItems);
    if (wbItems.length > 0) sourcesUsed.push('World Bank India Open API');
  }

  if (source === 'all' || source === 'ogd') {
    if (effectiveOgdKey && effectiveOgdRes) {
      try {
        const ogdRes = await fetchOgdIndiaRecords({
          apiKey: effectiveOgdKey,
          resourceId: effectiveOgdRes,
          limit: Math.min(limit, 20)
        });
        collected.push(...ogdRes.records);
        if (ogdRes.records.length > 0) sourcesUsed.push('OGD India (data.gov.in)');
      } catch (err) {
        warnings.push(`OGD data.gov.in fetch warning: ${err.message}`);
      }
    } else if (source === 'ogd') {
      throw new Error('OGD India API requires both DATA_GOV_API_KEY and DATA_GOV_RESOURCE_ID.');
    } else {
      warnings.push('OGD data.gov.in skipped (optional API Key & Resource ID not supplied).');
    }
  }

  let createdCount = 0;
  let updatedCount = 0;
  let highRiskCount = 0;
  const syncedStates = new Set();

  const useLiveAi = await isAiServiceReachable();
  if (!useLiveAi) {
    warnings.push('AI scoring used built-in deterministic engine (FastAPI service on :8000 offline during sync).');
  }

  for (const item of collected) {
    const { project, isNew } = await upsertProjectWithAi(item, useLiveAi);
    if (isNew) createdCount++;
    else updatedCount++;
    if (project.riskLevel === 'HIGH' || project.riskLevel === 'CRITICAL') highRiskCount++;
    syncedStates.add(project.state);
  }

  let aiCalibration = null;
  if (useLiveAi && collected.length > 0) {
    try {
      aiCalibration = await recalibrateAiEngine();
    } catch {}
  }

  return {
    totalSynced: collected.length,
    createdCount,
    updatedCount,
    highRiskCount,
    statesCovered: syncedStates.size,
    sourcesUsed,
    warnings,
    aiCalibration,
    syncedAt: new Date().toISOString()
  };
}

function parseDatasetPayload({ format, content, rows }) {
  if (Array.isArray(rows)) return rows;
  const rawStr = String(content || '').trim();
  if (!rawStr) return [];
  const lowerFmt = String(format || '').toLowerCase();
  if (lowerFmt === 'json' || rawStr.startsWith('[') || rawStr.startsWith('{')) {
    const parsed = JSON.parse(rawStr);
    if (Array.isArray(parsed)) return parsed;
    if (Array.isArray(parsed.records)) return parsed.records;
    if (Array.isArray(parsed.data)) return parsed.data;
    return [];
  }
  return parseCsvRows(rawStr);
}

async function ingestGovDataset({ format = 'csv', content = '', rows = null, sourceLabel = 'Uploaded Government Dataset' } = {}) {
  const rawRows = parseDatasetPayload({ format, content, rows });
  const normalized = normalizeDatasetRows(rawRows, sourceLabel).slice(0, 200);
  if (normalized.length === 0) {
    const err = new Error('No valid project records found. Include columns such as projectName (or work_name), state, approvedBudget/sanctioned_amount, and optional amountSpent/physicalProgress.');
    err.statusCode = 400;
    throw err;
  }

  if (mongoose.connection.readyState !== 1) {
    const err = new Error('Database unavailable');
    err.statusCode = 503;
    throw err;
  }

  const useLiveAi = await isAiServiceReachable();
  const warnings = [];
  if (!useLiveAi) {
    warnings.push('AI scoring used built-in deterministic engine (FastAPI service on :8000 offline during import).');
  }

  let createdCount = 0;
  let updatedCount = 0;
  let highRiskCount = 0;
  const syncedStates = new Set();

  for (const item of normalized) {
    const { project, isNew } = await upsertProjectWithAi(item, useLiveAi);
    if (isNew) createdCount++;
    else updatedCount++;
    if (project.riskLevel === 'HIGH' || project.riskLevel === 'CRITICAL') highRiskCount++;
    syncedStates.add(project.state);
  }

  let aiCalibration = null;
  if (useLiveAi) {
    try {
      aiCalibration = await recalibrateAiEngine();
    } catch {}
  }

  return {
    totalImported: normalized.length,
    createdCount,
    updatedCount,
    highRiskCount,
    statesCovered: syncedStates.size,
    sourceLabel,
    warnings,
    aiCalibration,
    importedAt: new Date().toISOString()
  };
}

async function getSyncStatus() {
  const [aiModelStatus, fx] = await Promise.all([
    getModelStatus(),
    getUsdToInrRate()
  ]);

  if (mongoose.connection.readyState !== 1) {
    return {
      dbConnected: false,
      totalProjects: 0,
      liveSyncedProjects: 0,
      worldBankCount: 0,
      ogdCount: 0,
      csvImportedCount: 0,
      verifiedExecutionCount: 0,
      metadataOnlyCount: 0,
      ogdConfigured: Boolean(process.env.DATA_GOV_API_KEY && process.env.DATA_GOV_RESOURCE_ID),
      fxRateInr: fx.rate,
      fxLive: fx.live,
      aiModelStatus,
      lastSyncedAt: null
    };
  }

  const [totalProjects, worldBankCount, ogdCount, csvImportedCount, metadataOnlyCount, latestSynced] = await Promise.all([
    Project.countDocuments(),
    Project.countDocuments({ tags: 'worldbank-india' }),
    Project.countDocuments({ tags: 'ogd-india' }),
    Project.countDocuments({ tags: 'csv-imported' }),
    Project.countDocuments({ metricsSource: 'metadata-only' }),
    Project.findOne({ tags: { $in: ['live-synced', 'csv-imported'] } }).sort('-updatedAt').select('updatedAt name')
  ]);

  return {
    dbConnected: true,
    totalProjects,
    liveSyncedProjects: worldBankCount + ogdCount + csvImportedCount,
    worldBankCount,
    ogdCount,
    csvImportedCount,
    verifiedExecutionCount: Math.max(0, totalProjects - metadataOnlyCount),
    metadataOnlyCount,
    ogdConfigured: Boolean(process.env.DATA_GOV_API_KEY && process.env.DATA_GOV_RESOURCE_ID),
    fxRateInr: fx.rate,
    fxLive: fx.live,
    aiModelStatus,
    lastSyncedAt: latestSynced?.updatedAt || null
  };
}

module.exports = {
  syncLiveGovData,
  getSyncStatus,
  fetchWorldBankIndiaProjects,
  fetchOgdIndiaRecords,
  parseCsvRows,
  parseFlexibleRupeeAmount,
  normalizeDatasetRows,
  ingestGovDataset,
  buildAiTrainingCorpus,
  recalibrateAiEngine
};
