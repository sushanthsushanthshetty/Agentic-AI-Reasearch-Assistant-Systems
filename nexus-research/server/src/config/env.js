const dotenv = require('dotenv');

dotenv.config();

const config = {
  PORT: process.env.PORT || '5000',
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nexus-research',
  JWT_SECRET: process.env.JWT_SECRET || 'dev_jwt_secret_change_me_please_32chars',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret_change_me_please_32chars',
  INCEPTION_API_KEY: process.env.INCEPTION_API_KEY || '',
  INCEPTION_MODEL: process.env.INCEPTION_MODEL || 'mercury-3',
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY || '',
  ANTHROPIC_MODEL: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6',
  SEMANTIC_SCHOLAR_BASE: process.env.SEMANTIC_SCHOLAR_BASE || 'https://api.semanticscholar.org/graph/v1',
  ARXIV_BASE: process.env.ARXIV_BASE || 'https://export.arxiv.org/api',
  CROSSREF_BASE: process.env.CROSSREF_BASE || 'https://api.crossref.org/works',
  VITE_API_BASE_URL: process.env.VITE_API_BASE_URL || 'http://localhost:5000',
  FEATURE_CITATION_GRAPH: process.env.FEATURE_CITATION_GRAPH === 'true',
};

const hasInceptionKey = !!(config.INCEPTION_API_KEY && !config.INCEPTION_API_KEY.includes('your_inception'));
const llmMode = process.env.LLM_MODE || (hasInceptionKey ? 'live' : 'mock');

module.exports = {
  ...config,
  hasKey: () => hasInceptionKey,
  mode: llmMode,
};