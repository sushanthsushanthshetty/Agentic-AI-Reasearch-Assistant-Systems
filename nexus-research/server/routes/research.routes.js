const express = require('express');
const { initiate, status, result, stream, exportMarkdown, exportBibtex } = require('../controllers/research.controller');
const { authMiddleware } = require('../middleware/auth.middleware');
const router = express.Router();

router.post('/initiate', authMiddleware, initiate);
router.get('/status/:sessionId', authMiddleware, status);
router.get('/result/:sessionId', authMiddleware, result);
router.get('/stream/:sessionId', stream);
router.get('/export/markdown/:sessionId', authMiddleware, exportMarkdown);
router.get('/export/bibtex/:sessionId', authMiddleware, exportBibtex);

// F11: Citation graph behind feature flag
router.get('/citation-graph/:paperId', authMiddleware, (req, res) => {
  const isEnabled = process.env.FEATURE_CITATION_GRAPH === 'true';
  if (!isEnabled) {
    return res.status(404).json({ error: 'Citation graph feature disabled' });
  }
  // Semantic Scholar graph endpoint with depth/count caps
  res.json({ references: [], citing: [], note: 'Feature flag enabled — graph data pending' });
});

module.exports = router;
