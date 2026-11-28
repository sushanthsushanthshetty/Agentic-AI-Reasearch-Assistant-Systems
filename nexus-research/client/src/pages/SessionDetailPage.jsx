import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, RefreshCw, Share2, Trash2, FileDown } from 'lucide-react';
import { AppShell } from '../components/layout/shell';
import { Card, Button } from '../components/ui/kit';
import { StatusPill } from '../components/ui/StatusPill';
import { ResearchBrief } from '../components/ui/ResearchBrief';
import { SourceCard } from '../components/ui/SourceCard';
import { researchService } from '../services/research.service';
import api from '../services/api';

export default function SessionDetailPage() {
  const { id } = useParams();
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);
  const nav = useNavigate();

  useEffect(() => {
    researchService
      .session(id)
      .then((d) => setS(d?.session || null))
      .catch(() => setErr('Failed to load research session'));
  }, [id]);

  const handleExportBib = async () => {
    if (!s) return;
    try {
      const res = await api.get(`/api/sessions/${s._id}/export`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `references-${s._id}.bib`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (e) {
      alert('Failed to export BibTeX');
    }
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDelete = async () => {
    if (!s) return;
    if (window.confirm('Delete this research session?')) {
      await researchService.remove(s._id);
      nav('/dashboard');
    }
  };

  if (err) {
    return (
      <AppShell title="Session detail">
        <Card className="p-8 text-center max-w-md mx-auto space-y-4">
          <p className="text-sm text-danger-text">{err}</p>
          <Button onClick={() => window.location.reload()}>Retry</Button>
        </Card>
      </AppShell>
    );
  }

  if (!s) {
    return (
      <AppShell title="Session detail">
        <div className="space-y-4 max-w-5xl mx-auto">
          <div className="shimmer h-24 rounded-card bg-paper" />
          <div className="shimmer h-96 rounded-card bg-paper" />
        </div>
      </AppShell>
    );
  }

  const isCompleted = s.status === 'completed';

  return (
    <AppShell title="Session detail">
      <div className="space-y-6 max-w-6xl mx-auto">
        {/* Navigation & Actions Header */}
        <div className="flex items-center justify-between pb-2 border-b border-rule">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink transition"
          >
            <ArrowLeft size={13} />
            <span>Back to dashboard</span>
          </Link>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => nav('/research', { state: { q: s.query } })}
              className="text-xs min-h-[36px] px-3.5"
            >
              <RefreshCw size={12} className="mr-1.5" />
              <span>Re-run</span>
            </Button>
            <button
              onClick={handleShare}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-pill border border-rule text-xs font-medium hover:bg-wash text-body transition"
              title="Copy share link"
            >
              <Share2 size={12} />
              <span>{copied ? 'Copied' : 'Share'}</span>
            </button>
            <button
              onClick={handleDelete}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-pill border border-rule hover:bg-danger-wash text-xs font-medium hover:text-danger-text text-muted transition"
              title="Delete session"
            >
              <Trash2 size={12} />
              <span>Delete</span>
            </button>
          </div>
        </div>

        {/* Session Meta Card */}
        <Card className="p-6 bg-surface border-rule space-y-3">
          <h2 className="font-display font-medium text-2xl text-ink leading-tight">
            {s.query}
          </h2>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <StatusPill status="neutral" label={`Profile: ${s.profile || 'student'}`} />
            <StatusPill
              status={isCompleted ? 'verified' : s.status === 'failed' ? 'retracted' : 'unknown'}
              label={isCompleted ? 'Completed' : s.status === 'failed' ? 'Failed' : 'Processing'}
            />
            <span className="text-xs text-muted">
              {s.sources?.length || 0} sources retrieved · {s.citations?.filter((c) => c.verified).length || 0} verified citations
            </span>
          </div>
        </Card>

        {/* Synthesis & Sources Two-Column Grid */}
        <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
          <div>
            <ResearchBrief
              synthesis={s.synthesis}
              sources={s.sources || []}
              citations={s.citations || []}
              isMock={Boolean(s.isMock)}
              sessionId={s._id}
              onExportBibtex={handleExportBib}
            />
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-muted">
              Sources ({s.sources?.length || 0})
            </h3>
            <div className="space-y-3 max-h-[80vh] overflow-y-auto pr-1">
              {(s.sources || []).map((paper, idx) => (
                <SourceCard key={paper.paperId || idx} paper={paper} index={idx} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
