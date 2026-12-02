const router = require('express').Router();
const { getRiskWeights, updateRiskWeights } = require('../controllers/settingsController');
const { auth } = require('../middleware/auth');
const rbac = require('../middleware/rbac');

router.get('/risk-weights', auth, getRiskWeights);
router.put('/risk-weights', auth, rbac('admin', 'auditor'), updateRiskWeights);

module.exports = router;
