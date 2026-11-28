const Session = require('../models/Session.model');
const { ok, fail } = require('../utils/responseFormatter');

function escapeRegex(str) {
  return (str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function list(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(50, parseInt(req.query.limit || '20', 10));
    const q = req.query.q ? { query: new RegExp(escapeRegex(req.query.q), 'i') } : {};
    const filter = { userId: req.user.id, ...q };
    const total = await Session.countDocuments(filter);
    const sessions = await Session.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit);
    return ok(res, { sessions, total, page, limit });
  } catch (e) { next(e); }
}

async function detail(req, res, next) {
  try {
    const s = await Session.findOne({ _id: req.params.id, userId: req.user.id });
    if (!s) return fail(res, 'Session not found', 404);
    return ok(res, { session: s });
  } catch (e) { next(e); }
}

async function remove(req, res, next) {
  try {
    const s = await Session.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!s) return fail(res, 'Session not found', 404);
    return ok(res, { message: 'Deleted' });
  } catch (e) { next(e); }
}

async function exportBib(req, res, next) {
  try {
    const s = await Session.findOne({ _id: req.params.id, userId: req.user.id });
    if (!s) return fail(res, 'Session not found', 404);
    const bib = (s.sources || []).map((p, i) => `@misc{nexus${i + 1},\n  title = {${p.title}},\n  author = {${(p.authors || []).join(' and ')}},\n  year = {${p.year || ''}},\n  howpublished = {${p.url || ''}},\n  doi = {${p.doi || ''}}\n}`).join('\n\n');
    res.setHeader('Content-Type', 'text/plain');
    return res.send(bib);
  } catch (e) { next(e); }
}

module.exports = { list, detail, remove, exportBib };
