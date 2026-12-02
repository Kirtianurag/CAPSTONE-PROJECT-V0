import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseBudgetRs,
  toStateSlug,
  resolveMapProjectById,
  mapMarkerToProjectDetail,
  evaluateLocalProjectRisk
} from '../src/utils/mapProjectResolver.js';

test('parseBudgetRs converts Cr, Lakh, and numeric Crores accurately', () => {
  assert.equal(parseBudgetRs('₹18 Cr'), 180000000);
  assert.equal(parseBudgetRs('₹11.5 Cr'), 115000000);
  assert.equal(parseBudgetRs('₹50 Lakh'), 5000000);
  assert.equal(parseBudgetRs(200), 2000000000);
});

test('toStateSlug differentiates states sharing two-letter prefixes', () => {
  assert.notEqual(toStateSlug('Maharashtra'), toStateSlug('Madhya Pradesh'));
  assert.notEqual(toStateSlug('Maharashtra'), toStateSlug('Manipur'));
});

test('resolveMapProjectById and mapMarkerToProjectDetail resolve Rajasthan solar plant cleanly', () => {
  for (const id of ['rajasthan-L1', 'RA-L1', 'RA1902']) {
    const marker = resolveMapProjectById(id);
    assert.ok(marker, `Expected marker for ${id}`);
    const detail = mapMarkerToProjectDetail(marker);
    assert.equal(detail.name, 'Udaipur Solar Power Plant & Microgrid');
    assert.equal(detail.state, 'Rajasthan');
    assert.equal(detail.projectId, 'RA1902');
    assert.equal(detail.approvedBudget, 180000000);
    assert.equal(detail.amountSpent, 115000000);
    assert.equal(detail.physicalProgress, 74);
    assert.equal(detail.riskLevel, 'LOW');
    assert.equal(detail.riskScore, 31);
  }
});

test('evaluateLocalProjectRisk distinguishes LOW and HIGH risk profiles', () => {
  const highEval = evaluateLocalProjectRisk({
    approvedBudget: 100000000,
    amountSpent: 85000000,
    physicalProgress: 20,
    status: 'Delayed',
    delayDays: 90
  });
  assert.equal(highEval.riskLevel, 'HIGH');
  assert.equal(highEval.anomalyDetected, true);
  assert.ok(highEval.factorBreakdown.length >= 2);

  const lowEval = evaluateLocalProjectRisk({
    approvedBudget: 180000000,
    amountSpent: 115000000,
    physicalProgress: 74,
    status: 'In Progress',
    delayDays: 0,
    riskScore: 31
  });
  assert.equal(lowEval.riskLevel, 'LOW');
  assert.equal(lowEval.anomalyDetected, false);
});
