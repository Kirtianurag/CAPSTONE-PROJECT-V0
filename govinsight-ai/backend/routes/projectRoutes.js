const router = require('express').Router();
const { getProjects, getProject, createProject, updateProject, deleteProject, analyzeProjectRisk, forecastProjectDelay, getProjectStats, checkDuplicateProjects } = require('../controllers/projectController');
const { auth, optionalAuth } = require('../middleware/auth');
const rbac = require('../middleware/rbac');

router.get('/', auth, getProjects);
router.get('/public', optionalAuth, async (req, res) => {
  req.query.isPublic = 'true';
  req.query.limit = req.query.limit || 100;
  getProjects(req, res);
});
router.get('/stats', auth, rbac('admin', 'auditor'), getProjectStats);
router.post('/check-duplicates', auth, checkDuplicateProjects);
router.get('/:id', auth, getProject);
router.post('/', auth, rbac('admin', 'officer'), createProject);
router.put('/:id', auth, rbac('admin', 'officer'), updateProject);
router.delete('/:id', auth, rbac('admin'), deleteProject);
router.post('/:id/analyze', auth, rbac('admin', 'officer', 'auditor', 'investigator'), analyzeProjectRisk);
router.post('/:id/delay-forecast', auth, forecastProjectDelay);

module.exports = router;
