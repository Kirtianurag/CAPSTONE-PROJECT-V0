const router = require('express').Router();
const { register, login, forgotPassword, resetPassword, getProfile, updateProfile, changePassword, getAllUsers, createUserByAdmin, updateUser, deleteUser } = require('../controllers/authController');
const { auth } = require('../middleware/auth');
const rbac = require('../middleware/rbac');

router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/profile', auth, getProfile);
router.put('/profile', auth, updateProfile);
router.put('/change-password', auth, changePassword);
router.get('/users', auth, rbac('admin'), getAllUsers);
router.post('/users', auth, rbac('admin'), createUserByAdmin);
router.put('/users/:id', auth, rbac('admin'), updateUser);
router.delete('/users/:id', auth, rbac('admin'), deleteUser);

module.exports = router;
