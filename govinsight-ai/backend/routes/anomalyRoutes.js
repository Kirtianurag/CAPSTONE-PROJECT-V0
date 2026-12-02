const router = require('express').Router();
const { getAnomalies, getAnomaly, updateAnomalyStatus, getAnomalyStats } = require('../controllers/anomalyController');
const { auth } = require('../middleware/auth');
const rbac = require('../middleware/rbac');

router.get('/', auth, getAnomalies);
router.get('/stats', auth, rbac('admin', 'auditor'), getAnomalyStats);
router.get('/:id', auth, getAnomaly);
router.put('/:id', auth, rbac('officer', 'investigator', 'auditor'), updateAnomalyStatus);

module.exports = router;
