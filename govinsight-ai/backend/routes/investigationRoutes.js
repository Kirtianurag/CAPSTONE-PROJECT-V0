const router = require('express').Router();
const { getInvestigations, getInvestigatorsList, getInvestigation, createInvestigation, updateInvestigation, addRemark, addEvidence, uploadEvidenceMiddleware } = require('../controllers/investigationController');
const { auth } = require('../middleware/auth');
const rbac = require('../middleware/rbac');

router.get('/', auth, rbac('admin', 'officer', 'investigator'), getInvestigations);
router.get('/investigators', auth, rbac('admin', 'officer'), getInvestigatorsList);
router.get('/:id', auth, rbac('admin', 'officer', 'investigator'), getInvestigation);
router.post('/', auth, rbac('admin', 'officer'), createInvestigation);
router.put('/:id', auth, rbac('admin', 'investigator'), updateInvestigation);
router.post('/:id/remarks', auth, rbac('admin', 'officer', 'investigator'), addRemark);
router.post('/:id/evidence', auth, rbac('investigator'), uploadEvidenceMiddleware, addEvidence);

module.exports = router;
