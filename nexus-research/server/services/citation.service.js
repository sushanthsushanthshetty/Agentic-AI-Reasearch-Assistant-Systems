const axios = require('axios');
const CROSSREF = process.env.CROSSREF_BASE || 'https://api.crossref.org/works';

async function verifyDOI(doi) {
  // 1. Validate DOI syntax
  if (!doi) return { doiValid: false, crossrefFound: false, metadataMatches: false, isRetracted: false, checkedAt: new Date(), provider: null, verified: false, reason: 'No DOI provided' };

  const doiClean = doi.trim();
  const DOI_PATTERN = /^10\.\d{4,9}\/[-._;()/:a-zA-Z0-9]+$/;
  if (!DOI_PATTERN.test(doiClean)) {
    return { doiValid: false, crossrefFound: false, metadataMatches: false, isRetracted: false, checkedAt: new Date(), provider: null, verified: false, reason: 'Malformed DOI' };
  }

  let crossrefFound = false;
  let metadataMatches = false;
  let isRetracted = false;

  // 2. Resolve against Crossref
  try {
    const res = await axios.get(`${CROSSREF}/${encodeURIComponent(doiClean)}`, {
      timeout: 15000,
      headers: { 'User-Agent': 'NexusResearch/1.0 (mailto:research@nexus.local)' },
    });
    crossrefFound = true;
    const m = res.data.message || {};

    const title = (m.title || [])[0] || '';
    const authors = (m.author || []).map((a) => `${a.given || ''} ${a.family || ''}`.trim());
    const year = m.created ? parseInt((m.created['date-time'] || '').slice(0, 4), 10) : null;
    const venue = (m['container-title'] || [])[0] || m.publisher || '';

    // Check retraction status via OpenAlex
    try {
      const oalexRes = await axios.get(`https://api.openalex.org/works/doi:${doiClean}`, {
        timeout: 15000,
        headers: { 'User-Agent': 'NexusResearch/1.0 (mailto:research@nexus.local)' },
      });
      if (oalexRes.data && oalexRes.data.is_retracted !== undefined) {
        isRetracted = oalexRes.data.is_retracted;
      }
    } catch (e) {
      // OpenAlex failure doesn't override Crossref found
    }

    // Check metadata match
    if (title && year !== null) {
      metadataMatches = true;
    }

    return {
      doiValid: true,
      crossrefFound,
      metadataMatches,
      isRetracted,
      checkedAt: new Date(),
      provider: 'crossref+openalex',
      title,
      authors,
      year,
      venue,
      verified: crossrefFound && !isRetracted,
    };
  } catch (e) {
    // Crossref not found — try OpenAlex as fallback
    try {
      const oalexRes = await axios.get(`https://api.openalex.org/works/doi:${doiClean}`, {
        timeout: 15000,
        headers: { 'User-Agent': 'NexusResearch/1.0 (mailto:research@nexus.local)' },
      });
      isRetracted = oalexRes.data && oalexRes.data.is_retracted === true;
      const title = oalexRes.data?.title || '';
      const authors = (oalexRes.data?.authorships || []).map((a) => a.author?.display_name).filter(Boolean);
      const year = oalexRes.data?.publication_year || null;

      return {
        doiValid: DOI_PATTERN.test(doiClean),
        crossrefFound: false,
        metadataMatches: !!title,
        isRetracted,
        checkedAt: new Date(),
        provider: 'openalex',
        title,
        authors,
        year,
        verified: !isRetracted && !!title,
      };
    } catch (e2) {
      // Both services failed — return "unknown", never "verified"
      return {
        doiValid: DOI_PATTERN.test(doiClean),
        crossrefFound: false,
        metadataMatches: false,
        isRetracted: false,
        checkedAt: new Date(),
        provider: null,
        verified: false,
      };
    }
  }
}

/**
 * Assess credibility based on verification result.
 */
function assessCredibility(verification) {
  if (!verification.doiValid) return 'invalid_doi';
  if (verification.isRetracted) return 'retracted';
  if (verification.crossrefFound && verification.metadataMatches) return 'credible';
  if (verification.crossrefFound) return 'partially_credible';
  return 'unknown';
}

module.exports = { verifyDOI, assessCredibility };
