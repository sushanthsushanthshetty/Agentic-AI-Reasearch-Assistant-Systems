import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, ArrowRight, Trash2, ExternalLink } from 'lucide-react';
import { AppShell } from '../components/layout/shell';
import { Card, Button } from '../components/ui/kit';
import { StatusPill } from '../components/ui/StatusPill';
import { useAuthStore } from '../store/authStore';
import { dashboardAdapter } from '../services/dashboardData';

export default function LibraryPage() {
  const { user } = useAuthStore();
  const userId = user?.email || 'default';
  const [papers, setPapers] = useState([]);

  useEffect(() => {
    setPapers(dashboardAdapter.getSavedPapers(userId));
  }, [userId]);

  const handleRemove = (paperId) => {
    const updated = dashboardAdapter.removeSavedPaper(userId, paperId);
    setPapers(updated);
  };

  return (
    <AppShell title="Library">
      <div className="space-y-6 max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 pb-1 border-b border-rule">
          <div>
            <h1 className="font-display font-medium text-2xl md:text-3xl text-ink tracking-tight">
              Saved papers library
            </h1>
            <p className="text-xs text-muted mt-1">
              Curated peer-reviewed publications and preprints bookmarked from your research sessions.
            </p>
          </div>
          <span className="text-xs font-mono text-muted shrink-0">
            {papers.length} saved
          </span>
        </div>

        {papers.length === 0 ? (
          <Card className="p-12 text-center bg-surface border-rule flex flex-col items-center justify-center min-h-[320px]">
            <div className="w-12 h-12 rounded-full bg-accent-wash text-accent flex items-center justify-center mb-3">
              <Bookmark size={20} strokeWidth={1.75} />
            </div>
            <h3 className="font-display font-medium text-xl text-ink">
              Your library is empty
            </h3>
            <p className="text-xs text-muted mt-1 max-w-sm leading-relaxed">
              Save papers from your research results to build a permanent collection for your projects.
            </p>
            <div className="mt-5">
              <Link to="/research">
                <Button>
                  Start research <ArrowRight size={14} className="ml-1.5" />
                </Button>
              </Link>
            </div>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {papers.map((p) => (
              <Card
                key={p.id || p.doi}
                className="p-4 bg-surface border-rule flex flex-col justify-between hover:border-rule-strong transition"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-wash text-body">
                      {p.source || 'Paper'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {p.isMock && <StatusPill status="simulated" label="Simulated" />}
                      <StatusPill
                        status={p.verified ? 'verified' : 'unknown'}
                        label={p.verified ? 'Verified' : 'Unchecked'}
                      />
                    </div>
                  </div>
                  <h4 className="font-medium text-sm text-ink line-clamp-2 leading-snug">
                    {p.title}
                  </h4>
                  <div className="text-xs text-muted mt-1.5">
                    {p.authors ? (Array.isArray(p.authors) ? p.authors[0] : p.authors) : 'Unknown authors'}
                    {p.year ? ` · ${p.year}` : ''}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-rule flex items-center justify-between text-xs">
                  {p.doi ? (
                    <a
                      href={`https://doi.org/${p.doi}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-[11px] text-accent-text hover:underline flex items-center gap-1 truncate max-w-[180px]"
                    >
                      <span>doi:{p.doi}</span>
                      <ExternalLink size={10} className="shrink-0" />
                    </a>
                  ) : (
                    <span className="text-[11px] text-muted">No DOI attached</span>
                  )}

                  <button
                    onClick={() => handleRemove(p.id || p.doi)}
                    className="p-1 text-muted hover:text-danger transition rounded"
                    aria-label={`Remove ${p.title} from library`}
                    title="Remove paper"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
