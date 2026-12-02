const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const { status, aiModelStatus, retrainAiModel, importGovDataset, triggerLiveSync } = require('../controllers/syncController');
const { auth } = require('../middleware/auth');
const rbac = require('../middleware/rbac');

const datasetUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (['.csv', '.json', '.txt'].includes(ext)) cb(null, true);
    else cb(new Error('Only CSV or JSON government dataset files are supported'));
  }
});

router.get('/status', auth, rbac('admin', 'auditor', 'officer'), status);
router.get('/ai-status', auth, rbac('admin', 'auditor', 'officer'), aiModelStatus);
router.post('/live', auth, rbac('admin', 'auditor'), triggerLiveSync);
router.post('/import', auth, rbac('admin', 'auditor'), datasetUpload.single('file'), importGovDataset);
router.post('/retrain-ai', auth, rbac('admin', 'auditor'), retrainAiModel);

module.exports = router;
