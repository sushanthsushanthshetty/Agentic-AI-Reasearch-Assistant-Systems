import { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, Clock, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { AppShell } from '../components/layout/shell';
import { Card, Button } from '../components/ui/kit';
import { StatusPill } from '../components/ui/StatusPill';
import { LedgerRow } from '../components/ui/LedgerRow';
import { researchService } from '../services/research.service';

export default function HistoryPage() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const nav = useNavigate();

  useEffect(() => {
    researchService
      .sessions({ limit: 100 })
      .then((d) => setSessions(d?.sessions || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Filter counts
  const counts = useMemo(() => {
    return {
      all: sessions.length,
      completed: sessions.filter((s) => s.status === 'completed' || s.synthesis).length,
      running: sessions.filter((s) => s.status === 'processing' || s.status === 'running').length,
      failed: sessions.filter((s) => s.status === 'failed' || s.status === 'cancelled').length,
    };
  }, [sessions]);

  // Filtered sessions
  const filtered = useMemo(() => {
    return sessions.filter((s) => {
      const qMatch = !search.trim() || (s.query || '').toLowerCase().includes(search.toLowerCase());
      if (!qMatch) return false;

      if (activeTab === 'completed') {
        return s.status === 'completed' || Boolean(s.synthesis);
      }
      if (activeTab === 'running') {
        return s.status === 'processing' || s.status === 'running';
      }
      if (activeTab === 'failed') {
        return s.status === 'failed' || s.status === 'cancelled';
      }
      return true;
    });
  }, [sessions, search, activeTab]);

  const totalPages = Math.ceil(filtered.length / pageSize) || 1;
  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  return (
    <AppShell title="History">
      <div className="space-y-6 max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 pb-1 border-b border-rule">
          <div>
            <h1 className="font-display font-medium text-2xl md:text-3xl text-ink tracking-tight">
              Research session history
            </h1>
            <p className="text-xs text-muted mt-1">
              Complete archive of past literature surveys, agent planning steps, and synthesized briefs.
            </p>
          </div>
          <span className="text-xs font-mono text-muted shrink-0">
            {sessions.length} total sessions
          </span>
        </div>

        {sessions.length === 0 && !loading ? (
          <Card className="p-12 text-center bg-surface border-rule flex flex-col items-center justify-center min-h-[320px]">
            <div className="w-12 h-12 rounded-full bg-accent-wash text-accent flex items-center justify-center mb-3">
              <Clock size={20} strokeWidth={1.75} />
            </div>
            <h3 className="font-display font-medium text-xl text-ink">
              No sessions yet
            </h3>
            <p className="text-xs text-muted mt-1 max-w-sm leading-relaxed">
              Your past literature surveys, agent steps, and generated briefs will be recorded here.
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
          <div className="space-y-4">
            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Filter sessions by query..."
                  className="w-full bg-surface border border-rule-strong rounded-input pl-9 pr-3.5 py-2 text-xs text-ink placeholder:text-muted focus:border-accent focus-visible:ring-2 focus-visible:ring-accent focus:outline-none transition"
                />
              </div>

              {/* Status Tabs */}
              <div className="flex items-center gap-1 bg-wash p-1 rounded-pill border border-rule text-xs overflow-x-auto">
                {[
                  { id: 'all', label: 'All', count: counts.all },
                  { id: 'completed', label: 'Completed', count: counts.completed },
                  { id: 'running', label: 'Running', count: counts.running },
                  { id: 'failed', label: 'Failed', count: counts.failed },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setActiveTab(t.id);
                      setPage(1);
                    }}
                    className={`px-3 py-1 rounded-pill transition font-medium flex items-center gap-1.5 shrink-0 ${
                      activeTab === t.id
                        ? 'bg-surface text-ink shadow-sm'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    <span>{t.label}</span>
                    <span className="text-[11px] opacity-75 tabular-nums">({t.count})</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Session Ledger Table */}
            <div className="border border-rule rounded-card overflow-hidden divide-y divide-rule bg-surface shadow-sm">
              {paginated.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted">
                  No sessions match your filter criteria.
                </div>
              ) : (
                paginated.map((s) => {
                  const sStatus =
                    s.status === 'completed' || s.synthesis
                      ? 'completed'
                      : s.status === 'failed'
                      ? 'failed'
                      : s.status === 'cancelled'
                      ? 'cancelled'
                      : 'processing';
                  const label =
                    sStatus === 'completed'
                      ? 'Completed'
                      : sStatus === 'failed'
                      ? 'Failed'
                      : sStatus === 'cancelled'
                      ? 'Cancelled'
                      : 'Running';
                  const dateStr = s.createdAt
                    ? new Date(s.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : 'Recent';

                  return (
                    <div
                      key={s._id}
                      onClick={() => nav(`/sessions/${s._id}`)}
                      className="cursor-pointer hover:bg-wash/50 transition"
                    >
                      <LedgerRow
                        title={s.query}
                        meta={`${s.sources?.length || 0} sources · ${dateStr}`}
                        tag={s.profile || 'General'}
                        status={<StatusPill status={sStatus} label={label} />}
                      />
                    </div>
                  );
                })
              )}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between text-xs text-muted pt-1">
                <span>
                  Showing {(page - 1) * pageSize + 1} to{' '}
                  {Math.min(page * pageSize, filtered.length)} of {filtered.length} sessions
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="p-1.5 rounded border border-rule hover:bg-wash disabled:opacity-40 disabled:cursor-not-allowed"
                    aria-label="Previous page"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="px-2 font-mono tabular-nums">
                    {page} / {totalPages}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="p-1.5 rounded border border-rule hover:bg-wash disabled:opacity-40 disabled:cursor-not-allowed"
                    aria-label="Next page"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
