const test = require('node:test');
const assert = require('node:assert/strict');
const { Duplex } = require('node:stream');
const http = require('node:http');
const jwt = require('jsonwebtoken');

const app = require('../server');
const { auth } = require('../middleware/auth');
const { getRiskWeights, updateRiskWeights, DEFAULT_RISK_WEIGHTS } = require('../controllers/settingsController');
const { checkDuplicateProjects, forecastProjectDelay, buildOfficerProjectFilter, resolveVendorRecord, validateVendorAssignment } = require('../controllers/projectController');
const { getOfficerDashboard, getVendorDashboard } = require('../controllers/analyticsController');
const { register, login, changePassword, forgotPassword, resetPassword, ensureVendorProfileForUser } = require('../controllers/authController');
const { reviewDocument } = require('../controllers/documentController');
const { addEvidence } = require('../controllers/investigationController');
const { generateFallbackAnalysis } = require('../services/aiService');
const { notifyRoleStakeholders } = require('../services/notificationService');
const { syncProjectContractMetrics } = require('../services/contractSyncService');

const JWT_SECRET = process.env.JWT_SECRET || 'govinsight_jwt_secret_key_change_in_production';
const ADMIN_TOKEN = jwt.sign({ id: '66d000000000000000000001' }, JWT_SECRET, { expiresIn: '1h' });
const OFFICER_TOKEN = jwt.sign({ id: '66d000000000000000000002' }, JWT_SECRET, { expiresIn: '1h' });
const INVESTIGATOR_TOKEN = jwt.sign({ id: '66d000000000000000000003' }, JWT_SECRET, { expiresIn: '1h' });
const AUDITOR_TOKEN = jwt.sign({ id: '66d000000000000000000004' }, JWT_SECRET, { expiresIn: '1h' });
const VENDOR_TOKEN = jwt.sign({ id: '66d000000000000000000006' }, JWT_SECRET, { expiresIn: '1h' });

function dispatchToExpress(method, path, { headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const socket = Object.assign(
      new Duplex({ read() {}, write(_, __, cb) { cb(); } }),
      { remoteAddress: '127.0.0.1' }
    );
    const rawBody = body !== null ? JSON.stringify(body) : '';
    const req = new http.IncomingMessage(socket);
    req.url = path;
    req.originalUrl = path;
    req.method = method.toUpperCase();
    req.headers = {
      'content-type': 'application/json',
      'content-length': String(Buffer.byteLength(rawBody)),
      ...headers
    };
    if (rawBody) req.push(rawBody);
    req.push(null);

    const res = new http.ServerResponse(req);
    const chunks = [];
    res.assignSocket(socket);
    res.write = (chunk) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      return true;
    };
    res.end = (chunk) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      const full = Buffer.concat(chunks).toString('utf8');
      // ServerResponse writes HTTP status/header block before body when assigning a mock socket
      const idx = full.indexOf('\r\n\r\n');
      const rawPayload = idx !== -1 ? full.slice(idx + 4) : full;
      let parsed = rawPayload;
      try { parsed = JSON.parse(rawPayload); } catch {}
      resolve({ status: res.statusCode, body: parsed });
    };

    try {
      app.handle(req, res, (err) => {
        if (err) return reject(err);
        resolve({ status: res.statusCode, body: null });
      });
    } catch (err) {
      reject(err);
    }
  });
}

function makeMockRes() {
  return {
    statusCode: 200,
    payload: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.payload = body; return this; }
  };
}

