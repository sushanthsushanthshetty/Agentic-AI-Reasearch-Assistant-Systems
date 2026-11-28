const { verifyDOI } = require('../services/citation.service');
const { ok } = require('../utils/responseFormatter');

async function verifyDoi(req, res, next) {
  try {
    const { doi } = req.body || {};
    const result = await verifyDOI(doi);
    return ok(res, result);
  } catch (e) { next(e); }
}

async function checkCitation(req, res, next) {
  try {
    const { title, doi } = req.body || {};
    if (doi) {
      const r = await verifyDOI(doi);
      return ok(res, { grounded: r.verified, ...r });
    }
    return ok(res, { grounded: false, reason: 'No DOI supplied — citation cannot be verified without a DOI. Paste a DOI to verify against CrossRef.' });
  } catch (e) { next(e); }
}

module.exports = { verifyDoi, checkCitation };
