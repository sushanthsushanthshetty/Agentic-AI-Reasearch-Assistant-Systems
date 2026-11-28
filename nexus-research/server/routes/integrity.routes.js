const express = require('express');
const { verifyDoi, checkCitation } = require('../controllers/integrity.controller');
const router = express.Router();
router.post('/verify-doi', verifyDoi);
router.post('/check-citation', checkCitation);
module.exports = router;