test('GET /api/health returns ok status via Express router', async () => {
  const res = await dispatchToExpress('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
});

test('Protected route rejects missing Authorization token with 401', async () => {
  const res = await dispatchToExpress('GET', '/api/projects');
  assert.equal(res.status, 401);
  assert.equal(res.body.success, false);
});

test('auth middleware verifies JWT signed with default secret', async () => {
  const req = { header: (h) => (h.toLowerCase() === 'authorization' ? `Bearer ${ADMIN_TOKEN}` : undefined) };
  const res = makeMockRes();
  let nextCalled = false;
  await auth(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  assert.equal(req.user.role, 'admin');
  assert.equal(req.user.email, 'admin@govinsight.in');
});

test('Settings risk weights controller enforces sum == 100 and persists updates', async () => {
  const reqGet = { user: { _id: '66d000000000000000000001' } };
  const resGet = makeMockRes();
  await getRiskWeights(reqGet, resGet);
  assert.equal(resGet.statusCode, 200);
  const sum = Object.values(resGet.payload.data).reduce((a, b) => a + Number(b), 0);
  assert.equal(sum, 100);

  const resBad = makeMockRes();
  await updateRiskWeights(
    { user: { _id: '66d000000000000000000001', role: 'admin' }, body: { ...DEFAULT_RISK_WEIGHTS, financialMismatch: 40 } },
    resBad
  );
  assert.equal(resBad.statusCode, 400);

  const updated = { ...DEFAULT_RISK_WEIGHTS, financialMismatch: 30, progressAnomaly: 15 };
  const resOk = makeMockRes();
  await updateRiskWeights(
    { user: { _id: '66d000000000000000000001', role: 'admin' }, body: updated },
    resOk
  );
  assert.equal(resOk.statusCode, 200);
  assert.equal(resOk.payload.data.financialMismatch, 30);

  // Restore defaults
  await updateRiskWeights(
    { user: { _id: '66d000000000000000000001', role: 'admin' }, body: DEFAULT_RISK_WEIGHTS },
    makeMockRes()
  );
});

test('checkDuplicateProjects validates required projectName and executes cleanly', async () => {
  const resBad = makeMockRes();
  await checkDuplicateProjects({ body: { projectName: '' } }, resBad);
  assert.equal(resBad.statusCode, 400);

  const resOk = makeMockRes();
  await checkDuplicateProjects({ body: { projectName: 'Solar Grid Expansion', state: 'Rajasthan' } }, resOk);
  assert.equal(resOk.statusCode, 200);
  assert.equal(resOk.payload.success, true);
  assert.equal(Array.isArray(resOk.payload.data.matches), true);
});

test('aiService fallback analysis flags high-risk spend gap and respects custom weights', () => {
  const baseline = generateFallbackAnalysis({
    approvedBudget: 100000000,
    amountSpent: 82000000,
    physicalProgress: 25,
    expectedProgress: 70,
    startDate: '2023-01-01',
    expectedCompletion: '2024-01-01',
    status: 'Delayed'
  });
  assert.equal(baseline.riskLevel, 'HIGH');
  assert.ok(baseline.riskScore >= 70 && baseline.riskScore <= 100);

  const weighted = generateFallbackAnalysis({
    approvedBudget: 100000000,
    amountSpent: 82000000,
    physicalProgress: 25,
    expectedProgress: 70,
    startDate: '2023-01-01',
    expectedCompletion: '2024-01-01',
    status: 'Delayed',
    weights: { financialMismatch: 35, delayDays: 10, costOutlier: 15, progressAnomaly: 20 }
  });
  const baseMismatch = baseline.factorBreakdown.find(f => f.factor.includes('Mismatch'))?.points || 0;
  const weightedMismatch = weighted.factorBreakdown.find(f => f.factor.includes('Mismatch'))?.points || 0;
  assert.ok(weightedMismatch > baseMismatch);
});

test('forecastProjectDelay returns fallback delay prediction cleanly', async () => {
  const res = makeMockRes();
  await forecastProjectDelay({
    params: { id: 'nonexistent-code' },
    body: {
      approvedBudget: 100000000,
      amountSpent: 75000000,
      physicalProgress: 30,
      expectedProgress: 70,
      expectedCompletion: '2024-01-01'
    }
  }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.payload.success, true);
  assert.ok(res.payload.data.predictedDelayDays > 60);
  assert.equal(res.payload.data.delayRisk, 'HIGH');
});

test('changePassword rejects short passwords cleanly', async () => {
  const res = makeMockRes();
  await changePassword({ user: { _id: '66d000000000000000000001' }, body: { newPassword: '123' } }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(res.payload.success, false);
});

test('forgotPassword and resetPassword complete end-to-end recovery flow', async () => {
  const email = `recovery.${Date.now()}@govinsight.in`;
  const resReg = makeMockRes();
  await register({ body: { name: 'Recovery Tester', email, password: 'oldpassword1', role: 'public' } }, resReg);
  assert.equal(resReg.statusCode, 201);

  const resForgot = makeMockRes();
  await forgotPassword({ body: { email } }, resForgot);
  assert.equal(resForgot.statusCode, 200);
  const resetToken = resForgot.payload?.data?.resetToken;
  assert.ok(resetToken && resetToken.length >= 16);

  const resBadReset = makeMockRes();
  await resetPassword({ body: { email, token: 'wrong-token', newPassword: 'newpassword2' } }, resBadReset);
  assert.equal(resBadReset.statusCode, 400);

  const resReset = makeMockRes();
  await resetPassword({ body: { email, token: resetToken, newPassword: 'newpassword2' } }, resReset);
  assert.equal(resReset.statusCode, 200);

  const resLogin = makeMockRes();
  await login({ body: { email, password: 'newpassword2' } }, resLogin);
  assert.equal(resLogin.statusCode, 200);
  assert.equal(resLogin.payload.success, true);
});

test('reviewDocument validates decision and handles disconnected DB cleanly', async () => {
  const resBad = makeMockRes();
  await reviewDocument({ params: { id: '507f1f77bcf86cd799439011' }, body: { decision: 'UNKNOWN' } }, resBad);
  assert.equal(resBad.statusCode, 400);

  const resOffline = makeMockRes();
  await reviewDocument({ params: { id: '507f1f77bcf86cd799439011' }, body: { decision: 'Approved', notes: 'OK' } }, resOffline);
  assert.equal(resOffline.statusCode, 503);
});

test('buildOfficerProjectFilter scopes officer to assigned, created, and unassigned pool', () => {
  assert.deepEqual(buildOfficerProjectFilter({ role: 'admin', _id: '66d000000000000000000001' }), {});
  const filter = buildOfficerProjectFilter({ role: 'officer', _id: '66d000000000000000000002' });
  assert.equal(Array.isArray(filter.$or), true);
  assert.equal(filter.$or.some(c => c.assignedOfficer === '66d000000000000000000002'), true);
  assert.equal(filter.$or.some(c => c.createdBy === '66d000000000000000000002'), true);
  assert.equal(filter.$or.some(c => c.assignedOfficer === null), true);
});

test('getOfficerDashboard returns 503 cleanly when MongoDB is disconnected', async () => {
  const res = makeMockRes();
  await getOfficerDashboard({ user: { _id: '66d000000000000000000002', role: 'officer' } }, res);
  assert.equal(res.statusCode, 503);
  assert.equal(res.payload.success, false);
});

test('vendor role authenticates cleanly and enforces strict separation of duties RBAC', async () => {
  const req = { header: (h) => (h.toLowerCase() === 'authorization' ? `Bearer ${VENDOR_TOKEN}` : undefined) };
  const authRes = makeMockRes();
  let nextCalled = false;
  await auth(req, authRes, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  assert.equal(req.user.role, 'vendor');
  assert.equal(req.user.email, 'vendor@govinsight.in');

  // Vendor cannot access CBI investigations or admin settings or approve documents
  const invRes = await dispatchToExpress('GET', '/api/investigations', {
    headers: { authorization: `Bearer ${VENDOR_TOKEN}` }
  });
  assert.equal(invRes.status, 403);

  const reviewRes = await dispatchToExpress('PUT', '/api/documents/507f1f77bcf86cd799439011/review', {
    headers: { authorization: `Bearer ${VENDOR_TOKEN}` },
    body: { decision: 'Approved' }
  });
  assert.equal(reviewRes.status, 403);

  const nonVendorDashRes = await dispatchToExpress('GET', '/api/analytics/vendor', {
    headers: { authorization: `Bearer ${ADMIN_TOKEN}` }
  });
  assert.equal(nonVendorDashRes.status, 403);

  const offlineVendorDash = makeMockRes();
  await getVendorDashboard({ user: req.user }, offlineVendorDash);
  assert.equal(offlineVendorDash.statusCode, 503);
  assert.equal(await resolveVendorRecord(req.user), null);
});

test('real-world separation of duties blocks admin and cross-role privilege overreach', async () => {
  const sampleId = '507f1f77bcf86cd799439011';

  // Admin cannot attach forensic evidence or record investigation decisions/closures
  const adminEvidence = await dispatchToExpress('POST', `/api/investigations/${sampleId}/evidence`, {
    headers: { authorization: `Bearer ${ADMIN_TOKEN}` },
    body: { description: 'Unauthorized admin forensic upload', type: 'Document' }
  });
  assert.equal(adminEvidence.status, 403);

  const adminDecision = await dispatchToExpress('PUT', `/api/investigations/${sampleId}`, {
    headers: { authorization: `Bearer ${ADMIN_TOKEN}` },
    body: { decision: 'Irregularity Confirmed', status: 'Resolved' }
  });
  assert.equal(adminDecision.status, 403);

  // Admin cannot approve payments, review documents, dismiss anomalies, or create milestones
  const adminPayVerify = await dispatchToExpress('PUT', `/api/payments/${sampleId}`, {
    headers: { authorization: `Bearer ${ADMIN_TOKEN}` },
    body: { status: 'Processed' }
  });
  assert.equal(adminPayVerify.status, 403);

  const adminDocReview = await dispatchToExpress('PUT', `/api/documents/${sampleId}/review`, {
    headers: { authorization: `Bearer ${ADMIN_TOKEN}` },
    body: { decision: 'Approved' }
  });
  assert.equal(adminDocReview.status, 403);

  const adminAnomaly = await dispatchToExpress('PUT', `/api/anomalies/${sampleId}`, {
    headers: { authorization: `Bearer ${ADMIN_TOKEN}` },
    body: { status: 'Dismissed' }
  });
  assert.equal(adminAnomaly.status, 403);

  const adminMilestone = await dispatchToExpress('POST', '/api/milestones', {
    headers: { authorization: `Bearer ${ADMIN_TOKEN}` },
    body: { title: 'Unauthorized milestone' }
  });
  assert.equal(adminMilestone.status, 403);

  // Non-investigators cannot attach evidence; non-officers cannot certify payments; officers cannot alter investigation verdicts
  const auditorEvidence = await dispatchToExpress('POST', `/api/investigations/${sampleId}/evidence`, {
    headers: { authorization: `Bearer ${AUDITOR_TOKEN}` },
    body: { description: 'Auditor cannot attach CBI evidence' }
  });
  assert.equal(auditorEvidence.status, 403);

  const investigatorPay = await dispatchToExpress('PUT', `/api/payments/${sampleId}`, {
    headers: { authorization: `Bearer ${INVESTIGATOR_TOKEN}` },
    body: { status: 'Processed' }
  });
  assert.equal(investigatorPay.status, 403);

  const officerCaseUpdate = await dispatchToExpress('PUT', `/api/investigations/${sampleId}`, {
    headers: { authorization: `Bearer ${OFFICER_TOKEN}` },
    body: { status: 'Resolved' }
  });
  assert.equal(officerCaseUpdate.status, 403);
});

test('notifyRoleStakeholders safely no-ops when MongoDB is disconnected', async () => {
  const sent = await notifyRoleStakeholders({
    actor: { _id: '66d000000000000000000002', name: 'Suresh Patel', role: 'officer' },
    roles: ['admin', 'auditor', 'investigator'],
    type: 'payment',
    title: 'Tranche Approved',
    message: 'Officer verified Rs 2.5 Cr invoice.'
  });
  assert.equal(sent, 0);
});

test('addEvidence enforces real PDF financial reports and JPG work image attachments', async () => {
  const sampleId = '507f1f77bcf86cd799439011';

  // Reject missing attachment via Express route for authorized investigator
  const noFileRes = await dispatchToExpress('POST', `/api/investigations/${sampleId}/evidence`, {
    headers: { authorization: `Bearer ${INVESTIGATOR_TOKEN}` },
    body: { title: 'Audit Ledger', type: 'Financial Record' }
  });
  assert.equal(noFileRes.status, 400);

  // Reject non-PDF uploaded as Financial Record
  const wrongFinancialRes = makeMockRes();
  await addEvidence({
    params: { id: sampleId },
    user: { _id: '66d000000000000000000003', role: 'investigator' },
    body: { title: 'Ledger Scan', type: 'Financial Record' },
    file: { originalname: 'site_photo.jpg', mimetype: 'image/jpeg', size: 2048 }
  }, wrongFinancialRes);
  assert.equal(wrongFinancialRes.statusCode, 400);

  // Reject PDF uploaded as Photo
  const wrongPhotoRes = makeMockRes();
  await addEvidence({
    params: { id: sampleId },
    user: { _id: '66d000000000000000000003', role: 'investigator' },
    body: { title: 'Site Inspection Photo', type: 'Photo' },
    file: { originalname: 'audit.pdf', mimetype: 'application/pdf', size: 4096 }
  }, wrongPhotoRes);
  assert.equal(wrongPhotoRes.statusCode, 400);

  // Valid PDF financial report passes validation and reaches DB offline 503 cleanly
  const validPdfRes = makeMockRes();
  await addEvidence({
    params: { id: sampleId },
    user: { _id: '66d000000000000000000003', role: 'investigator' },
    body: { title: 'Q3 Utilization Certificate', type: 'Financial Record' },
    file: { originalname: 'uc_report.pdf', filename: 'uc_report.pdf', mimetype: 'application/pdf', size: 10240 }
  }, validPdfRes);
  assert.equal(validPdfRes.statusCode, 503);

  // Valid JPG photo with geoTag passes validation cleanly
  const validJpgRes = makeMockRes();
  await addEvidence({
    params: { id: sampleId },
    user: { _id: '66d000000000000000000003', role: 'investigator' },
    body: {
      title: 'Pier Site Geo-Photo',
      type: 'Photo',
      geoTag: JSON.stringify({ latitude: 21.1458, longitude: 79.0882, source: 'EXIF' })
    },
    file: { originalname: 'site_pier.jpg', filename: 'site_pier.jpg', mimetype: 'image/jpeg', size: 51200 }
  }, validJpgRes);
  assert.equal(validJpgRes.statusCode, 503);
});

test('validateVendorAssignment and project creation/update routes enforce RBAC and valid vendor assignment', async () => {
  const emptyCheck = await validateVendorAssignment('');
  assert.equal(emptyCheck.valid, true);
  assert.equal(emptyCheck.vendorId, undefined);

  const nullCheck = await validateVendorAssignment(null);
  assert.equal(nullCheck.valid, true);
  assert.equal(nullCheck.vendorId, null);

  const badIdCheck = await validateVendorAssignment('not-a-valid-object-id');
  assert.equal(badIdCheck.valid, false);
  assert.equal(badIdCheck.status, 400);

  const offlineCheck = await validateVendorAssignment('507f1f77bcf86cd799439011');
  assert.equal(offlineCheck.valid, false);
  assert.equal(offlineCheck.status, 503);

  // Officer and Admin can submit project vendor assignment (returns 400 on malformed vendor ID)
  const officerBadVendor = await dispatchToExpress('POST', '/api/projects', {
    headers: { authorization: `Bearer ${OFFICER_TOKEN}` },
    body: { name: 'Road Pkg', vendor: 'bad-vendor-id' }
  });
  assert.equal(officerBadVendor.status, 400);

  const adminBadVendorUpdate = await dispatchToExpress('PUT', '/api/projects/507f1f77bcf86cd799439011', {
    headers: { authorization: `Bearer ${ADMIN_TOKEN}` },
    body: { vendor: 'bad-vendor-id' }
  });
  assert.equal(adminBadVendorUpdate.status, 400);

  // Investigator / Vendor cannot create or assign project contractors (403)
  const vendorCreateRes = await dispatchToExpress('POST', '/api/projects', {
    headers: { authorization: `Bearer ${VENDOR_TOKEN}` },
    body: { name: 'Unauthorized Self-Award', vendor: '507f1f77bcf86cd799439011' }
  });
  assert.equal(vendorCreateRes.status, 403);
});

test('vendor directory and vendor-company signup / admin user-vendor linking enforce real-world rules', async () => {
  const dirRes = await dispatchToExpress('GET', '/api/vendors/directory');
  assert.equal(dirRes.status, 200);
  assert.equal(dirRes.body.success, true);
  assert.equal(Array.isArray(dirRes.body.data), true);

  // Joining existing firm without selecting company rejects cleanly with 400
  await assert.rejects(
    () => ensureVendorProfileForUser({ name: 'Kirti', email: 'kirti@firm.in', role: 'vendor', vendorMode: 'existing' }),
    (err) => err.statusCode === 400
  );

  // Registering new firm rejects blank / generic placeholder company names
  await assert.rejects(
    () => ensureVendorProfileForUser({
      name: 'Kirti',
      email: 'kirti@firm.in',
      vendorMode: 'new',
      department: 'Infrastructure Contractor Organization'
    }),
    (err) => err.statusCode === 400
  );

  // Express /api/auth/register enforces company selection for vendor mode
  const badVendorSignup = await dispatchToExpress('POST', '/api/auth/register', {
    body: {
      name: 'Kirti Buildcon',
      email: `vendor_${Date.now()}@firm.in`,
      password: 'password123',
      role: 'vendor',
      vendorMode: 'existing'
    }
  });
  assert.equal(badVendorSignup.status, 400);

  // Valid new vendor company onboarding resolves firm name cleanly (ignores generic fallback label)
  const goodCompany = await ensureVendorProfileForUser({
    name: 'Kirti',
    email: 'kirti@kirtibuildcon.in',
    vendorMode: 'new',
    companyName: 'Kirti Buildcon Pvt Ltd'
  });
  assert.equal(goodCompany.companyName, 'Kirti Buildcon Pvt Ltd');

  // Admin updating a user's linked vendor with malformed ID rejects with 400
  const badUserVendorUpdate = await dispatchToExpress('PUT', '/api/auth/users/507f1f77bcf86cd799439011', {
    headers: { authorization: `Bearer ${ADMIN_TOKEN}` },
    body: { vendor: 'not-a-valid-id' }
  });
  assert.equal(badUserVendorUpdate.status, 400);
});

test('investigators directory allows admin and officer for case assignment and blocks unauthorized roles', async () => {
  const officerRes = await dispatchToExpress('GET', '/api/investigations/investigators', {
    headers: { authorization: `Bearer ${OFFICER_TOKEN}` }
  });
  assert.equal(officerRes.status, 200);
  assert.equal(officerRes.body.success, true);
  assert.equal(Array.isArray(officerRes.body.data), true);

  const adminRes = await dispatchToExpress('GET', '/api/investigations/investigators', {
    headers: { authorization: `Bearer ${ADMIN_TOKEN}` }
  });
  assert.equal(adminRes.status, 200);

  const vendorRes = await dispatchToExpress('GET', '/api/investigations/investigators', {
    headers: { authorization: `Bearer ${VENDOR_TOKEN}` }
  });
  assert.equal(vendorRes.status, 403);
});

test('syncProjectContractMetrics and billing approval routes sync project spend, progress, and vendor receipts', async () => {
  const sampleId = '507f1f77bcf86cd799439011';

  // Safely returns null when MongoDB is disconnected
  const offlineSync = await syncProjectContractMetrics(sampleId, { addedAmount: 25000000, reportedProgress: 50 });
  assert.equal(offlineSync, null);

  // RBAC: Officer can submit payment approval (503 offline), while Vendor and Admin get 403
  const officerPayApprove = await dispatchToExpress('PUT', `/api/payments/${sampleId}`, {
    headers: { authorization: `Bearer ${OFFICER_TOKEN}` },
    body: { status: 'Processed', certifiedProgress: 60 }
  });
  assert.equal(officerPayApprove.status, 503);

  const vendorPayApprove = await dispatchToExpress('PUT', `/api/payments/${sampleId}`, {
    headers: { authorization: `Bearer ${VENDOR_TOKEN}` },
    body: { status: 'Processed' }
  });
  assert.equal(vendorPayApprove.status, 403);

  // Officer approving a bill/UC document with approvedAmount & certifiedProgress reaches DB offline check cleanly
  const officerDocApprove = await dispatchToExpress('PUT', `/api/documents/${sampleId}/review`, {
    headers: { authorization: `Bearer ${OFFICER_TOKEN}` },
    body: { decision: 'Approved', approvedAmount: 25000000, certifiedProgress: 55 }
  });
  assert.equal(officerDocApprove.status, 503);
});

test('document rejection and transfer to investigator enforce RBAC and validation cleanly', async () => {
  const sampleId = '507f1f77bcf86cd799439011';

  const officerEscalate = await dispatchToExpress('POST', `/api/documents/${sampleId}/escalate`, {
    headers: { authorization: `Bearer ${OFFICER_TOKEN}` },
    body: { notes: 'Verify whether contractor utilization figures are genuine' }
  });
  assert.equal(officerEscalate.status, 503);

  const auditorEscalate = await dispatchToExpress('POST', `/api/documents/${sampleId}/escalate`, {
    headers: { authorization: `Bearer ${AUDITOR_TOKEN}` },
    body: { notes: 'Audit escalation for field check' }
  });
  assert.equal(auditorEscalate.status, 503);

  // Vendors cannot invoke escalation endpoint (403)
  const vendorEscalate = await dispatchToExpress('POST', `/api/documents/${sampleId}/escalate`, {
    headers: { authorization: `Bearer ${VENDOR_TOKEN}` },
    body: { notes: 'Unauthorized vendor attempt' }
  });
  assert.equal(vendorEscalate.status, 403);

  // Officer rejecting & requesting transfer reaches offline DB cleanly (503)
  const officerRejectTransfer = await dispatchToExpress('PUT', `/api/documents/${sampleId}/review`, {
    headers: { authorization: `Bearer ${OFFICER_TOKEN}` },
    body: { decision: 'Rejected', transferToInvestigator: true, notes: 'Suspected inflated voucher' }
  });
  assert.equal(officerRejectTransfer.status, 503);
});

test('report review routes enforce Admin-Officer verification workflow & RBAC', async () => {
  const sampleId = '64b6f0c8f8b4a10012345678';

  // Officers directory for flaw escalation
  const adminOfficers = await dispatchToExpress('GET', '/api/report-reviews/officers', {
    headers: { authorization: `Bearer ${ADMIN_TOKEN}` }
  });
  assert.equal(adminOfficers.status, 200);
  assert.equal(Array.isArray(adminOfficers.body.data), true);

  const officerForbiddenList = await dispatchToExpress('GET', '/api/report-reviews/officers', {
    headers: { authorization: `Bearer ${OFFICER_TOKEN}` }
  });
  assert.equal(officerForbiddenList.status, 403);

  const vendorForbiddenList = await dispatchToExpress('GET', '/api/report-reviews/officers', {
    headers: { authorization: `Bearer ${VENDOR_TOKEN}` }
  });
  assert.equal(vendorForbiddenList.status, 403);

  // Listing report verification requests
  const adminReviews = await dispatchToExpress('GET', '/api/report-reviews', {
    headers: { authorization: `Bearer ${ADMIN_TOKEN}` }
  });
  assert.equal(adminReviews.status, 200);
  assert.deepEqual(adminReviews.body.data, []);

  const officerReviews = await dispatchToExpress('GET', '/api/report-reviews', {
    headers: { authorization: `Bearer ${OFFICER_TOKEN}` }
  });
  assert.equal(officerReviews.status, 200);
  assert.deepEqual(officerReviews.body.data, []);

  const vendorReviews = await dispatchToExpress('GET', '/api/report-reviews', {
    headers: { authorization: `Bearer ${VENDOR_TOKEN}` }
  });
  assert.equal(vendorReviews.status, 403);

  // Creating a report flaw check request: Admin only + non-empty flawSummary
  const emptyFlawRes = await dispatchToExpress('POST', '/api/report-reviews', {
    headers: { authorization: `Bearer ${ADMIN_TOKEN}` },
    body: { reportType: 'Executive Summary Report', stateScope: 'All States', flawSummary: '   ' }
  });
  assert.equal(emptyFlawRes.status, 400);

  const validFlawRes = await dispatchToExpress('POST', '/api/report-reviews', {
    headers: { authorization: `Bearer ${ADMIN_TOKEN}` },
    body: {
      reportType: 'High-Risk Flagged Projects Dossier',
      stateScope: 'Maharashtra',
      flawSummary: 'Progress mismatch detected in State aggregate.'
    }
  });
  assert.equal(validFlawRes.status, 503);

  const officerCreateForbidden = await dispatchToExpress('POST', '/api/report-reviews', {
    headers: { authorization: `Bearer ${OFFICER_TOKEN}` },
    body: { reportType: 'Executive Summary Report', flawSummary: 'Should be blocked' }
  });
  assert.equal(officerCreateForbidden.status, 403);

  // Responding to a report review: Officer only + valid response & status
  const emptyRespondRes = await dispatchToExpress('PUT', `/api/report-reviews/${sampleId}/respond`, {
    headers: { authorization: `Bearer ${OFFICER_TOKEN}` },
    body: { officerFindingStatus: 'Verified & Accurate', officerResponse: '' }
  });
  assert.equal(emptyRespondRes.status, 400);

  const invalidStatusRes = await dispatchToExpress('PUT', `/api/report-reviews/${sampleId}/respond`, {
    headers: { authorization: `Bearer ${OFFICER_TOKEN}` },
    body: { officerFindingStatus: 'Unknown Status', officerResponse: 'Checked vouchers.' }
  });
  assert.equal(invalidStatusRes.status, 400);

  const validRespondRes = await dispatchToExpress('PUT', `/api/report-reviews/${sampleId}/respond`, {
    headers: { authorization: `Bearer ${OFFICER_TOKEN}` },
    body: {
      officerFindingStatus: 'Flaw Confirmed & Corrected',
      officerResponse: 'Cross-checked site UC vouchers and updated district figures.'
    }
  });
  assert.equal(validRespondRes.status, 503);

  const adminRespondForbidden = await dispatchToExpress('PUT', `/api/report-reviews/${sampleId}/respond`, {
    headers: { authorization: `Bearer ${ADMIN_TOKEN}` },
    body: { officerFindingStatus: 'Verified & Accurate', officerResponse: 'Admin cannot respond.' }
  });
  assert.equal(adminRespondForbidden.status, 403);

  const auditorRespondForbidden = await dispatchToExpress('PUT', `/api/report-reviews/${sampleId}/respond`, {
    headers: { authorization: `Bearer ${AUDITOR_TOKEN}` },
    body: { officerFindingStatus: 'Verified & Accurate', officerResponse: 'Auditor cannot respond.' }
  });
  assert.equal(auditorRespondForbidden.status, 403);

  // Closing a reviewed report ticket: Admin only
  const adminCloseRes = await dispatchToExpress('PUT', `/api/report-reviews/${sampleId}/close`, {
    headers: { authorization: `Bearer ${ADMIN_TOKEN}` }
  });
  assert.equal(adminCloseRes.status, 503);

  const officerCloseForbidden = await dispatchToExpress('PUT', `/api/report-reviews/${sampleId}/close`, {
    headers: { authorization: `Bearer ${OFFICER_TOKEN}` }
  });
  assert.equal(officerCloseForbidden.status, 403);
});

test('CSV government dataset parser, metadata-only fallback guard, and sync/retrain RBAC', async () => {
  const { parseCsvRows, parseFlexibleRupeeAmount, normalizeDatasetRows } = require('../services/govDataSyncService');
  const { generateFallbackAnalysis } = require('../services/aiService');

  assert.equal(parseFlexibleRupeeAmount('12.5 Cr'), 125000000);
  assert.equal(parseFlexibleRupeeAmount('45', 'Sanctioned Cost (Lakhs)'), 4500000);

  const csvSample = [
    'work_code,work_name,state_name,district_name,Cost (Cr),Expenditure (Cr),physical_progress,sector,implementing_agency',
    'MPLADS-01,"Rural Water Tank, Ward 4",Maharashtra,Nagpur,2.5,1.8,72,Water Supply,Zilla Parishad Nagpur',
    'MPLADS-02,Highway Culvert Repair,Rajasthan,Jodhpur,1.2,,,Road Construction,PWD Jodhpur'
  ].join('\n');

  const rawRows = parseCsvRows(csvSample);
  assert.equal(rawRows.length, 2);
  const normalized = normalizeDatasetRows(rawRows, 'Test OGD CSV');
  assert.equal(normalized.length, 2);
  assert.equal(normalized[0].approvedBudget, 25000000);
  assert.equal(normalized[0].amountSpent, 18000000);
  assert.equal(normalized[0].metricsSource, 'csv-import');
  assert.equal(normalized[0].verifiedDisbursement, true);
  assert.equal(normalized[1].metricsSource, 'metadata-only');
  assert.equal(normalized[1].verifiedDisbursement, false);

  // Metadata-only records must not fabricate fake financial-progress mismatch flags
  const metaAnalysis = generateFallbackAnalysis({
    approvedBudget: 100000000,
    amountSpent: 0,
    physicalProgress: 0,
    expectedProgress: 60,
    startDate: '2024-01-01',
    expectedCompletion: '2028-12-31',
    projectType: 'Infrastructure',
    metricsSource: 'metadata-only'
  });
  assert.equal(
    metaAnalysis.factorBreakdown.some(f => f.factor === 'Pending Utilization Feed'),
    true
  );
  assert.equal(
    metaAnalysis.factorBreakdown.some(f => f.factor.includes('Mismatch') || f.factor.includes('Slippage')),
    false
  );

  // Sync status & AI telemetry routes
  const statusRes = await dispatchToExpress('GET', '/api/sync/status', {
    headers: { authorization: `Bearer ${ADMIN_TOKEN}` }
  });
  assert.equal(statusRes.status, 200);
  assert.equal(typeof statusRes.body.data.fxRateInr, 'number');

  const aiStatusRes = await dispatchToExpress('GET', '/api/sync/ai-status', {
    headers: { authorization: `Bearer ${AUDITOR_TOKEN}` }
  });
  assert.equal(aiStatusRes.status, 200);

  // Empty import fails with 400; valid CSV reaches offline DB guard cleanly (503); officer/vendor blocked (403)
  const emptyImport = await dispatchToExpress('POST', '/api/sync/import', {
    headers: { authorization: `Bearer ${ADMIN_TOKEN}` },
    body: { format: 'csv', content: '' }
  });
  assert.equal(emptyImport.status, 400);

  const validImportOffline = await dispatchToExpress('POST', '/api/sync/import', {
    headers: { authorization: `Bearer ${AUDITOR_TOKEN}` },
    body: { format: 'csv', content: csvSample }
  });
  assert.equal(validImportOffline.status, 503);

  const officerImportForbidden = await dispatchToExpress('POST', '/api/sync/import', {
    headers: { authorization: `Bearer ${OFFICER_TOKEN}` },
    body: { format: 'csv', content: csvSample }
  });
  assert.equal(officerImportForbidden.status, 403);

  const adminRetrainOffline = await dispatchToExpress('POST', '/api/sync/retrain-ai', {
    headers: { authorization: `Bearer ${ADMIN_TOKEN}` }
  });
  assert.equal(adminRetrainOffline.status, 503);

  const vendorRetrainForbidden = await dispatchToExpress('POST', '/api/sync/retrain-ai', {
    headers: { authorization: `Bearer ${VENDOR_TOKEN}` }
  });
  assert.equal(vendorRetrainForbidden.status, 403);
});








