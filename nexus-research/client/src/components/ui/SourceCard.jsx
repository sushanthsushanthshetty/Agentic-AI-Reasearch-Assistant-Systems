import React, { useState } from 'react';
import { Bookmark, ExternalLink } from 'lucide-react';
import { StatusPill } from './StatusPill';

export function SourceCard({ paper, index, showMetadata = true }) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);

  const title = paper.title || 'Untitled publication';
  const abstract = paper.abstract || '';
  const relevance = paper.relevanceScore || 0;

  return (
    <div className="bg-surface border border-rule rounded-card p-4 hover:border-rule-strong transition">
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-[14px] font-semibold text-ink leading-snug flex-1" title={title}>
          {title}
        </h4>
        <button
          type="button"
          onClick={() => setSaved(!saved)}
          className={`p-1.5 rounded hover:bg-wash transition shrink-0 ${
            saved ? 'text-accent' : 'text-muted hover:text-ink'
          }`}
          aria-label={saved ? 'Remove from saved' : 'Save paper'}
          title={saved ? 'Saved' : 'Save'}
        >
          <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} strokeWidth={1.5} />
        </button>
      </div>

      {showMetadata && (
        <div className="text-[12px] text-muted mt-1 leading-snug">
          {(paper.authors || []).slice(0, 3).join(', ')}
          {(paper.authors || []).length > 3 ? ' et al.' : ''}
          {paper.venue ? ` · ${paper.venue}` : ''}
          {paper.year ? ` · ${paper.year}` : ''}
        </div>
      )}

      {abstract && (
        <p className="text-[12px] text-body mt-2 leading-relaxed">
          {open ? abstract : abstract.length > 160 ? abstract.substring(0, 160) + '…' : abstract}
          {abstract.length > 160 && (
            <button
              onClick={() => setOpen(!open)}
              className="text-accent-text font-medium ml-1.5 hover:underline"
            >
              {open ? 'Show less' : 'Read more'}
            </button>
          )}
        </p>
      )}

      {/* Small relevance progress bar */}
      <div className="mt-3">
        <div className="flex items-center justify-between text-[11px] text-muted mb-1 font-medium">
          <span>Relevance score</span>
          <span className="tabular-nums">{relevance}%</span>
        </div>
        <div className="h-1 bg-rule rounded-full overflow-hidden">
          <div
            className="h-full bg-accent rounded-full transition-all duration-500"
            style={{ width: `${relevance}%` }}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-2.5 border-t border-rule text-xs">
        <span className="text-[11px] px-2 py-0.5 rounded-full border border-rule text-muted">
          {paper.source || 'academic'}
        </span>
        {paper.doi && (
          <span className="text-[11px] px-2 py-0.5 rounded-full border border-rule-strong font-mono text-body">
            DOI
          </span>
        )}
        {paper.citationCount > 0 && (
          <span className="text-[11px] px-2 py-0.5 rounded-full border border-rule text-muted">
            Cited {paper.citationCount}
          </span>
        )}

        <div className="ml-auto flex items-center gap-2 text-[12px]">
          {paper.url && (
            <a
              href={paper.url}
              target="_blank"
              rel="noreferrer"
              className="text-accent-text hover:underline inline-flex items-center gap-0.5"
            >
              <span>Source</span>
              <ExternalLink size={11} />
            </a>
          )}
          {paper.doi && (
            <a
              href={`https://doi.org/${paper.doi}`}
              target="_blank"
              rel="noreferrer"
              className="text-accent-text hover:underline inline-flex items-center gap-0.5"
            >
              <span>DOI</span>
              <ExternalLink size={11} />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export function CitationTag({ n, paper, onHover, onClick }) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative inline-block">
      <sup
        onMouseEnter={() => {
          setShow(true);
          if (onHover) onHover(n, true);
        }}
        onMouseLeave={() => {
          setShow(false);
          if (onHover) onHover(n, false);
        }}
        onClick={() => {
          if (onClick) onClick(n);
        }}
        className="ml-0.5 px-1 py-0.2 rounded bg-accent-wash text-accent-text text-[11px] cursor-pointer font-mono font-medium hover:bg-accent hover:text-accent-on transition select-none"
      >
        [{n}]
      </sup>
      {show && paper && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 w-64 bg-surface border border-rule rounded-card p-3 text-xs shadow-md z-30 pointer-events-none">
          <div className="font-semibold text-ink leading-snug truncate">{paper.title}</div>
          <div className="text-muted text-[11px] mt-1">
            {(paper.authors || []).slice(0, 2).join(', ')} {paper.year ? `(${paper.year})` : ''}
          </div>
          {paper.doi && (
            <div className="text-accent-text font-mono text-[10px] mt-1 truncate">
              doi: {paper.doi}
            </div>
          )}
        </div>
      )}
    </span>
  );
}
