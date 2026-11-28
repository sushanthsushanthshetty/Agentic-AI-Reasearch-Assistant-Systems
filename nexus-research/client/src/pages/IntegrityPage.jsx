import { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { AppShell } from '../components/layout/shell';
import { Card, Button } from '../components/ui/kit';
import { StatusPill } from '../components/ui/StatusPill';
import { CountUp } from '../components/motion/MotionHelpers';
import { researchService } from '../services/research.service';
import { Check, AlertTriangle, X, ChevronDown } from 'lucide-react';

export default function IntegrityPage() {
  const [doi, setDoi] = useState('10.1038/nature12373');
  const [res, setRes] = useState(null);
  const [loading, setLoading] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);
  const [comparisonTab, setComparisonTab] = useState('both'); // 'both' | 'grounded' | 'hallucinated'
  const prefersReduced = useReducedMotion();

  // 4 Checklist items with states: 'pass' | 'unknown' | 'fail'
  const [checklist, setChecklist] = useState([
    {
      id: 1,
      name: 'Peer-reviewed venue',
      state: 'pass',
      reason: 'Published in high-impact verified journal',
    },
    {
      id: 2,
      name: 'DOI resolves in Crossref',
      state: 'pass',
      reason: 'Active DOI metadata returned with matching authors',
    },
    {
      id: 3,
      name: 'Authors with institutional affiliations',
      state: 'pass',
      reason: 'Affiliated author profiles identified in repository records',
    },
    {
      id: 4,
      name: 'Open methodology and reported data',
      state: 'unknown',
      reason: 'Requires full-text audit for code/dataset links',
    },
  ]);

  const toggleCheck = (idx) => {
    setChecklist((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const nextState =
          item.state === 'pass'
            ? 'unknown'
            : item.state === 'unknown'
            ? 'fail'
            : 'pass';
        return { ...item, state: nextState };
      })
    );
  };

  const passCount = checklist.filter((c) => c.state === 'pass').length;
  const scorePercent = Math.round((passCount / checklist.length) * 100);

  const verify = async () => {
    if (!doi.trim()) return;
    setLoading(true);
    try {
      const data = await researchService.verifyDoi(doi.trim());
      setRes({
        status: data.verified ? 'verified' : data.crossrefFound ? 'unknown' : 'not_found',
        doi: doi.trim(),
        title: data.title || 'Unknown title',
        authors: data.authors || [],
        year: data.year,
        venue: data.venue,
        checks: [
          { label: 'DOI syntax valid', passed: !!data.doiValid },
          { label: 'Crossref record resolved', passed: !!data.crossrefFound },
          { label: 'Metadata matches', passed: !!data.metadataMatches },
          { label: 'Retraction index clean', passed: !data.isRetracted },
        ],
        lastVerified: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    } catch (e) {
      setRes({
        status: 'could_not_check',
        doi: doi.trim(),
        reason: 'Service unavailable or network timeout',
        checks: [
          { label: 'DOI syntax valid', passed: true },
          { label: 'Crossref record resolved', passed: false },
          { label: 'Metadata matches', passed: false },
          { label: 'Retraction index clean', passed: false },
        ],
        lastVerified: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    } finally {
      setLoading(false);
    }
  };

  const faqs = [
    {
      q: 'Why verify DOIs before literature synthesis?',
      a: 'LLMs can generate plausible-sounding citations with fictitious DOIs or author combinations. Verifying against Crossref and OpenAlex ensures only genuine published literature is cited in your research briefs.',
    },
    {
      q: 'How does Nexus handle preprints versus journal articles?',
      a: 'Preprints from arXiv are fully supported and analyzed. They are tagged as preprints so readers recognize they have not yet completed formal peer review.',
    },
    {
      q: 'What is the retraction check workflow?',
      a: 'Every resolved DOI is checked against OpenAlex retraction indices. If an article has been retracted, an alert is surfaced and the citation is flagged in the integrity ledger.',
    },
    {
      q: 'Can unverified citations pass into the final synthesis?',
      a: 'No citation is ever marked verified without matching metadata. Unresolved citations are labeled Unknown with an amber warning pill, and simulated mock citations are tagged with teal simulated pills.',
    },
  ];

  return (
    <AppShell title="Integrity hub">
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* 1. Header Card */}
        <Card className="p-6 md:p-8 bg-surface border-rule">
          <h2 className="font-display font-medium text-2xl md:text-3xl text-ink tracking-tight">
            Research integrity and citation verification
          </h2>
          <p className="text-muted text-sm mt-2 max-w-2xl leading-relaxed">
            Every academic paper and citation is validated against Crossref and OpenAlex databases. We distinguish verified publications from unconfirmed or retracted references.
          </p>
        </Card>

        {/* 2. Score Card & Checklist */}
        <Card className="p-6 md:p-7 bg-surface border-rule">
          <div className="grid md:grid-cols-[220px_1fr] gap-6 items-center">
            {/* Score Ring */}
            <div className="flex flex-col items-center justify-center p-4 border-b md:border-b-0 md:border-r border-rule">
              <div className="relative w-28 h-28 flex items-center justify-center select-none">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#E4E1DA"
                    strokeWidth="8"
                  />
                  <motion.circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#1E7A4C"
                    strokeWidth="8"
                    strokeDasharray={251.3}
                    strokeDashoffset={251.3 - (251.3 * scorePercent) / 100}
                    strokeLinecap="round"
                    initial={prefersReduced ? false : { strokeDashoffset: 251.3 }}
                    animate={{ strokeDashoffset: 251.3 - (251.3 * scorePercent) / 100 }}
                    transition={{ duration: prefersReduced ? 0 : 0.4, ease: 'easeOut' }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-display font-medium text-2xl text-ink tabular-nums">
                    <CountUp value={passCount} duration={0.4} /> / {checklist.length}
                  </span>
                  <span className="text-[11px] text-muted">Checks passed</span>
                </div>
              </div>
              <span className="text-xs text-muted mt-3 text-center">
                Click any check below to toggle state
              </span>
            </div>

            {/* Checklist with custom 16px animated checkboxes */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-ink">Source credibility criteria</h3>
              <div className="space-y-2">
                {checklist.map((item, idx) => {
                  const isPass = item.state === 'pass';
                  const isUnknown = item.state === 'unknown';
                  return (
                    <div
                      key={item.id}
                      onClick={() => toggleCheck(idx)}
                      className="flex items-center justify-between p-3 rounded-card border border-rule hover:bg-wash transition cursor-pointer select-none"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Custom 16px Checkbox with pathLength draw-in */}
                        <div
                          className={`w-4 h-4 rounded shrink-0 flex items-center justify-center transition-colors duration-200 ${
                            isPass
                              ? 'bg-success text-success-on'
                              : isUnknown
                              ? 'bg-warning text-warning-on'
                              : 'border border-rule-strong bg-surface'
                          }`}
                        >
                          {isPass && (
                            <svg width="10" height="10" viewBox="0 0 14 14" fill="none">
                              <motion.path
                                d="M3 7.5L5.5 10L11 4.5"
                                stroke="#FFFFFF"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ duration: prefersReduced ? 0 : 0.3 }}
                              />
                            </svg>
                          )}
                          {isUnknown && (
                            <span className="text-[11px] font-bold leading-none select-none">-</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-ink truncate">{item.name}</div>
                          <div className="text-xs text-muted truncate">{item.reason}</div>
                        </div>
                      </div>

                      <div className="shrink-0 ml-3">
                        {isPass && (
                          <span className="text-[12px] font-medium text-success-text bg-success-wash px-2.5 py-0.5 rounded-full">
                            Pass
                          </span>
                        )}
                        {isUnknown && (
                          <span className="text-[12px] font-medium text-warning-text bg-warning-wash px-2.5 py-0.5 rounded-full">
                            Unknown
                          </span>
                        )}
                        {!isPass && !isUnknown && (
                          <span className="text-[12px] font-medium text-danger-text bg-danger-wash px-2.5 py-0.5 rounded-full">
                            Fail
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>

        {/* 3. Grounded vs Hallucinated with smooth cross-fade switcher */}
        <div className="space-y-3">
          <div className="flex items-center justify-between pb-1">
            <h3 className="text-sm font-semibold text-ink">Citation verification comparison</h3>
            <div className="flex gap-1 bg-wash p-1 rounded-pill border border-rule text-xs">
              {[
                { id: 'both', label: 'All views' },
                { id: 'grounded', label: 'Grounded only' },
                { id: 'hallucinated', label: 'Hallucinated only' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setComparisonTab(tab.id)}
                  className={`px-3 py-1 rounded-pill transition font-medium ${
                    comparisonTab === tab.id
                      ? 'bg-surface text-ink shadow-sm'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4 min-h-[170px]">
            {/* Grounded Card */}
            {(comparisonTab === 'both' || comparisonTab === 'grounded') && (
              <motion.div
                initial={prefersReduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className={`bg-success-wash/50 border border-success-wash rounded-card p-5 ${
                  comparisonTab === 'grounded' ? 'md:col-span-2' : ''
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-2 h-2 rounded-full bg-success" />
                  <h3 className="text-sm font-semibold text-success-text">Grounded</h3>
                </div>
                <p className="text-xs text-body leading-relaxed">
                  DOI resolves directly against registry archives, bibliographic metadata matches the citing author, and the publisher venue exists in verified indices.
                </p>
                <div className="mt-3 p-3 bg-surface rounded border border-rule text-xs">
                  <div className="font-medium text-ink truncate">Attention Is All You Need</div>
                  <div className="text-muted text-[11px] mt-0.5">Vaswani et al. · NeurIPS 2017</div>
                  <div className="text-success-text text-[11px] font-mono mt-1">doi: 10.48550/arXiv.1706.03762 ✓</div>
                </div>
              </motion.div>
            )}

            {/* Hallucinated Card */}
            {(comparisonTab === 'both' || comparisonTab === 'hallucinated') && (
              <motion.div
                initial={prefersReduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className={`bg-danger-wash/50 border border-danger-wash rounded-card p-5 ${
                  comparisonTab === 'hallucinated' ? 'md:col-span-2' : ''
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-2 h-2 rounded-full bg-danger" />
                  <h3 className="text-sm font-semibold text-danger-text">Hallucinated</h3>
                </div>
                <p className="text-xs text-body leading-relaxed">
                  Plausible academic titles generated without registry confirmation, nonexistent DOIs, or fabricated author-venue combinations.
                </p>
                <div className="mt-3 p-3 bg-surface rounded border border-rule text-xs">
                  <div className="font-medium text-ink truncate line-through">Emergent Meta-Attention Mechanisms</div>
                  <div className="text-muted text-[11px] mt-0.5">Smith & Doe · Journal of AI 2023</div>
                  <div className="text-danger-text text-[11px] font-mono mt-1">doi: 10.1016/j.ai.2023.99999 ✗ Not found</div>
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* 4. DOI Verification Tool */}
        <Card className="p-6 bg-surface border-rule relative overflow-hidden">
          {/* In-flight indeterminate accent scan line */}
          {loading && (
            <motion.div
              className="absolute top-0 left-0 right-0 h-[2.5px] bg-accent/20 overflow-hidden"
              initial={false}
            >
              <motion.div
                className="h-full bg-accent w-1/3"
                animate={prefersReduced ? {} : { x: ['-100%', '350%'] }}
                transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
              />
            </motion.div>
          )}

          <h3 className="text-sm font-semibold text-ink mb-1">DOI verification tool</h3>
          <p className="text-xs text-muted mb-4">
            Test any digital object identifier against Crossref and OpenAlex endpoints.
          </p>

          <div className="flex gap-2">
            <input
              type="text"
              value={doi}
              onChange={(e) => setDoi(e.target.value)}
              placeholder="e.g. 10.1038/nature12373"
              className="flex-1 bg-surface border border-rule-strong rounded-input px-3.5 py-2.5 text-sm font-mono text-ink placeholder:text-muted focus:border-accent focus-visible:ring-2 focus-visible:ring-accent focus:outline-none transition"
            />
            <Button onClick={verify} disabled={loading}>
              {loading ? 'Verifying...' : 'Verify DOI'}
            </Button>
          </div>

          {/* Result Card with smooth expansion and status animation */}
          {res && (
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              transition={{ duration: 0.25 }}
              className="mt-4 p-4 rounded-card border border-rule bg-paper space-y-3 overflow-hidden"
            >
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-medium text-ink">{res.doi}</span>
                  <motion.div
                    initial={prefersReduced ? false : { scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.15 }}
                  >
                    {res.status === 'verified' && (
                      <StatusPill status="verified" label="Verified" />
                    )}
                    {res.status === 'not_found' && (
                      <StatusPill status="retracted" label="Not found" />
                    )}
                    {res.status === 'could_not_check' && (
                      <StatusPill status="unknown" label="Could not check" />
                    )}
                  </motion.div>
                </div>
                <span className="text-[11px] text-muted">
                  Last verified at {res.lastVerified}
                </span>
              </div>

              {res.title && (
                <div className="text-sm font-medium text-ink leading-snug">
                  {res.title}
                  {res.authors?.length > 0 && (
                    <span className="text-xs font-normal text-muted block mt-0.5">
                      {res.authors.slice(0, 3).join(', ')}
                      {res.authors.length > 3 ? ' et al.' : ''}
                      {res.year ? ` · ${res.year}` : ''}
                      {res.venue ? ` · ${res.venue}` : ''}
                    </span>
                  )}
                </div>
              )}

              {/* Individual check flags with check draw or gentle shake */}
              <div className="grid sm:grid-cols-2 gap-2 pt-2 border-t border-rule text-xs">
                {res.checks.map((chk) => (
                  <div key={chk.label} className="flex items-center gap-2 text-muted">
                    {chk.passed ? (
                      <span className="p-0.5 rounded-full bg-success-wash text-success-text">
                        <svg width="11" height="11" viewBox="0 0 14 14" fill="none">
                          <motion.path
                            d="M3 7.5L5.5 10L11 4.5"
                            stroke="#1E7A4C"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: prefersReduced ? 0 : 0.3 }}
                          />
                        </svg>
                      </span>
                    ) : (
                      <motion.span
                        animate={prefersReduced ? {} : { x: [-2, 2, -2, 2, 0] }}
                        transition={{ duration: 0.2 }}
                        className="p-0.5 rounded-full bg-danger-wash text-danger-text"
                      >
                        <X size={11} strokeWidth={3} />
                      </motion.span>
                    )}
                    <span>{chk.label}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </Card>

        {/* 5. Safe Referencing FAQ */}
        <Card className="p-6 bg-surface border-rule">
          <h3 className="text-sm font-semibold text-ink mb-3">Safe referencing FAQ</h3>
          <div className="divide-y divide-rule">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="py-3">
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between text-left text-sm font-medium text-ink hover:text-accent-text transition"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      size={16}
                      className={`text-accent transition-transform duration-200 shrink-0 ml-2 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2 text-xs text-muted leading-relaxed pr-6">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
