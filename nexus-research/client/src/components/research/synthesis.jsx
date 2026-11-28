import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer } from 'recharts';
import { StatusPill } from '../ui/StatusPill';

export function SynthesisPanel({ synthesis, sources = [], citations = [] }) {
  const [tab, setTab] = useState('summary');
  if (!synthesis) {
    return (
      <div className="text-muted text-xs border border-dashed border-rule rounded-card p-10 text-center">
        Run a research query to generate synthesis here.
      </div>
    );
  }

  const tabs = [
    { id: 'summary', label: 'Summary' },
    { id: 'gapAnalysis', label: 'Gap analysis' },
    { id: 'methodologyComparison', label: 'Methodology' },
    { id: 'profileInsight', label: 'Profile insight' },
    { id: 'citations', label: 'Citations' },
  ];

  const data = [
    { k: 'Coverage', v: 80 },
    { k: 'Methods', v: 65 },
    { k: 'Evidence', v: 70 },
    { k: 'Recency', v: 55 },
    { k: 'Gaps', v: 75 },
  ];

  return (
    <div className="space-y-4">
      <div className="flex gap-1 border-b border-rule pb-0">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 text-xs font-medium transition relative ${
              tab === t.id
                ? 'text-accent-text font-semibold'
                : 'text-muted hover:text-ink'
            }`}
          >
            <span>{t.label}</span>
            {tab === t.id && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-accent" />
            )}
          </button>
        ))}
      </div>

      {tab === 'citations' ? (
        <ol className="space-y-2 text-xs">
          {(citations || []).map((c) => (
            <li
              key={c.index}
              className="bg-paper border border-rule rounded-card p-3 flex items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <span className="font-mono text-muted mr-1.5">[{c.index}]</span>
                <span className="font-medium text-ink">{c.title}</span>
                {c.doi && (
                  <a
                    className="text-accent-text ml-2 hover:underline font-mono text-[11px]"
                    href={`https://doi.org/${c.doi}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    doi: {c.doi}
                  </a>
                )}
              </div>
              <StatusPill
                status={c.verified ? 'verified' : 'unknown'}
                label={c.verified ? 'Verified' : 'Unknown'}
              />
            </li>
          ))}
        </ol>
      ) : tab === 'gapAnalysis' ? (
        <div className="space-y-4">
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={data}>
                <PolarGrid stroke="#E4E1DA" />
                <PolarAngleAxis dataKey="k" tick={{ fill: '#646A74', fontSize: 11 }} />
                <Radar dataKey="v" stroke="#3449D1" fill="#E9ECFB" fillOpacity={0.6} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <div className="prose prose-neutral max-w-none text-xs text-body">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {synthesis.gapAnalysis || ''}
            </ReactMarkdown>
          </div>
        </div>
      ) : (
        <div className="prose prose-neutral max-w-none text-xs text-body leading-relaxed">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              strong: ({ node, ...p }) => <strong className="text-ink font-semibold" {...p} />,
              blockquote: ({ node, ...p }) => (
                <blockquote
                  className="border-l-2 border-accent bg-accent-wash/40 pl-3 py-1.5 rounded-r my-2 text-ink"
                  {...p}
                />
              ),
            }}
          >
            {synthesis[tab] || ''}
          </ReactMarkdown>
        </div>
      )}
    </div>
  );
}
