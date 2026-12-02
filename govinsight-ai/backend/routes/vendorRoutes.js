const router = require('express').Router();
const { getVendorDirectory, getVendors, getVendor, createVendor, updateVendor, deleteVendor } = require('../controllers/vendorController');
const { auth } = require('../middleware/auth');
const rbac = require('../middleware/rbac');

router.get('/directory', getVendorDirectory);
router.get('/', auth, getVendors);
router.get('/:id', auth, getVendor);
router.post('/', auth, rbac('admin'), createVendor);
router.put('/:id', auth, rbac('admin'), updateVendor);
router.delete('/:id', auth, rbac('admin'), deleteVendor);

module.exports = router;
