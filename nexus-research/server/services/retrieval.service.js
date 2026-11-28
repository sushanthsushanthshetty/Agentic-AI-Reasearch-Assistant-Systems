const axios = require('axios');

const SS = process.env.SEMANTIC_SCHOLAR_BASE || 'https://api.semanticscholar.org/graph/v1';
const AX = process.env.ARXIV_BASE || 'https://export.arxiv.org/api';

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'he',
  'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the', 'to', 'was', 'were', 'will', 'with',
  'about', 'how', 'i', 'we', 'can', 'find', 'papers', 'research', 'used', 'using', 'into'
]);

function extractKeywords(q) {
  return (q || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

// HTTP client with timeouts, retries, jitter, and Retry-After support
const fetchWithRetry = async (fn, { maxRetries = 2, timeout = 15000 } = {}) => {
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);
      const result = await fn({ signal: controller.signal });
      clearTimeout(timeoutId);
      return result;
    } catch (e) {
      lastError = e;
      if (e.response && e.response.status === 429 && e.response.headers && e.response.headers['retry-after']) {
        const retryAfter = parseInt(e.response.headers['retry-after'], 10) * 1000;
        await new Promise((r) => setTimeout(r, Math.min(retryAfter, 5000)));
        continue;
      }
      if (attempt < maxRetries) {
        const backoff = Math.pow(2, attempt) * 500 + Math.random() * 500;
        await new Promise((r) => setTimeout(r, backoff));
        continue;
      }
      break;
    }
  }
  throw lastError;
};

// LRU cache
const cache = new Map();
const MAX_CACHE_SIZE = 100;
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

function normalizeKey(queryOrDOI) {
  if (!queryOrDOI) return null;
  if (queryOrDOI.startsWith('10.')) return `doi:${queryOrDOI.toLowerCase()}`;
  return `query:${queryOrDOI.toLowerCase().replace(/[^a-z0-9]/g, ' ').replace(/\s+/g, ' ').trim()}`;
}

function isValidCacheEntry(key) {
  const entry = cache.get(key);
  if (!entry) return false;
  return Date.now() - entry.timestamp < CACHE_TTL;
}

function setCache(key, data) {
  if (cache.size >= MAX_CACHE_SIZE) {
    const firstKey = cache.keys().next().value;
    cache.delete(firstKey);
  }
  cache.set(key, { data, timestamp: Date.now() });
}

function getCache(key) {
  if (isValidCacheEntry(key)) {
    return cache.get(key).data;
  }
  return null;
}

// High-accuracy relevance scoring
function relevanceScore(query, title, abstract) {
  const qWords = extractKeywords(query);
  if (!qWords.length) return 50;

  const tLower = (title || '').toLowerCase();
  const aLower = (abstract || '').toLowerCase();

  let titleMatches = 0;
  let abstractMatches = 0;

  for (const w of qWords) {
    if (tLower.includes(w)) titleMatches++;
    if (aLower.includes(w)) abstractMatches++;
  }

  const titleRatio = titleMatches / qWords.length;
  const abstractRatio = abstractMatches / qWords.length;

  // Title relevance is weighted 65%, abstract 35%
  let score = Math.round((titleRatio * 65) + (abstractRatio * 35));

  // Boost for exact phrase matches
  const phrase = qWords.join(' ');
  if (tLower.includes(phrase)) {
    score = Math.min(99, score + 25);
  } else if (aLower.includes(phrase)) {
    score = Math.min(99, score + 15);
  }

  return Math.max(10, Math.min(99, score));
}

