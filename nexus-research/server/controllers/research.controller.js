const Session = require('../models/Session.model');
const { runAgent, subscribe, unsubscribe } = require('../services/agent.service');
const { ok, fail } = require('../utils/responseFormatter');

// Format markdown report
function formatMarkdownReport(synthesis, sources, citations, verification) {
  const lines = [];

  // Header with verification status
  if (verification && verification.isRetracted) {
    lines.push('# Retracted Citation Report');
  } else if (verification && !verification.crossrefFound) {
    lines.push('# Unverified Citation Report');
  } else {
    lines.push('# Research Synthesis Report');
  }

  lines.push(`\n*Generated: ${new Date().toISOString()}*\n`);

  if (synthesis && synthesis.summary) {
    lines.push('## Summary\n');
    lines.push(synthesis.summary.replace(/\\n/g, '\n'));
    lines.push('\n');
  }

  if (synthesis && synthesis.gapAnalysis) {
    lines.push('## Gap Analysis\n');
    lines.push(synthesis.gapAnalysis.replace(/\\n/g, '\n'));
    lines.push('\n');
  }

  if (synthesis && synthesis.methodologyComparison) {
    lines.push('## Methodology Comparison\n');
    lines.push(synthesis.methodologyComparison.replace(/\\n/g, '\n'));
    lines.push('\n');
  }

  if (synthesis && synthesis.profileInsight) {
    lines.push('## Profile Insights\n');
    lines.push(synthesis.profileInsight.replace(/\\n/g, '\n'));
    lines.push('\n');
  }

  if (sources && sources.length > 0) {
    lines.push('## Sources\n');
    sources.forEach((s, i) => {
      lines.push(`### [${i + 1}] ${s.title || 'Untitled'}`);
      if (s.authors && s.authors.length > 0) {
        lines.push(`**Authors:** ${s.authors.join(', ')}`);
      }
      if (s.year) lines.push(`**Year:** ${s.year}`);
      if (s.venue || s.publisher) {
        lines.push(`**Venue/Publisher:** ${s.venue || s.publisher}`);
      }
      if (s.doi) {
        lines.push(`**DOI:** [${s.doi}](https://doi.org/${s.doi})`);
      }
      if (s.verified !== undefined) {
        lines.push(`**Verified:** ${s.verified ? 'Yes' : 'No'}`);
      }
      if (s.isRetracted) {
        lines.push(`**Retracted:** Yes`);
      }
      lines.push('\n');
    });
  }

  if (citations && citations.length > 0) {
    lines.push('## Citations\n');
    citations.forEach((c) => {
      lines.push(`[${c.index}] ${c.title || 'Unknown'} (${c.doi || 'no DOI'}) — verified: ${c.verified}`);
    });
    lines.push('\n');
  }

  // Mock data header
  if (verification && verification.isMock) {
    lines.unshift('---\n# SIMULATED DATA\nThis is mock data generated for demonstration purposes.\n---\n');
  }

  return lines.join('\n');
}

// Format BibTeX with escaped characters
function formatBibtexReport(sources) {
  if (!sources || sources.length === 0) return '@article{none}';

  const entries = sources.map((s, i) => {
    const id = `s${i + 1}`;
    const title = (s.title || 'Untitled')
      .replace(/[#$%&}_^{~\\]/g, '\\$&')
      .replace(/'/g, "''");

    const year = s.year || 'n.d.';
    const journal = (s.venue || s.publisher || 'unknown').replace(/[#$%&}_^{~\\]/g, '\\$&');

    return `@article{${id},
  author = {{${s.authors && s.authors.length ? s.authors.map((a) => a.trim()).join(' and ') : 'Unknown'}}},
  title = {${title}},
  year = {${year}},
  journal = {${journal}}
}`;
  });

  return entries.join('\n\n');
}

async function initiate(req, res, next) {
  try {
    const { query, profile } = req.body;
    if (!query || query.trim().length < 4) {
      return fail(res, 'Query must be at least 4 characters', 400);
    }

    const session = new Session({
      userId: req.user.id,
      query: query.trim(),
      profile: ['student', 'academic', 'industry'].includes(profile) ? profile : 'student',
      status: 'pending',
    });
    await session.save();

    // Trigger asynchronous agent execution
    setImmediate(() => {
      runAgent(session._id).catch((err) => {
        console.error('Agent execution error for session', session._id, err);
      });
    });

    return ok(res, { sessionId: session._id }, 202);
  } catch (e) {
    next(e);
  }
}

async function status(req, res, next) {
  try {
    const s = await Session.findOne({ _id: req.params.sessionId, userId: req.user.id });
    if (!s) return fail(res, 'Session not found', 404);
    return ok(res, { status: s.status, plan: s.plan, sourceCount: s.sources ? s.sources.length : 0, error: s.error });
  } catch (e) {
    next(e);
  }
}

async function result(req, res, next) {
  try {
    const s = await Session.findOne({ _id: req.params.sessionId, userId: req.user.id });
    if (!s) return fail(res, 'Session not found', 404);
    return ok(res, { session: s });
  } catch (e) {
    next(e);
  }
}

async function stream(req, res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  if (res.flushHeaders) res.flushHeaders();
  const { sessionId } = req.params;
  subscribe(sessionId, res);
  res.write(`data: ${JSON.stringify({ step: 0, status: 'connected' })}\n\n`);

  try {
    const s = await Session.findById(sessionId).lean();
    if (s && s.status === 'completed') {
      res.write(`data: ${JSON.stringify({ step: 7, status: 'completed', label: 'Synthesis complete', done: true, sessionId: String(s._id) })}\n\n`);
    } else if (s && s.status === 'failed') {
      res.write(`data: ${JSON.stringify({ step: 0, status: 'failed', error: s.error || 'Research session failed' })}\n\n`);
    }
  } catch (e) {}

  req.on('close', () => unsubscribe(sessionId, res));
}

async function exportMarkdown(req, res, next) {
  try {
    const { sessionId } = req.params;
    const session = await Session.findById(sessionId).lean();
    if (!session) return fail(res, 'Session not found', 404);

    if (session.userId.toString() !== req.user.id) return fail(res, 'Unauthorized', 403);
    if (session.status !== 'completed') return fail(res, 'Session not completed', 400);

    const exportText = formatMarkdownReport(
      session.synthesis,
      session.sources,
      session.citations,
      { isMock: session.isMock }
    );

    res.set('Content-Type', 'text/markdown');
    res.set('Content-Disposition', `attachment; filename=research-report-${sessionId}.md`);
    res.send(exportText);
  } catch (e) {
    next(e);
  }
}

async function exportBibtex(req, res, next) {
  try {
    const { sessionId } = req.params;
    const session = await Session.findById(sessionId).lean();
    if (!session) return fail(res, 'Session not found', 404);

    if (session.userId.toString() !== req.user.id) return fail(res, 'Unauthorized', 403);
    if (session.status !== 'completed') return fail(res, 'Session not completed', 400);

    const bibtex = formatBibtexReport(session.sources);

    res.set('Content-Type', 'application/x-bibtex');
    res.set('Content-Disposition', `attachment; filename=references-${sessionId}.bib`);
    res.send(bibtex);
  } catch (e) {
    next(e);
  }
}

module.exports = {
  initiate,
  status,
  result,
  stream,
  exportMarkdown,
  exportBibtex,
  formatMarkdownReport,
  formatBibtexReport,
};
