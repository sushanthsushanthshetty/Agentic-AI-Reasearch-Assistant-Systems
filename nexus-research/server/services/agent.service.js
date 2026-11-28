const Session = require('../models/Session.model');
const { claudeComplete, mockPlan, hasKey } = require('./llm.service');
const { retrieve, relevanceScore } = require('./retrieval.service');
const { verifyDOI } = require('./citation.service');
const { profileContext } = require('./profile.service');

const streams = new Map();
const eventBuffers = new Map();

function emit(sessionId, payload) {
  const key = String(sessionId);
  if (!eventBuffers.has(key)) eventBuffers.set(key, []);
  eventBuffers.get(key).push(payload);

  const set = streams.get(key);
  if (set) {
    const line = `data: ${JSON.stringify(payload)}\n\n`;
    set.forEach((res) => { try { res.write(line); } catch (e) {} });
  }

  // Cleanup completed/failed event buffer after 5 minutes
  if (payload.done || payload.status === 'failed') {
    setTimeout(() => {
      eventBuffers.delete(key);
    }, 5 * 60 * 1000);
  }
}

function subscribe(sessionId, res) {
  const key = String(sessionId);
  if (!streams.has(key)) streams.set(key, new Set());
  streams.get(key).add(res);

  // Replay all buffered events to this client so none are lost
  const buf = eventBuffers.get(key);
  if (buf && buf.length > 0) {
    buf.forEach((payload) => {
      try {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      } catch (e) {}
    });
  }
}