// 1. Semantic Scholar Search (with rate-limit tolerance)
async function searchSemanticScholar(query, limit = 5) {
  try {
    const res = await axios.get(`${SS}/paper/search`, {
      params: { query, fields: 'title,authors,abstract,year,venue,openAccessPdf,externalIds,url,citationCount', limit },
      timeout: 10000,
      headers: { 'User-Agent': 'NexusResearch/1.0 (mailto:research@nexus.local)' },
    });
    return (res.data.data || []).map((p) => ({
      paperId: (p.externalIds && (p.externalIds.DOI || p.externalIds.ArXiv)) || p.paperId || p.title,
      title: p.title,
      authors: (p.authors || []).map((a) => a.name),
      abstract: p.abstract || '',
      year: p.year,
      venue: p.venue || 'Semantic Scholar',
      doi: p.externalIds ? p.externalIds.DOI || '' : '',
      url: (p.openAccessPdf && p.openAccessPdf.url) || p.url || '',
      source: 'semanticscholar',
      citationCount: p.citationCount || 0,
    }));
  } catch (e) {
    return [];
  }
}

// 2. arXiv Search with boolean term queries
async function searchArxiv(query, maxResults = 5) {
  try {
    const keywords = extractKeywords(query);
    if (!keywords.length) return [];
    // Join content keywords with AND to ensure relevant papers are retrieved
    const searchTerms = keywords.slice(0, 4);
    const formatted = searchTerms.map((w) => 'all:' + w).join(' AND ');

    const res = await axios.get(`${AX}/query`, {
      params: { search_query: formatted, max_results: maxResults, sortBy: 'relevance' },
      timeout: 15000,
      headers: { 'User-Agent': 'NexusResearch/1.0 (mailto:research@nexus.local)' },
    });

    const entries = (typeof res.data === 'string' ? res.data : '').split('<entry>').slice(1);
    return entries.map((en) => {
      const pick = (tag) => {
        const m = en.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
        return m ? m[1].trim() : '';
      };
      const title = pick('title').replace(/\s+/g, ' ');
      const summary = pick('summary').replace(/\s+/g, ' ');
      const published = pick('published');
      const id = pick('id');
      const authors = [...en.matchAll(/<name>([\s\S]*?)<\/name>/g)].map((m) => m[1].trim());

      return {
        paperId: id,
        title,
        authors,
        abstract: summary,
        year: published ? parseInt(published.slice(0, 4), 10) : null,
        venue: 'arXiv',
        doi: '',
        url: id,
        source: 'arxiv',
        citationCount: 0,
      };
    }).filter((p) => p.title);
  } catch (e) {
    return [];
  }
}

// 3. OpenAlex Search
async function searchOpenAlex(query, limit = 5) {
  try {
    const res = await axios.get('https://api.openalex.org/works', {
      params: { search: query, 'per-page': limit },
      timeout: 15000,
      headers: { 'User-Agent': 'NexusResearch/1.0 (mailto:research@nexus.local)' },
    });

    return (res.data.results || []).map((r) => {
      let abstract = '';
      if (r.abstract_inverted_index) {
        const words = [];
        for (const [w, posArr] of Object.entries(r.abstract_inverted_index)) {
          for (const pos of posArr) words[pos] = w;
        }
        abstract = words.filter(Boolean).join(' ');
      }

      return {
        paperId: r.id || r.doi,
        title: r.title || '',
        authors: (r.authorships || []).map((a) => a.author?.display_name).filter(Boolean),
        abstract,
        year: r.publication_year,
        venue: r.primary_location?.source?.display_name || 'Academic Journal',
        doi: r.doi ? r.doi.replace('https://doi.org/', '') : '',
        url: r.doi || r.primary_location?.landing_page_url || '',
        source: 'crossref',
        citationCount: r.cited_by_count || 0,
      };
    }).filter((p) => p.title);
  } catch (e) {
    return [];
  }
}

