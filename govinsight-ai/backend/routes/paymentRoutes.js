const router = require('express').Router();
const { getPayments, createPayment, updatePayment } = require('../controllers/paymentController');
const { auth } = require('../middleware/auth');
const rbac = require('../middleware/rbac');

router.get('/', auth, getPayments);
router.post('/', auth, rbac('officer', 'vendor'), createPayment);
router.put('/:id', auth, rbac('officer'), updatePayment);

module.exports = router;
