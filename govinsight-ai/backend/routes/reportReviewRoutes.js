const router = require('express').Router();
const {
  getReviewOfficers,
  getReportReviews,
  createReportReview,
  respondToReportReview,
  closeReportReview
} = require('../controllers/reportReviewController');
const { auth } = require('../middleware/auth');
const rbac = require('../middleware/rbac');

router.get('/officers', auth, rbac('admin'), getReviewOfficers);
router.get('/', auth, rbac('admin', 'officer', 'auditor', 'investigator'), getReportReviews);
router.post('/', auth, rbac('admin'), createReportReview);
router.put('/:id/respond', auth, rbac('officer'), respondToReportReview);
router.put('/:id/close', auth, rbac('admin'), closeReportReview);

module.exports = router;
