const router = require('express').Router();
const { getMilestones, createMilestone, updateMilestone } = require('../controllers/milestoneController');
const { auth } = require('../middleware/auth');
const rbac = require('../middleware/rbac');

router.get('/', auth, getMilestones);
router.post('/', auth, rbac('officer', 'auditor'), createMilestone);
router.put('/:id', auth, rbac('officer', 'auditor'), updateMilestone);

module.exports = router;
