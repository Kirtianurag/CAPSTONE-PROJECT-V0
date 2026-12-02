const router = require('express').Router();
const { getDashboardStats, getOfficerDashboard, getInvestigatorDashboard, getAuditorDashboard, getVendorDashboard, getOverviewAnalytics } = require('../controllers/analyticsController');
const { auth } = require('../middleware/auth');
const rbac = require('../middleware/rbac');

router.get('/dashboard', auth, rbac('admin'), getDashboardStats);
router.get('/overview', auth, rbac('admin', 'auditor', 'officer', 'investigator'), getOverviewAnalytics);
router.get('/officer', auth, rbac('officer'), getOfficerDashboard);
router.get('/investigator', auth, rbac('investigator'), getInvestigatorDashboard);
router.get('/auditor', auth, rbac('auditor'), getAuditorDashboard);
router.get('/vendor', auth, rbac('vendor'), getVendorDashboard);

module.exports = router;