// 4. CrossRef Works Search
async function searchCrossref(query, limit = 5) {
  try {
    const res = await axios.get('https://api.crossref.org/works', {
      params: { query, rows: limit },
      timeout: 15000,
      headers: { 'User-Agent': 'NexusResearch/1.0 (mailto:research@nexus.local)' },
    });

    return (res.data.message?.items || []).map((m) => {
      const title = (m.title || [])[0] || '';
      if (!title) return null;
      const authors = (m.author || []).map((a) => `${a.given || ''} ${a.family || ''}`.trim()).filter(Boolean);
      const year = m.created ? parseInt((m.created['date-time'] || '').slice(0, 4), 10) : null;
      const venue = (m['container-title'] || [])[0] || m.publisher || 'Journal';
      const cleanAbstract = (m.abstract || '').replace(/<[^>]*>/g, '').trim();

      return {
        paperId: m.DOI || m.URL || title,
        title,
        authors,
        abstract: cleanAbstract,
        year,
        venue,
        doi: m.DOI || '',
        url: m.URL || (m.DOI ? `https://doi.org/${m.DOI}` : ''),
        source: 'crossref',
        citationCount: m['is-referenced-by-count'] || 0,
      };
    }).filter(Boolean);
  } catch (e) {
    return [];
  }
}

function dedupe(papers) {
  const seenByDoi = new Map();
  const seenByTitle = new Map();
  const out = [];

  papers.forEach((p) => {
    const doiKey = p.doi && p.doi.trim() ? p.doi.toLowerCase().trim() : null;
    const titlePart = (p.title || '').toLowerCase().replace(/[^a-z0-9]/g, ' ').replace(/\s+/g, ' ').trim();
    const authorPart = p.authors && p.authors.length > 0 ? p.authors[0].toLowerCase().replace(/[^a-z0-9]/g, ' ').trim() : '';
    const yearPart = p.year != null ? String(p.year) : '';
    const titleKey = titlePart ? `${titlePart}|${authorPart}|${yearPart}` : null;

    if (!doiKey && !titleKey) return;

    const existing = (doiKey && seenByDoi.get(doiKey)) || (titleKey && seenByTitle.get(titleKey));

    if (existing) {
      const existingHasDOI = existing.doi && existing.doi.trim();
      const newHasDOI = p.doi && p.doi.trim();

      if (newHasDOI && !existingHasDOI) {
        if (doiKey) seenByDoi.set(doiKey, p);
        if (titleKey) seenByTitle.set(titleKey, p);
        const idx = out.indexOf(existing);
        if (idx >= 0) out[idx] = p;
        else out.push(p);
      }
    } else {
      if (doiKey) seenByDoi.set(doiKey, p);
      if (titleKey) seenByTitle.set(titleKey, p);
      out.push(p);
    }
  });

  return out;
}

async function retrieve(query) {
  const cacheKey = normalizeKey(query);
  const cached = getCache(cacheKey);
  if (cached) return cached;

  // Retrieve across sources in parallel: arXiv, OpenAlex, CrossRef, and Semantic Scholar
  const results = await Promise.allSettled([
    searchArxiv(query, 6),
    searchOpenAlex(query, 6),
    searchCrossref(query, 4),
    searchSemanticScholar(query, 5),
  ]);

  const rawPapers = [];
  results.forEach((r) => {
    if (r.status === 'fulfilled' && Array.isArray(r.value)) {
      rawPapers.push(...r.value);
    }
  });

  const merged = dedupe(rawPapers);

  // Compute relevance score for each candidate paper
  merged.forEach((p) => {
    p.relevanceScore = relevanceScore(query, p.title, p.abstract);
  });

  // Filter out completely unrelated papers (relevance below 25%)
  const filtered = merged.filter((p) => p.relevanceScore >= 25);
  const finalPapers = filtered.length > 0 ? filtered : merged;

  // Sort by highest relevance first
  finalPapers.sort((a, b) => (b.relevanceScore || 0) - (a.relevanceScore || 0));

  if (cacheKey) setCache(cacheKey, finalPapers);

  return finalPapers;
}

module.exports = {
  retrieve,
  relevanceScore,
  searchSemanticScholar,
  searchArxiv,
  searchOpenAlex,
  searchCrossref,
};
