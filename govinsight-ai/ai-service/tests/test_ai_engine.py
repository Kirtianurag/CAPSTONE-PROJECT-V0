import os
import sys
import unittest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from main import (  # noqa: E402
    DuplicateCheckRequest,
    analyze_risk,
    detect_duplicates,
    health,
    predict_delay,
)


class TestGovInsightAIService(unittest.TestCase):
    def test_health_endpoint(self):
        body = health()
        self.assertEqual(body['status'], 'ok')
        self.assertTrue(body['models_loaded'])

    def test_predict_risk_flags_high_variance_and_respects_weights(self):
        payload = {
            'projectId': 'TEST-001',
            'name': 'Highway Expansion Test',
            'approvedBudget': 1250000000,
            'amountSpent': 950000000,
            'physicalProgress': 31,
            'expectedProgress': 72,
            'startDate': '2023-01-15',
            'expectedCompletion': '2024-06-30',
            'projectType': 'Road Construction',
            'vendorProjectCount': 5,
        }
        data_default = analyze_risk(payload)
        self.assertEqual(data_default['riskLevel'], 'HIGH')
        self.assertGreaterEqual(data_default['riskScore'], 70)
        self.assertTrue(data_default['anomalyDetected'])

        weighted_payload = {
            **payload,
            'weights': {
                'financialMismatch': 40,
                'progressAnomaly': 10,
                'delayDays': 10,
                'costOutlier': 15,
                'duplicateSimilarity': 10,
                'vendorPattern': 10,
                'documentInconsistency': 5,
            },
        }
        data_weighted = analyze_risk(weighted_payload)
        factors_default = {f['factor']: f['points'] for f in data_default['factorBreakdown']}
        factors_weighted = {f['factor']: f['points'] for f in data_weighted['factorBreakdown']}
        self.assertGreater(
            factors_weighted.get('Financial-Progress Mismatch', 0),
            factors_default.get('Financial-Progress Mismatch', 0),
        )

    def test_predict_delay(self):
        body = predict_delay({
            'approvedBudget': 100000000,
            'amountSpent': 70000000,
            'physicalProgress': 30,
            'expectedCompletion': '2024-01-01',
        })
        self.assertGreater(body['predictedDelayDays'], 60)
        self.assertEqual(body['delayRisk'], 'HIGH')

    def test_detect_duplicates(self):
        req = DuplicateCheckRequest(
            projectName='NH-44 Highway Corridor Extension Phase II',
            projectDescription='Four-lane highway widening near Nagpur bypass',
            latitude=21.1458,
            longitude=79.0882,
            existingProjects=[
                {
                    'projectId': 'GOV-2024-001',
                    'name': 'NH-44 Highway Corridor Extension Phase II',
                    'description': 'Four-lane highway widening near Nagpur bypass',
                    'latitude': 21.1460,
                    'longitude': 79.0885,
                }
            ],
        )
        body = detect_duplicates(req)
        self.assertTrue(body['hasPotentialDuplicate'])
        self.assertGreaterEqual(len(body['matches']), 1)


if __name__ == '__main__':
    unittest.main()
