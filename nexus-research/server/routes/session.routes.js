const express = require('express');
const { list, detail, remove, exportBib } = require('../controllers/session.controller');
const { authMiddleware } = require('../middleware/auth.middleware');
const router = express.Router();
router.get('/', authMiddleware, list);
router.get('/:id', authMiddleware, detail);
router.delete('/:id', authMiddleware, remove);
router.get('/:id/export', authMiddleware, exportBib);
module.exports = router;
