const router = require('express').Router();
const { getAuditLogs } = require('../controllers/auditLogController');
const { auth } = require('../middleware/auth');
const rbac = require('../middleware/rbac');

router.get('/', auth, rbac('admin', 'auditor'), getAuditLogs);

module.exports = router;
