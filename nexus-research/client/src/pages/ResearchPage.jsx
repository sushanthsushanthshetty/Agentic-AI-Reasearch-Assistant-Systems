import { useState, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { Sparkles, ArrowRight, ChevronDown, ChevronUp, Search, Layers, BookOpen } from 'lucide-react';
import { AppShell } from '../components/layout/shell';
import { Button, Spinner, Card } from '../components/ui/kit';
import { PipelineRail } from '../components/ui/PipelineRail';
import { SourceCard } from '../components/ui/SourceCard';
import { ResearchBrief } from '../components/ui/ResearchBrief';
import { NetworkGraph } from '../components/motion/NetworkGraph';
import { useResearch } from '../hooks/useResearch';
import { EXAMPLES, trunc } from '../utils/constants';
import { useAuthStore } from '../store/authStore';
import { dashboardAdapter } from '../services/dashboardData';
import api from '../services/api';

export default function ResearchPage() {
  const loc = useLocation();
  const { user } = useAuthStore();
  const { query, profile, steps, plan, sources, synthesis, citations, status, error, set, start, sessionId, isMock } =
    useResearch();

  const [q, setQ] = useState(loc.state?.q || query || '');
  const [prof, setProf] = useState(profile || 'student');
  const [filter, setFilter] = useState('all');

  // Mobile collapsible sections
  const [mobileSection, setMobileSection] = useState({
    controls: true,
    synthesis: true,
    sources: true,
  });

  const busy = status === 'processing';
  const [highlightedCitIndex, setHighlightedCitIndex] = useState(null);
  const [selectedNodeId, setSelectedNodeId] = useState(null);

  // Network Graph nodes derived directly from retrieved sources & verification
  const sourceGraphNodes = useMemo(() => {
    if (!sources || sources.length === 0) {
      return [
        { id: 'query-node', label: q ? trunc(q, 24) : 'Query', status: busy ? 'active' : 'pending', title: q || 'Research query' },
        { id: 'source-node-1', label: 'arXiv', status: 'pending', title: 'arXiv academic preprint database' },
        { id: 'source-node-2', label: 'Semantic Scholar', status: 'pending', title: 'Semantic Scholar literature repository' },
      ];
    }

    return sources.slice(0, 40).map((s, idx) => {
      const matchCit = citations?.find(
        (c) =>
          (c.doi && s.doi && c.doi.toLowerCase() === s.doi.toLowerCase()) ||
          (c.title && s.title && c.title.toLowerCase() === s.title.toLowerCase())
      );
      const isVerified = matchCit?.verified;

      return {
        id: `src-${s.doi || idx}`,
        citIndex: matchCit?.index,
        label: s.title ? trunc(s.title, 24) : `Source ${idx + 1}`,
        title: s.title || `Source ${idx + 1}`,
        authors: s.authors || [],
        venue: s.venue,
        year: s.year,
        doi: s.doi,
        url: s.url,
        abstract: s.abstract,
        relevanceScore: s.relevanceScore,
        source: s.source || 'academic',
        status: isVerified ? 'verified' : matchCit ? 'unknown' : 'pending',
        reason: isVerified
          ? 'DOI verified via Crossref & OpenAlex metadata match'
          : matchCit
          ? 'Unverified DOI or unresolved citation record'
          : 'Pending peer review verification pass',
        paper: s,
      };
    });
  }, [sources, citations, busy, q]);

  const sourceGraphEdges = useMemo(() => {
    if (!sourceGraphNodes || sourceGraphNodes.length < 2) return [];
    const edges = [];
    for (let i = 1; i < sourceGraphNodes.length; i++) {
      edges.push({
        from: sourceGraphNodes[0].id,
        to: sourceGraphNodes[i].id,
        active: busy && i === sourceGraphNodes.length - 1,
      });
      if (i > 2 && i % 2 === 0) {
        edges.push({
          from: sourceGraphNodes[i - 1].id,
          to: sourceGraphNodes[i].id,
        });
      }
    }
    return edges;
  }, [sourceGraphNodes, busy]);

  const highlightedNodeId = useMemo(() => {
    if (highlightedCitIndex === null) return null;
    return sourceGraphNodes.find((n) => n.citIndex === highlightedCitIndex)?.id || null;
  }, [highlightedCitIndex, sourceGraphNodes]);

  const handleShowInSourceList = (node) => {
    if (!node) return;
    setSelectedNodeId(node.id);
    const targetEl = document.getElementById(`source-card-${node.id}`);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  // Compute rich detail messages for each step
  const enrichedSteps = steps.map((s, idx) => {
    let detail = '';
    if (idx === 0) detail = 'Parsed scope, entities, and keywords';
    else if (idx === 1) detail = `${plan?.length || 4} search subtasks mapped`;
    else if (idx === 2) detail = sources?.length ? `Retrieved ${sources.length} publications` : 'Querying academic APIs';
    else if (idx === 3) detail = 'Summarized abstracts and methodology';
    else if (idx === 4) detail = `Tailored for ${prof} perspective`;
    else if (idx === 5) {
      const verifiedCount = citations?.filter((c) => c.verified).length || 0;
      detail = citations?.length ? `${verifiedCount} of ${citations.length} DOIs verified` : 'Auditing Crossref & OpenAlex';
    } else if (idx === 6) detail = 'Synthesizing grounded brief';

    return { ...s, detail };
  });

  const submit = async () => {
    if (!q.trim() || busy) return;
    set({ profile: prof });
    await start(q.trim(), prof);
  };

  // Keyboard shortcut: Cmd/Ctrl + Enter
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        submit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [q, prof, busy]);

  // Source counts by provider
  const sourceCounts = {
    all: sources.length,
    arxiv: sources.filter((s) => s.source === 'arxiv').length,
    semanticscholar: sources.filter((s) => s.source === 'semanticscholar').length,
    crossref: sources.filter((s) => s.source === 'crossref').length,
  };

  const filteredSources = sources.filter(
    (s) => filter === 'all' || s.source === filter
  );

  const handleExportMarkdown = async () => {
    if (!sessionId) return;
    try {
      const res = await api.get(`/api/research/export/markdown/${sessionId}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `research-report-${sessionId}.md`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      dashboardAdapter.addExportRecord(user?.email || 'default', {
        fileName: `research-report-${sessionId}.md`,
        format: 'Markdown',
        sessionQuery: q || query,
        sessionId,
        isMock,
      });
    } catch (e) {
      alert('Markdown export failed');
    }
  };

  const handleExportBibtex = async () => {
    if (!sessionId) return;
    try {
      const res = await api.get(`/api/research/export/bibtex/${sessionId}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `references-${sessionId}.bib`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      dashboardAdapter.addExportRecord(user?.email || 'default', {
        fileName: `references-${sessionId}.bib`,
        format: 'BibTeX',
        sessionQuery: q || query,
        sessionId,
        isMock,
      });
    } catch (e) {
      alert('BibTeX export failed');
    }
  };

  return (
    <AppShell title="Research workspace">
      <div className="grid lg:grid-cols-[330px_1fr_360px] gap-6 items-start">
        {/* COLUMN 1: CONTROLS & PIPELINE RAIL */}
        <div className="space-y-5">
          {/* Mobile Collapsible Header */}
          <div className="lg:hidden flex items-center justify-between pb-2 border-b border-rule">
            <span className="font-display font-medium text-base text-accent-text">
              1. Query and parameters
            </span>
            <button
              onClick={() => setMobileSection((p) => ({ ...p, controls: !p.controls }))}
              className="p-1 text-muted hover:text-ink"
            >
              {mobileSection.controls ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          </div>

          {(mobileSection.controls || window.innerWidth >= 1024) && (
            <div className="space-y-4">
              {/* Role Profile Selector */}
              <div className="bg-surface border border-rule rounded-card p-3.5">
                <label className="text-xs font-semibold text-muted block mb-2">
                  Audience profile
                </label>
                <div className="grid grid-cols-3 gap-1 bg-wash p-1 rounded-pill border border-rule text-xs">
                  {[
                    { id: 'student', label: 'Student' },
                    { id: 'academic', label: 'Academic' },
                    { id: 'industry', label: 'Industry' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setProf(p.id)}
                      className={`py-1 rounded-pill font-medium transition ${
                        prof === p.id
                          ? 'bg-surface text-ink shadow-sm'
                          : 'text-muted hover:text-ink'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Research Question Input */}
              <div className="bg-surface border border-rule rounded-card p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-muted">
                    Research inquiry
                  </label>
                  <span className="text-[11px] font-mono text-muted">{q.length} / 2000</span>
                </div>
                <textarea
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  rows={4}
                  maxLength={2000}
                  placeholder="Ask a scientific, clinical, or technical question..."
                  className="w-full bg-surface border border-rule rounded-input p-3 text-sm text-ink placeholder:text-muted focus:border-accent focus-visible:ring-2 focus-visible:ring-accent focus:outline-none transition resize-none leading-relaxed"
                />

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-muted hidden sm:inline-block">
                    Cmd/Ctrl + Enter to run
                  </span>
                  <Button
                    onClick={submit}
                    disabled={busy || !q.trim()}
                    className="w-full sm:w-auto"
                  >
                    {busy ? (
                      <span className="flex items-center gap-2">
                        <Spinner size={15} />
                        <span>Agent active...</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5">
                        <span>Initiate research</span>
                        <ArrowRight size={14} />
                      </span>
                    )}
                  </Button>
                </div>
              </div>

              {/* Vertical Pipeline Rail */}
              <div className="bg-surface border border-rule rounded-card p-4">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-rule">
                  <span className="text-xs font-semibold text-muted">
                    Pipeline progress
                  </span>
                  <span className="text-[11px] font-mono text-muted capitalize">{status}</span>
                </div>
                <PipelineRail steps={enrichedSteps} />
              </div>
            </div>
          )}
        </div>

        {/* COLUMN 2: SYNTHESIS AREA */}
        <div className="space-y-4 min-w-0">
          {/* Mobile Collapsible Header */}
          <div className="lg:hidden flex items-center justify-between pb-2 border-b border-rule">
            <span className="font-display font-medium text-base text-accent-text">
              2. Research brief
            </span>
            <button
              onClick={() => setMobileSection((p) => ({ ...p, synthesis: !p.synthesis }))}
              className="p-1 text-muted hover:text-ink"
            >
              {mobileSection.synthesis ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          </div>

          {(mobileSection.synthesis || window.innerWidth >= 1024) && (
            <div>
              {synthesis ? (
                <ResearchBrief
                  synthesis={synthesis}
                  sources={sources}
                  citations={citations}
                  isMock={isMock}
                  sessionId={sessionId}
                  status={status}
                  error={error}
                  onRetry={submit}
                  onExportMarkdown={handleExportMarkdown}
                  onExportBibtex={handleExportBibtex}
                  onCitationHover={(citIndex, isHovered) =>
                    setHighlightedCitIndex(isHovered ? citIndex : null)
                  }
                />
              ) : (
                /* Empty state with dotted grid SVG */
                <Card className="p-8 md:p-14 text-center bg-surface border-rule flex flex-col items-center justify-center min-h-[460px] relative overflow-hidden">
                  {/* Faint dotted grid background */}
                  <svg
                    className="absolute inset-0 w-full h-full opacity-30 pointer-events-none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <pattern id="dot-pattern" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
                        <circle cx="2" cy="2" r="1" fill="#B8B4AB" />
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#dot-pattern)" />
                  </svg>

                  <div className="relative z-10 max-w-md mx-auto space-y-3">
                    <div className="w-12 h-12 rounded-full bg-accent-wash text-accent flex items-center justify-center mx-auto mb-2">
                      <Sparkles size={22} strokeWidth={1.8} />
                    </div>
                    <h3 className="font-display font-medium text-2xl text-ink tracking-tight">
                      Your brief will appear here
                    </h3>
                    <p className="text-xs text-muted leading-relaxed">
                      Enter any research question and select an audience profile. The agent will execute targeted searches across arXiv and Semantic Scholar, verify DOIs, and compile an evidence-backed synthesis.
                    </p>

                    <div className="pt-4 flex flex-wrap justify-center gap-1.5">
                      <span className="text-[11px] text-muted font-medium w-full mb-1">
                        Try an example topic:
                      </span>
                      {EXAMPLES.slice(0, 2).map((ex) => (
                        <button
                          key={ex}
                          onClick={() => setQ(ex)}
                          className="text-xs px-3 py-1 rounded-pill border border-rule hover:bg-accent-wash hover:text-accent-text transition"
                        >
                          {ex}
                        </button>
                      ))}
                    </div>
                  </div>
                </Card>
              )}
            </div>
          )}
        </div>

        {/* COLUMN 3: RETRIEVED SOURCES */}
        <div className="space-y-4">
          {/* Mobile Collapsible Header */}
          <div className="lg:hidden flex items-center justify-between pb-2 border-b border-rule">
            <span className="font-display font-medium text-base text-accent-text">
              3. Retrieved sources ({sources.length})
            </span>
            <button
              onClick={() => setMobileSection((p) => ({ ...p, sources: !p.sources }))}
              className="p-1 text-muted hover:text-ink"
            >
              {mobileSection.sources ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          </div>

          {(mobileSection.sources || window.innerWidth >= 1024) && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-muted">
                  Retrieved sources ({sources.length})
                </h3>
              </div>

              {/* Dynamic Citation & Literature Network Graph */}
              <div className="bg-surface border border-rule rounded-card p-3 flex justify-center items-center overflow-hidden">
                <NetworkGraph
                  nodes={sourceGraphNodes}
                  edges={sourceGraphEdges}
                  variant="panel"
                  playing={true}
                  highlightedNodeId={highlightedNodeId}
                  selectedNodeId={selectedNodeId}
                  onNodeSelect={(nodeId) => {
                    setSelectedNodeId(nodeId);
                    const targetEl = document.getElementById(`source-card-${nodeId}`);
                    if (targetEl) {
                      targetEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }
                  }}
                  isMock={isMock}
                  totalSourcesCount={sources.length}
                  onShowInSourceList={handleShowInSourceList}
                />
              </div>

              {/* Filter Chips with counts and accent border */}
              <div className="flex flex-wrap gap-1.5 pb-1">
                {[
                  { id: 'all', label: 'All', count: sourceCounts.all },
                  { id: 'arxiv', label: 'arXiv', count: sourceCounts.arxiv },
                  { id: 'semanticscholar', label: 'Semantic', count: sourceCounts.semanticscholar },
                  { id: 'crossref', label: 'Crossref', count: sourceCounts.crossref },
                ].map((chip) => {
                  const isSelected = filter === chip.id;
                  return (
                    <button
                      key={chip.id}
                      onClick={() => setFilter(chip.id)}
                      className={`text-[11px] px-2.5 py-1 rounded-pill font-medium transition flex items-center gap-1 ${
                        isSelected
                          ? 'bg-accent-wash text-accent-text border border-accent'
                          : 'bg-surface text-muted border border-rule hover:border-rule-strong hover:text-ink'
                      }`}
                    >
                      <span>{chip.label}</span>
                      <span className="text-[10px] tabular-nums opacity-80">({chip.count})</span>
                    </button>
                  );
                })}
              </div>

              {/* Source Card List */}
              <div className="space-y-3 max-h-[75vh] overflow-y-auto pr-1">
                {filteredSources.length === 0 ? (
                  <div className="border border-dashed border-rule rounded-card p-8 text-center text-xs text-muted">
                    No sources retrieved yet. Submit an inquiry to pull matching academic literature.
                  </div>
                ) : (
                  filteredSources.map((paper, idx) => {
                    const cardNodeId = `src-${paper.doi || idx}`;
                    const isSelected = selectedNodeId === cardNodeId;
                    return (
                      <div
                        id={`source-card-${cardNodeId}`}
                        key={paper.paperId || idx}
                        onClick={() => setSelectedNodeId(cardNodeId)}
                        className={`rounded-card transition duration-200 cursor-pointer ${
                          isSelected ? 'ring-2 ring-accent' : ''
                        }`}
                      >
                        <SourceCard paper={paper} index={idx} />
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
