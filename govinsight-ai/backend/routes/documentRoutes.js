const router = require('express').Router();
const { uploadDocument, getDocuments, getDocument, reviewDocument, escalateDocument, upload } = require('../controllers/documentController');
const { auth } = require('../middleware/auth');
const rbac = require('../middleware/rbac');

router.get('/', auth, getDocuments);
router.get('/:id', auth, getDocument);
router.post('/upload', auth, rbac('admin', 'officer', 'investigator', 'vendor'), upload, uploadDocument);
router.put('/:id/review', auth, rbac('officer', 'investigator', 'auditor'), reviewDocument);
router.post('/:id/escalate', auth, rbac('officer', 'admin', 'auditor'), escalateDocument);

module.exports = router;