function unsubscribe(sessionId, res) {
  const set = streams.get(String(sessionId));
  if (set) set.delete(res);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function extractPaper(paper, query) {
  if (hasKey()) {
    try {
      const out = await claudeComplete({
        system: 'Extract structured knowledge. Return JSON: {objective, method, dataset, result, limitation}.',
        user: `Query: ${query}\nTitle: ${paper.title}\nAbstract: ${paper.abstract}`,
        maxTokens: 600,
      });
      const m = out.match(/\{[\s\S]*\}/);
      if (m) return JSON.parse(m[0]);
    } catch (e) {}
  }
  const abs = paper.abstract || '';
  const sentences = abs.split(/(?<=[.!?])\s+/);
  return {
    objective: sentences[0] || paper.title,
    method: sentences[1] || 'Method details in full text.',
    dataset: /dataset|corpus|benchmark|cohort|sample/i.test(abs) ? 'Reported in abstract.' : 'Not specified in abstract.',
    result: sentences[sentences.length - 1] || 'See abstract.',
    limitation: 'Limitations require full-text review.',
  };
}

function splitSynthesis(text, insightTitle) {
  const get = (re) => { const m = text.match(re); return m ? m[1].trim() : ''; };
  return {
    summary: get(/## Summary([\s\S]*?)(?=## |$)/i) || text,
    gapAnalysis: get(/## Gap Analysis([\s\S]*?)(?=## |$)/i) || '',
    methodologyComparison: get(/## Methodology([\s\S]*?)(?=## |$)/i) || '',
    profileInsight: get(new RegExp('## ' + insightTitle + '([\\s\\S]*?)(?=## |$)','i')) || '',
  };
}
async function synthesize(query, profile, sources) {
  const { profileContext } = require('./profile.service');
  const { claudeComplete, hasKey } = require('./llm.service');
  const ctx = profileContext(profile);
  const refs = sources.map((s, i) => `[${i + 1}] ${s.title} (${s.year || 'n.d.'})`).join('\n');
  if (hasKey()) {
    try {
      const out = await claudeComplete({
        system: `You are an academic research synthesizer. ${ctx.system} Sections: ## Summary, ## Gap Analysis, ## Methodology, ## ${ctx.insightTitle}. Use [N] markers.`,
        user: `Question: ${query}\nSources:\n` + sources.map((s, i) => `[${i+1}] ${s.title}\nObj: ${s.objective}\nMethod: ${s.method}\nResult: ${s.result}`).join('\n\n'),
        maxTokens: 3000,
      });
      return splitSynthesis(out, ctx.insightTitle);
    } catch (e) {}
  }
  const summary = sources.map((s, i) => `**[${i + 1}] ${s.title}** — ${(s.objective || s.abstract || '').slice(0, 240)}`).join('\n\n') || 'No sources retrieved.';
  const scores = sources.map((s) => s.relevanceScore || 0);
  return {
    summary: `## Summary\n\n${summary}`,
    gapAnalysis: `## Gap Analysis\n\n- Coverage: ${sources.length} sources; relevance ${scores.length ? Math.min(...scores) : 0}-${scores.length ? Math.max(...scores) : 0}.\n- High: full-text needed beyond abstracts.\n- Medium: heterogeneous methodology reporting.\n- Low: recency filter recommended.`,
    methodologyComparison: `## Methodology\n\n| Method | Paper | Strength | Limitation |\n` + (sources.slice(0,6).map((s) => `| ${(s.method||'—').slice(0,50)} | ${(s.title||'').slice(0,35)} | Grounded | See full text |`).join('\n') || '| — | — | — | — |'),
    profileInsight: `## ${ctx.insightTitle}\n\n` + (profile === 'student' ? 'Start with highest-relevance papers; review each objective line.' : profile === 'academic' ? 'Open questions: generalisation, benchmarks, replication.' : 'Feasibility: prefer open implementations with reported datasets.') + `\n\n**References**\n${refs || 'None'}`,
  };
}

async function runAgent(sessionId) {
  const Session = require('../models/Session.model');
  const { mockPlan, hasKey, claudeComplete } = require('./llm.service');
  const { retrieve, relevanceScore } = require('./retrieval.service');
  const { verifyDOI } = require('./citation.service');
  const session = await Session.findById(sessionId);
  if (!session) return;
  const { query, profile } = session;
  try {
    session.isMock = !hasKey();
    session.status = 'processing'; await session.save();
    emit(sessionId, { step: 1, status: 'processing', label: 'Query Interpreted' });
    await sleep(400);
    let plan = mockPlan(query);
    if (hasKey()) {
      try {
        const out = await claudeComplete({ system: 'Return JSON { tasks: [{id, description, searchQuery, tool}] } 4-6 subtasks.', user: `Goal: ${query}\nProfile: ${profile}`, maxTokens: 800 });
        const m = out.match(/\{[\s\S]*\}/);
        if (m) { const p = JSON.parse(m[0]); if (p.tasks && p.tasks.length) plan = p; }
      } catch (e) {}
    }
    session.plan = plan.tasks.map((t) => ({ stepId: t.id, description: t.description, tool: t.tool, status: 'completed', completedAt: new Date() }));
    await session.save();
    emit(sessionId, { step: 2, status: 'completed', label: 'Planning subtasks', plan: session.plan });
    emit(sessionId, { step: 3, status: 'processing', label: 'Retrieving sources' });
    const all = [];
    for (const t of plan.tasks.slice(0, 4)) {
      const papers = await retrieve(t.searchQuery || query);
      papers.forEach((p) => all.push(p));
    }
    const seen = new Set(); const sources = [];
    all.sort((a, b) => (b.relevanceScore || 0) - (a.relevanceScore || 0));
    all.forEach((p) => { const k = (p.title||'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,60); if (!k || seen.has(k)) return; seen.add(k); sources.push(p); });
    session.sources = sources.slice(0, 12); await session.save();
    emit(sessionId, { step: 3, status: 'completed', label: 'Sources Retrieved', count: session.sources.length, sources: session.sources });
    emit(sessionId, { step: 4, status: 'processing', label: 'Extracting knowledge' });
    for (const s of session.sources) Object.assign(s, await extractPaper(s, query));
    await session.save();
    emit(sessionId, { step: 4, status: 'completed', label: 'Knowledge Extracted' });
    emit(sessionId, { step: 5, status: 'processing', label: 'Applying profile context' });
    await sleep(300);
    emit(sessionId, { step: 5, status: 'completed', label: 'Profile context applied' });
    emit(sessionId, { step: 6, status: 'processing', label: 'Verifying citations' });
    const citations = [];
    for (let i = 0; i < session.sources.length; i++) {
      const s = session.sources[i];
      let verified = false;
      if (s.doi) {
        try {
          const r = await verifyDOI(s.doi);
          verified = !!r.verified;
        } catch (e) {}
      }
      s.verified = verified;
      citations.push({
        index: i + 1,
        paperId: s.paperId,
        title: s.title,
        doi: s.doi || '',
        verified,
        verifiedAt: new Date(),
      });
    }
    session.markModified('sources');
    session.citations = citations;
    await session.save();
    emit(sessionId, { step: 6, status: 'completed', label: 'Citations verified' });
    emit(sessionId, { step: 7, status: 'processing', label: 'Synthesizing output' });
    session.synthesis = await synthesize(query, profile, session.sources);
    session.status = 'completed'; await session.save();
    emit(sessionId, { step: 7, status: 'completed', label: 'Synthesis complete', done: true, sessionId: String(session._id) });
  } catch (err) {
    session.status = 'failed'; session.error = err.message; await session.save();
    emit(sessionId, { step: 0, status: 'failed', error: err.message });
  }
}

module.exports = { runAgent, subscribe, unsubscribe, emit };
