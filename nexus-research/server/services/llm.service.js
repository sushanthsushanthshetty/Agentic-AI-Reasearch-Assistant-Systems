const axios = require('axios');

function stripControlChars(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
}

function truncateText(str, maxLength = 4000) {
  if (typeof str !== 'string') return '';
  return str.length > maxLength ? str.slice(0, maxLength) : str;
}

function parseLlmResponse(raw) {
  if (typeof raw !== 'string') return raw;
  const cleaned = stripControlChars(raw).trim();
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[0]);
    } catch (e) {
      // not valid JSON
    }
  }
  return cleaned;
}

const synthesisSchema = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    gapAnalysis: { type: 'string' },
    methodologyComparison: { type: 'string' },
    profileInsight: { type: 'string' },
  },
  required: ['summary'],
};

function hasKey() {
  if (process.env.LLM_MODE === 'mock') return false;
  const inceptionKey = process.env.INCEPTION_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  const validInception = inceptionKey && !inceptionKey.includes('your_inception_api_key') && inceptionKey.trim() !== '';
  const validAnthropic = anthropicKey && !anthropicKey.includes('your_anthropic') && anthropicKey.trim() !== '';
  return !!(validInception || validAnthropic);
}

function mockPlan(query) {
  const q = (query || 'research topic').trim();
  return {
    tasks: [
      { id: 1, description: `Analyze scope and terminology for "${q}"`, searchQuery: q, tool: 'query_interpreter' },
      { id: 2, description: `Search peer-reviewed literature and journal databases`, searchQuery: q, tool: 'crossref_search' },
      { id: 3, description: `Query latest preprint developments on arXiv`, searchQuery: q, tool: 'arxiv_search' },
      { id: 4, description: `Cross-validate findings and verify citations via CrossRef`, searchQuery: q, tool: 'citation_verifier' },
    ],
  };
}

async function claudeComplete({ system = '', user = '', maxTokens = 1500 } = {}) {
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  const inceptionKey = process.env.INCEPTION_API_KEY;

  if (anthropicKey && !anthropicKey.includes('your_anthropic') && anthropicKey.trim() !== '') {
    const res = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6',
        max_tokens: maxTokens,
        system,
        messages: [{ role: 'user', content: user }],
      },
      {
        headers: {
          'x-api-key': anthropicKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        timeout: 30000,
      }
    );
    return res.data.content?.[0]?.text || '';
  }

  if (inceptionKey && !inceptionKey.includes('your_inception_api_key')) {
    const base = process.env.INCEPTION_BASE_URL || 'https://api.inceptionlabs.ai/v1';
    const res = await axios.post(
      `${base}/chat/completions`,
      {
        model: process.env.INCEPTION_MODEL || 'mercury-3',
        messages: [
          ...(system ? [{ role: 'system', content: system }] : []),
          { role: 'user', content: user },
        ],
        max_tokens: maxTokens,
      },
      {
        headers: {
          Authorization: `Bearer ${inceptionKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      }
    );
    return res.data.choices?.[0]?.message?.content || '';
  }

  throw new Error('No live LLM key configured');
}

module.exports = {
  claudeComplete,
  mockPlan,
  hasKey,
  synthesisSchema,
  parseLlmResponse,
  truncateText,
  stripControlChars,
};