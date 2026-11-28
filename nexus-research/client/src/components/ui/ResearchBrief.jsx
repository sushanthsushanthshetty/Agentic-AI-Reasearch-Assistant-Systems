import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Copy, Check, FileDown, AlertCircle, RefreshCw } from 'lucide-react';
import { StatusPill } from './StatusPill';
import { LedgerRow } from './LedgerRow';

export function ResearchBrief({
  synthesis,
  sources = [],
  citations = [],
  isMock = false,
  status = 'idle',
  error = null,
  onRetry = null,
  onExportMarkdown,
  onExportBibtex,
  onCitationHover,
  sessionId,
}) {
  const tabs = [
    { id: 'summary', label: 'Summary' },
    { id: 'gapAnalysis', label: 'Gap analysis' },
    { id: 'methodologyComparison', label: 'Methodology comparison' },
  ];
  const [activeTab, setActiveTab] = useState('summary');
  const [copied, setCopied] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(null);
  const [streamTimedOut, setStreamTimedOut] = useState(false);
  const ledgerRefs = useRef({});

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const activeContent = synthesis?.[activeTab] || '';
  const words = useMemo(() => (activeContent ? activeContent.split(/(\s+)/) : []), [activeContent]);
  const [revealedWordCount, setRevealedWordCount] = useState(prefersReduced ? Infinity : Infinity);
  const prevContentRef = useRef('');

  // 30s timeout watchdog for stalled streams
  useEffect(() => {
    if (status === 'processing' && !synthesis) {
      const timer = setTimeout(() => {
        setStreamTimedOut(true);
        setRevealedWordCount(Infinity);
      }, 30000);
      return () => clearTimeout(timer);
    } else {
      setStreamTimedOut(false);
    }
  }, [status, synthesis]);

  // Word-by-word streaming reveal (~30ms per word, paused when tab hidden)
  useEffect(() => {
    if (prefersReduced || status === 'failed') {
      setRevealedWordCount(Infinity);
      return;
    }
    if (activeContent && activeContent !== prevContentRef.current) {
      prevContentRef.current = activeContent;
      setRevealedWordCount(1);

      let currentWords = 1;
      const interval = setInterval(() => {
        if (document.visibilityState === 'hidden') return;
        currentWords += 2;
        setRevealedWordCount(currentWords);
        if (currentWords >= words.length) {
          clearInterval(interval);
          setRevealedWordCount(Infinity);
        }
      }, 30);

      return () => clearInterval(interval);
    }
  }, [activeContent, prefersReduced, words.length, status]);

  // Click or keydown immediately completes the reveal
  const completeReveal = () => {
    setRevealedWordCount(Infinity);
  };

  useEffect(() => {
    const handleKey = () => setRevealedWordCount(Infinity);
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const handleCopy = () => {
    const textToCopy = synthesis?.[activeTab] || synthesis?.summary || '';
    if (textToCopy && navigator.clipboard) {
      navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCitationHover = (citationIndex, isHovering) => {
    setHighlightedIndex(isHovering ? citationIndex : null);
    if (onCitationHover) {
      onCitationHover(citationIndex, isHovering);
    }
  };

  const handleCitationClick = (citationIndex) => {
    handleCitationHover(citationIndex, true);
    const targetElement = ledgerRefs.current[citationIndex];
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  // Helper to render text with clickable citation superscripts
  const renderLineWithCitations = (line, lineKey) => {
    if (!line) return null;
    const parts = line.split(/(\[\d+\])/g);
    return parts.map((part, i) => {
      const match = part.match(/\[(\d+)\]/);
      if (match) {
        const indexNum = parseInt(match[1], 10);
        const matchingCitation = citations.find((c) => c.index === indexNum);
        return (
          <sup
            key={`${lineKey}-${i}`}
            onMouseEnter={() => handleCitationHover(indexNum, true)}
            onMouseLeave={() => handleCitationHover(indexNum, false)}
            onClick={() => handleCitationClick(indexNum)}
            className="inline-block ml-0.5 px-1 py-0.2 rounded bg-accent-wash text-accent-text text-[11px] cursor-pointer font-mono font-medium hover:bg-accent hover:text-accent-on transition select-none"
            title={matchingCitation ? `${matchingCitation.title}` : `Citation ${indexNum}`}
          >
            [{indexNum}]
          </sup>
        );
      }
      return part;
    });
  };

  // Render text handling headings and partial markdown headings
  const renderInteractiveContent = (text) => {
    if (!text) return null;

    // Handle partial markdown heading at end of chunk:
    // If text ends with trailing '#' or '## ' without heading text, render safely
    const lines = text.split('\n');

    return lines.map((line, lineIdx) => {
      // Check if line is just a dangling '#' or '##' at the end of a streaming chunk
      if (/^#{1,6}\s*$/.test(line)) {
        return (
          <span key={`line-${lineIdx}`} className="text-muted font-sans text-sm inline-block">
            {line}
          </span>
        );
      }

      // Check if line is a completed markdown heading
      const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const headingText = headingMatch[2];
        const headingClass =
          level === 1
            ? 'text-xl font-display font-semibold text-ink mt-3 mb-1.5'
            : level === 2
            ? 'text-lg font-display font-medium text-ink mt-2.5 mb-1'
            : 'text-base font-display font-medium text-ink mt-2 mb-0.5';
        return (
          <div key={`line-${lineIdx}`} className={headingClass}>
            {renderLineWithCitations(headingText, lineIdx)}
          </div>
        );
      }

      return (
        <span key={`line-${lineIdx}`}>
          {renderLineWithCitations(line, lineIdx)}
          {lineIdx < lines.length - 1 && '\n'}
        </span>
      );
    });
  };

  const isFailed = status === 'failed' || Boolean(error) || streamTimedOut;
  const isStreaming = !isFailed && revealedWordCount !== Infinity && revealedWordCount < words.length;
  const visibleText = isStreaming ? words.slice(0, revealedWordCount).join('') : activeContent;
  const errorMessage = error || (streamTimedOut ? 'Summary stopped unexpectedly.' : null);

  return (
    <div
      onClick={completeReveal}
      className="bg-surface border border-rule rounded-card overflow-hidden"
    >
      {/* Top Header */}
      <div className="border-b border-rule px-5 py-3.5 flex items-center justify-between bg-wash/40">
        <span className="text-xs font-semibold text-muted">
          Research brief
        </span>
        {isMock && (
          <StatusPill status="simulated" label="Simulated data" />
        )}
      </div>

      <div className="p-5 md:p-6 space-y-6">
        {/* Navigation Tabs with 2px accent underline */}
        <div className="flex gap-2 border-b border-rule pb-0">
          {tabs.map((t) => {
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTab(t.id);
                }}
                className={`pb-2.5 px-2 text-sm font-medium transition relative ${
                  isActive
                    ? 'text-accent-text font-semibold'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <span>{t.label}</span>
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-accent" />
                )}
              </button>
            );
          })}
        </div>

        {/* Error State Banner with Retry Action (Danger Wash) */}
        {isFailed && errorMessage && (
          <div className="p-4 rounded-card bg-danger-wash border border-danger/30 text-danger-text flex items-center justify-between gap-3 text-sm animate-fadeIn">
            <div className="flex items-center gap-2">
              <AlertCircle size={17} className="text-danger shrink-0" />
              <span className="font-medium">{errorMessage}</span>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setStreamTimedOut(false);
                  onRetry();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs rounded border border-danger/40 bg-surface hover:bg-danger-wash font-medium text-danger-text transition shadow-xs"
              >
                <RefreshCw size={12} />
                <span>Retry</span>
              </button>
            )}
          </div>
        )}

        {/* Content Body in Display Serif */}
        <div className="font-display text-[17px] md:text-[18px] leading-relaxed text-ink whitespace-pre-line">
          {visibleText ? (
            <>
              {renderInteractiveContent(visibleText)}
              {isStreaming && (
                <span
                  className="inline-block w-1.5 h-4 bg-accent ml-1 align-middle animate-pulse"
                  aria-hidden="true"
                />
              )}
            </>
          ) : !isFailed ? (
            <span className="text-muted text-sm font-sans">
              No content generated for this section.
            </span>
          ) : null}
        </div>

        {/* Action Toolbar */}
        <div className="pt-4 border-t border-rule flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-rule hover:bg-wash text-body font-medium transition"
            >
              {copied ? <Check size={13} className="text-success" /> : <Copy size={13} />}
              <span>{copied ? 'Copied to clipboard' : 'Copy brief'}</span>
            </button>

            {/* Export Markdown */}
            <button
              onClick={onExportMarkdown}
              title={isMock ? 'Export brief to Markdown (Simulated data)' : 'Export brief to Markdown'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-rule font-medium hover:bg-wash text-body transition"
            >
              <FileDown size={13} />
              <span>Export Markdown</span>
              {isMock && <span className="text-[10px] text-muted font-mono">(simulated)</span>}
            </button>

            {/* Export BibTeX */}
            <button
              onClick={onExportBibtex}
              title={isMock ? 'Export bibliography to BibTeX (Simulated data)' : 'Export bibliography to BibTeX'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-rule font-medium hover:bg-wash text-body transition"
            >
              <FileDown size={13} />
              <span>Export BibTeX</span>
              {isMock && <span className="text-[10px] text-muted font-mono">(simulated)</span>}
            </button>
          </div>

          {isMock && (
            <div className="text-[11px] text-muted flex items-center gap-1">
              <AlertCircle size={12} className="text-muted" />
              <span>Exports from simulated records will be stamped with a simulated data header</span>
            </div>
          )}
        </div>

        {/* Citations Ledger Table */}
        {citations && citations.length > 0 && (
          <div className="pt-4 border-t border-rule">
            <h4 className="text-xs font-semibold text-muted mb-2.5">
              Verified citations ledger
            </h4>
            <div className="border border-rule rounded-card overflow-hidden divide-y divide-rule bg-surface">
              {citations.map((c) => {
                const isTarget = highlightedIndex === c.index;
                return (
                  <div
                    key={c.index}
                    ref={(el) => {
                      ledgerRefs.current[c.index] = el;
                    }}
                    className={`transition-colors duration-200 ${
                      isTarget ? 'bg-accent-wash/70' : ''
                    }`}
                  >
                    <LedgerRow
                      index={`[${c.index}]`}
                      title={c.title}
                      meta={c.doi ? `doi: ${c.doi}` : 'No DOI supplied'}
                      status={
                        <StatusPill
                          status={c.verified ? 'verified' : 'unknown'}
                          label={c.verified ? 'Verified' : 'Unknown'}
                        />
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
