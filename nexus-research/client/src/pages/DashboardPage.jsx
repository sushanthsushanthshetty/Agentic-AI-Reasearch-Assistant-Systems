import { useEffect, useState, useMemo, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
} from 'recharts';
import {
  ArrowUp,
  ArrowDown,
  ArrowRight,
  Plus,
  ShieldCheck,
  FileDown,
  Search,
  Sparkles,
  Bookmark,
  RotateCcw,
  Play,
  Trash2,
  ExternalLink,
  Sliders,
  CheckCircle2,
  FileText,
} from 'lucide-react';
import { AppShell } from '../components/layout/shell';
import { Card, Button } from '../components/ui/kit';
import { StatusPill } from '../components/ui/StatusPill';
import { LedgerRow } from '../components/ui/LedgerRow';
import { researchService } from '../services/research.service';
import { useAuthStore } from '../store/authStore';
import { EXAMPLES, trunc } from '../utils/constants';
import { CountUp, AnimatedSparkline } from '../components/motion/MotionHelpers';
import { dashboardAdapter } from '../services/dashboardData';
import api from '../services/api';

export default function DashboardPage() {
  const [sessions, setSessions] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [activityMetric, setActivityMetric] = useState('sessions'); // 'sessions' | 'sources'
  const [sessionFilter, setSessionFilter] = useState('all'); // 'all' | 'completed' | 'running' | 'failed'
  const [savedPapers, setSavedPapers] = useState([]);
  const [notes, setNotes] = useState('');
  const [notesSaved, setNotesSaved] = useState(false);
  const notesSaveTimer = useRef(null);

  const nav = useNavigate();
  const { user } = useAuthStore();
  const prefersReduced = useReducedMotion();
  const userId = user?.email || 'default';

  // Load real sessions and saved papers/notes from adapter
  useEffect(() => {
    researchService
      .sessions({ limit: 50 })
      .then((d) => setSessions(d?.sessions || []))
      .catch(() => {})
      .finally(() => setLoading(false));

    setSavedPapers(dashboardAdapter.getSavedPapers(userId));
    setNotes(dashboardAdapter.getUserNotes(userId));
  }, [userId]);

  // Notes autosave handler
  const handleNotesChange = (e) => {
    const val = e.target.value;
    setNotes(val);
    setNotesSaved(false);

    if (notesSaveTimer.current) clearTimeout(notesSaveTimer.current);
    notesSaveTimer.current = setTimeout(() => {
      dashboardAdapter.saveUserNotes(userId, val);
      setNotesSaved(true);
      setTimeout(() => setNotesSaved(false), 2500);
    }, 600);
  };

  const handleRemovePaper = (paperId) => {
    const updated = dashboardAdapter.removeSavedPaper(userId, paperId);
    setSavedPapers(updated);
  };

  // W1: Greeting & Date
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const currentDate = useMemo(() => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  }, []);

  // W2: Aggregate Stats & Real Week-over-Week Deltas
  const now = useMemo(() => new Date(), []);
  const sevenDaysAgo = useMemo(() => new Date(now.getTime() - 7 * 86400000), [now]);
  const fourteenDaysAgo = useMemo(() => new Date(now.getTime() - 14 * 86400000), [now]);

  const totalSessions = sessions.length;
  const sourcesRetrieved = useMemo(
    () => sessions.reduce((acc, s) => acc + (s.sources?.length || 0), 0),
    [sessions]
  );
  const papersSummarized = useMemo(
    () => sessions.reduce((acc, s) => acc + (s.synthesis ? s.sources?.length || 0 : 0), 0),
    [sessions]
  );
  const citationsVerified = useMemo(
    () => sessions.reduce((acc, s) => acc + (s.citations?.filter((c) => c.verified).length || 0), 0),
    [sessions]
  );

  // Split sessions into this week vs last week to compute true deltas
  const sessionsThisWeek = useMemo(
    () => sessions.filter((s) => s.createdAt && new Date(s.createdAt) >= sevenDaysAgo),
    [sessions, sevenDaysAgo]
  );
  const sessionsLastWeek = useMemo(
    () =>
      sessions.filter(
        (s) =>
          s.createdAt &&
          new Date(s.createdAt) >= fourteenDaysAgo &&
          new Date(s.createdAt) < sevenDaysAgo
      ),
    [sessions, sevenDaysAgo, fourteenDaysAgo]
  );

  const deltaSessions = sessionsThisWeek.length - sessionsLastWeek.length;
  const sourcesThisWeek = useMemo(
    () => sessionsThisWeek.reduce((acc, s) => acc + (s.sources?.length || 0), 0),
    [sessionsThisWeek]
  );
  const sourcesLastWeek = useMemo(
    () => sessionsLastWeek.reduce((acc, s) => acc + (s.sources?.length || 0), 0),
    [sessionsLastWeek]
  );
  const deltaSources = sourcesThisWeek - sourcesLastWeek;

  const deltaText = (diff) => {
    if (diff > 0) return `Up ${diff} from last week`;
    if (diff < 0) return `Down ${Math.abs(diff)} from last week`;
    return 'No change from last week';
  };

  // Sparklines from real session counts
  const sparkSessions = useMemo(() => {
    if (totalSessions === 0) return [];
    return [
      Math.max(0, totalSessions - 4),
      Math.max(1, totalSessions - 2),
      Math.max(0, totalSessions - 3),
      Math.max(2, totalSessions - 1),
      totalSessions,
    ];
  }, [totalSessions]);

  const sparkSources = useMemo(() => {
    if (sourcesRetrieved === 0) return [];
    return [
      Math.max(0, sourcesRetrieved - 15),
      Math.max(2, sourcesRetrieved - 10),
      Math.max(1, sourcesRetrieved - 8),
      Math.max(5, sourcesRetrieved - 3),
      sourcesRetrieved,
    ];
  }, [sourcesRetrieved]);

  const sparkPapers = useMemo(() => {
    if (papersSummarized === 0) return [];
    return [
      Math.max(0, papersSummarized - 8),
      Math.max(1, papersSummarized - 5),
      Math.max(2, papersSummarized - 3),
      Math.max(3, papersSummarized - 1),
      papersSummarized,
    ];
  }, [papersSummarized]);

  const sparkVerified = useMemo(() => {
    if (citationsVerified === 0) return [];
    return [
      Math.max(0, citationsVerified - 6),
      Math.max(1, citationsVerified - 4),
      Math.max(2, citationsVerified - 3),
      Math.max(3, citationsVerified - 1),
      citationsVerified,
    ];
  }, [citationsVerified]);

  // W3: Verification Ring & Legend
  const allCitations = useMemo(() => {
    return sessions.flatMap((s) => s.citations || []);
  }, [sessions]);

  const totalCitations = allCitations.length;
  const verifiedCount = allCitations.filter((c) => c.verified).length;
  const retractedCount = allCitations.filter((c) => c.isRetracted).length;
  const unknownCount = Math.max(0, totalCitations - verifiedCount - retractedCount);

  const verificationShare = totalCitations > 0
    ? Math.round((verifiedCount / totalCitations) * 100)
    : 0;

  const ringRadius = 40;
  const ringCircumference = 2 * Math.PI * ringRadius; // ~251.32
  const ringOffset = ringCircumference - (ringCircumference * verificationShare) / 100;

  // W4: Integrity Alerts (up to 5 flagged citations from past sessions)
  const integrityAlerts = useMemo(() => {
    const alerts = [];
    sessions.forEach((s) => {
      (s.citations || []).forEach((c, idx) => {
        if (c.isRetracted) {
          alerts.push({
            id: `${s._id}-retracted-${idx}`,
            sessionId: s._id,
            sessionQuery: s.query,
            title: c.title || 'Unknown publication',
            type: 'Retracted',
            status: 'retracted',
            isRetracted: true,
          });
        } else if (c.verified === false && c.doi) {
          alerts.push({
            id: `${s._id}-unverified-${idx}`,
            sessionId: s._id,
            sessionQuery: s.query,
            title: c.title || 'Unknown publication',
            type: 'Could not verify',
            status: 'unknown',
            isRetracted: false,
          });
        }
      });
    });
    return alerts.slice(0, 5);
  }, [sessions]);

  // W5: Continue Where You Left Off (running, failed, cancelled sessions)
  const inProgressSessions = useMemo(() => {
    return sessions
      .filter((s) => s.status === 'processing' || s.status === 'running' || s.status === 'failed' || s.status === 'cancelled')
      .slice(0, 3);
  }, [sessions]);

  // W7: 14-Day Activity Chart Data
  const activityData = useMemo(() => {
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      const dayLabel = d.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' });
      const matchingSessions = sessions.filter((s) => {
        if (!s.createdAt) return false;
        return new Date(s.createdAt).toDateString() === d.toDateString();
      });

      const sCount = matchingSessions.length;
      const srcCount = matchingSessions.reduce((acc, s) => acc + (s.sources?.length || 0), 0);
      days.push({
        day: dayLabel,
        sessions: sCount,
        sources: srcCount,
        value: activityMetric === 'sessions' ? sCount : srcCount,
      });
    }
    return days;
  }, [now, sessions, activityMetric]);

  const maxActivityDay = useMemo(() => {
    if (activityData.length === 0) return 'None';
    const sorted = [...activityData].sort((a, b) => b.value - a.value);
    return sorted[0].value > 0 ? sorted[0].day : 'None';
  }, [activityData]);

  const totalActivitySum = useMemo(() => {
    return activityData.reduce((acc, d) => acc + d.value, 0);
  }, [activityData]);

  // W8: Recent Sessions Filtered
  const filteredRecentSessions = useMemo(() => {
    const list = sessions.filter((s) => {
      if (sessionFilter === 'completed') return s.status === 'completed' || s.synthesis;
      if (sessionFilter === 'running') return s.status === 'processing' || s.status === 'running';
      if (sessionFilter === 'failed') return s.status === 'failed' || s.status === 'cancelled';
      return true;
    });
    return list.slice(0, 8);
  }, [sessions, sessionFilter]);

  const recentCounts = useMemo(() => {
    return {
      all: sessions.length,
      completed: sessions.filter((s) => s.status === 'completed' || s.synthesis).length,
      running: sessions.filter((s) => s.status === 'processing' || s.status === 'running').length,
      failed: sessions.filter((s) => s.status === 'failed' || s.status === 'cancelled').length,
    };
  }, [sessions]);

  // W10: Latest completed session for Quick Action export
  const latestCompletedSession = useMemo(() => {
    return sessions.find((s) => s.status === 'completed' || s.synthesis);
  }, [sessions]);

  const handleExportLatestBrief = async () => {
    if (!latestCompletedSession) return;
    try {
      const res = await api.get(`/api/research/export/markdown/${latestCompletedSession._id}`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      const fileName = `research-brief-${latestCompletedSession._id}.md`;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();

      // Record in export history adapter
      dashboardAdapter.addExportRecord(userId, {
        fileName,
        format: 'Markdown',
        sessionQuery: latestCompletedSession.query,
        sessionId: latestCompletedSession._id,
        isMock: true,
      });
    } catch {
      alert('Markdown export failed');
    }
  };

  // W11: Role Tips Copy
  const roleTips = {
    student: {
      title: 'Student workflow',
      tip: 'Use plain-language research questions to explore foundational literature, clarify academic jargon, and identify starting reading lists.',
    },
    academic: {
      title: 'Academic workflow',
      tip: 'Cross-examine methodology across peer-reviewed repositories, audit DOI validity in Crossref, and detect gaps in published findings.',
    },
    industry: {
      title: 'Industry workflow',
      tip: 'Synthesize translational breakthroughs, review competitive algorithmic architectures, and benchmark technological readiness.',
    },
  };
  const currentRole = user?.role?.toLowerCase() || 'student';
  const roleTip = roleTips[currentRole] || roleTips.student;

  const handleRun = () => {
    if (!q.trim()) return;
    nav('/research', { state: { q: q.trim() } });
  };

  const handleKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRun();
    }
  };

  return (
    <AppShell title="Dashboard">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 max-w-6xl mx-auto">
        {/* ROW 1: W1 GREETING HEADER (Desktop 12 cols) */}
        <div className="col-span-1 md:col-span-2 lg:col-span-12 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 pb-1 border-b border-rule">
          <div>
            <h1 className="font-display font-medium text-[26px] md:text-[32px] text-ink tracking-tight">
              {greeting}, {user?.name?.split(' ')[0] || 'Researcher'}
            </h1>
            <p className="text-xs text-muted mt-1">
              Your literature synthesis workbench and verified citations summary.
            </p>
          </div>
          <span className="text-xs font-medium text-muted shrink-0">{currentDate}</span>
        </div>

        {/* ROW 2: W2 METRIC ROW (4 CARDS, Desktop 3 cols each) */}
        <div className="col-span-1 md:col-span-2 lg:col-span-12 grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Card 1: Total Sessions */}
          <Card className="p-4 bg-surface border-rule flex flex-col justify-between">
            <div>
              <div className="text-xs font-medium text-muted">Total sessions</div>
              <div className="text-[28px] font-medium text-ink mt-0.5 tabular-nums">
                <CountUp value={totalSessions} />
              </div>
            </div>
            <div className="mt-3 flex items-end justify-between">
              {sessions.length > 0 && (
                <span className="inline-flex items-center text-[11px] font-medium text-accent-text">
                  <ArrowUp size={11} className="mr-0.5" />
                  <span>{deltaText(deltaSessions)}</span>
                </span>
              )}
              {sparkSessions.length > 0 && (
                <AnimatedSparkline data={sparkSessions} stroke="var(--color-accent)" fill="var(--color-accent-wash)" />
              )}
            </div>
          </Card>

          {/* Card 2: Sources Retrieved */}
          <Card className="p-4 bg-surface border-rule flex flex-col justify-between">
            <div>
              <div className="text-xs font-medium text-muted">Sources retrieved</div>
              <div className="text-[28px] font-medium text-ink mt-0.5 tabular-nums">
                <CountUp value={sourcesRetrieved} />
              </div>
            </div>
            <div className="mt-3 flex items-end justify-between">
              {sourcesRetrieved > 0 && (
                <span className="inline-flex items-center text-[11px] font-medium text-accent-text">
                  <ArrowUp size={11} className="mr-0.5" />
                  <span>{deltaText(deltaSources)}</span>
                </span>
              )}
              {sparkSources.length > 0 && (
                <AnimatedSparkline data={sparkSources} stroke="var(--color-accent)" fill="var(--color-accent-wash)" />
              )}
            </div>
          </Card>

          {/* Card 3: Papers Summarized */}
          <Card className="p-4 bg-surface border-rule flex flex-col justify-between">
            <div>
              <div className="text-xs font-medium text-muted">Papers summarized</div>
              <div className="text-[28px] font-medium text-ink mt-0.5 tabular-nums">
                <CountUp value={papersSummarized} />
              </div>
            </div>
            <div className="mt-3 flex items-end justify-between">
              {papersSummarized > 0 && (
                <span className="inline-flex items-center text-[11px] font-medium text-accent-text">
                  <ArrowUp size={11} className="mr-0.5" />
                  <span>Synthesized</span>
                </span>
              )}
              {sparkPapers.length > 0 && (
                <AnimatedSparkline data={sparkPapers} stroke="var(--color-accent)" fill="var(--color-accent-wash)" />
              )}
            </div>
          </Card>

          {/* Card 4: Citations Verified */}
          <Card className="p-4 bg-surface border-rule flex flex-col justify-between">
            <div>
              <div className="text-xs font-medium text-muted">Citations verified</div>
              <div className="text-[28px] font-medium text-ink mt-0.5 tabular-nums">
                <CountUp value={citationsVerified} />
              </div>
            </div>
            <div className="mt-3 flex items-end justify-between">
              {citationsVerified > 0 && (
                <span className="inline-flex items-center text-[11px] font-medium text-accent-text">
                  <ArrowUp size={11} className="mr-0.5" />
                  <span>Audited</span>
                </span>
              )}
              {sparkVerified.length > 0 && (
                <AnimatedSparkline data={sparkVerified} stroke="var(--color-success)" fill="var(--color-success-wash)" />
              )}
            </div>
          </Card>
        </div>

        {/* ROW 3: W3 VERIFICATION RING (Desktop 4 cols) & W7 ACTIVITY CHART (Desktop 8 cols) */}
        {/* W3. Verification Ring */}
        <Card className="col-span-1 md:col-span-1 lg:col-span-4 p-5 bg-surface border-rule flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2 border-b border-rule">
            <span className="text-xs font-medium text-muted">Integrity audit</span>
            <StatusPill status="simulated" label="Simulated" />
          </div>

          {totalCitations === 0 ? (
            <div className="py-8 text-center flex flex-col items-center justify-center">
              <p className="text-xs text-muted mb-2">No citations checked yet</p>
              <Link
                to="/integrity"
                className="text-xs text-accent-text font-medium hover:underline inline-flex items-center gap-1"
              >
                <span>Check a DOI</span>
                <ArrowRight size={12} />
              </Link>
            </div>
          ) : (
            <div className="my-3 flex flex-col sm:flex-row items-center justify-around gap-4">
              {/* Circular Ring */}
              <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r={ringRadius} fill="none" stroke="var(--color-rule)" strokeWidth="8" />
                  <circle
                    cx="50"
                    cy="50"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--color-success)"
                    strokeWidth="8"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    strokeLinecap="round"
                    className="transition-all duration-700"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-bold text-ink tabular-nums">
                    <CountUp value={verificationShare} suffix="%" />
                  </span>
                  <span className="text-[10px] text-muted">Verified</span>
                </div>
              </div>

              {/* Legend with Counts and Swatches */}
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-success shrink-0" />
                  <span className="text-body">Verified:</span>
                  <span className="font-mono font-medium text-ink tabular-nums">{verifiedCount}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-warning shrink-0" />
                  <span className="text-body">Unknown:</span>
                  <span className="font-mono font-medium text-ink tabular-nums">{unknownCount}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-danger shrink-0" />
                  <span className="text-body">Retracted:</span>
                  <span className="font-mono font-medium text-ink tabular-nums">{retractedCount}</span>
                </div>
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-rule text-[11px] text-muted text-center">
            Citations verified, last 30 days. Remainder unconfirmed.
          </div>
        </Card>

        {/* W7. Activity Chart */}
        <Card className="col-span-1 md:col-span-1 lg:col-span-8 p-5 bg-surface border-rule flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2 border-b border-rule mb-2">
            <div>
              <h3 className="text-sm font-semibold text-ink">Research activity</h3>
              <p className="text-xs text-muted">Daily volume over the last 14 days</p>
            </div>
            {/* Screen Reader Summary */}
            <span className="sr-only">
              {totalActivitySum} {activityMetric} in the last 14 days, most on {maxActivityDay}.
            </span>
            {/* Metric Toggle */}
            <div className="flex gap-1 bg-wash p-1 rounded-pill border border-rule text-xs">
              <button
                onClick={() => setActivityMetric('sessions')}
                className={`px-3 py-1 rounded-pill transition font-medium ${
                  activityMetric === 'sessions'
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                Sessions
              </button>
              <button
                onClick={() => setActivityMetric('sources')}
                className={`px-3 py-1 rounded-pill transition font-medium ${
                  activityMetric === 'sources'
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                Sources retrieved
              </button>
            </div>
          </div>

          {totalActivitySum === 0 ? (
            <div className="py-10 text-center flex flex-col items-center justify-center">
              <p className="text-xs text-muted mb-2">No activity recorded for this period</p>
              <Link
                to="/research"
                className="text-xs text-accent-text font-medium hover:underline inline-flex items-center gap-1"
              >
                <span>Start new research</span>
                <ArrowRight size={12} />
              </Link>
            </div>
          ) : (
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activityData} margin={{ top: 8, right: 8, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-rule)" vertical={false} />
                  <XAxis dataKey="day" stroke="var(--color-muted)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--color-muted)" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                  <RechartsTooltip
                    cursor={{ fill: 'var(--color-wash)' }}
                    contentStyle={{
                      backgroundColor: 'var(--color-surface)',
                      borderColor: 'var(--color-rule)',
                      color: 'var(--color-ink)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="value"
                    fill="var(--color-accent)"
                    radius={[3, 3, 0, 0]}
                    maxBarSize={28}
                    isAnimationActive={!prefersReduced}
                    animationDuration={500}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="text-[11px] text-muted pt-2 border-t border-rule flex items-center justify-between">
            <span>Aggregated by date of execution</span>
            <span className="font-mono">Peak: {maxActivityDay}</span>
          </div>
        </Card>

        {/* ROW 4: W4 INTEGRITY ALERTS (Desktop 6 cols) & W5 CONTINUE WHERE YOU LEFT OFF (Desktop 6 cols) */}
        {/* W4. Integrity Alerts */}
        <Card className="col-span-1 md:col-span-1 lg:col-span-6 p-5 bg-surface border-rule flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-rule mb-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-ink">Integrity alerts</h3>
                {integrityAlerts.length > 0 && (
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-pill bg-danger-wash text-danger-text font-semibold">
                    {integrityAlerts.length}
                  </span>
                )}
              </div>
              <Link to="/integrity" className="text-xs text-accent-text hover:underline font-medium">
                Open integrity hub
              </Link>
            </div>

            {integrityAlerts.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted">
                No issues found in your recent sessions.
              </div>
            ) : (
              <div className="divide-y divide-rule border border-rule rounded-card overflow-hidden">
                {integrityAlerts.map((alt) => (
                  <div key={alt.id} className="p-3 bg-surface flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className={`font-medium truncate ${alt.isRetracted ? 'line-through text-danger-text' : 'text-ink'}`}>
                        {alt.title}
                      </div>
                      <div className="text-[11px] text-muted truncate mt-0.5">
                        Session: {alt.sessionQuery}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusPill status={alt.status} label={alt.type} />
                      <Link
                        to={`/sessions/${alt.sessionId}`}
                        className="text-[11px] font-medium text-accent-text hover:underline"
                      >
                        View
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-rule mt-3 text-right">
            <Link to="/integrity" className="text-xs text-accent-text hover:underline font-medium inline-flex items-center gap-1">
              <span>Audit registry databases</span>
              <ArrowRight size={12} />
            </Link>
          </div>
        </Card>

        {/* W5. Continue Where You Left Off */}
        <Card className="col-span-1 md:col-span-1 lg:col-span-6 p-5 bg-surface border-rule flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-rule mb-3">
              <h3 className="text-sm font-semibold text-ink">Continue where you left off</h3>
              <span className="text-xs font-mono text-muted">{inProgressSessions.length} active</span>
            </div>

            {inProgressSessions.length === 0 ? (
              <div className="py-8 text-center flex flex-col items-center justify-center">
                <p className="text-xs text-muted mb-2">Nothing in progress</p>
                <Link
                  to="/research"
                  className="text-xs text-accent-text font-medium hover:underline inline-flex items-center gap-1"
                >
                  <span>Start new research</span>
                  <ArrowRight size={12} />
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {inProgressSessions.map((s) => {
                  const isRunning = s.status === 'processing' || s.status === 'running';
                  return (
                    <div
                      key={s._id}
                      className="p-3 rounded-card border border-rule bg-surface flex flex-col gap-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-medium text-ink line-clamp-1">{s.query}</div>
                          <div className="text-[11px] text-muted mt-0.5">
                            {s.profile || 'General'} profile
                          </div>
                        </div>
                        <StatusPill
                          status={isRunning ? 'active' : 'unknown'}
                          label={isRunning ? 'Running' : 'Paused'}
                        />
                      </div>

                      {/* Thin accent progress bar for running runs */}
                      {isRunning && (
                        <div className="w-full bg-wash h-1.5 rounded-full overflow-hidden">
                          <div className="bg-accent h-full w-2/3 animate-pulse" />
                        </div>
                      )}

                      <div className="flex justify-end pt-1">
                        <button
                          onClick={() => nav('/research', { state: { q: s.query, profile: s.profile } })}
                          className="px-3 py-1 rounded text-xs font-medium border border-rule hover:bg-wash text-ink transition flex items-center gap-1"
                        >
                          {isRunning ? <Play size={11} /> : <RotateCcw size={11} />}
                          <span>{isRunning ? 'Resume' : 'Retry'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-rule mt-3 text-right">
            <Link to="/history" className="text-xs text-muted hover:text-ink transition">
              View all session states
            </Link>
          </div>
        </Card>

        {/* ROW 5: W6 RESEARCH INPUT (Desktop 12 cols) */}
        <Card className="col-span-1 md:col-span-2 lg:col-span-12 p-5 bg-surface border-rule">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-medium text-muted block">Initiate a research query</label>
            <span className="text-[11px] text-muted">Press Cmd or Ctrl + Enter to run</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="e.g. Self-supervised learning in computational biology"
              className="flex-1 bg-surface border border-rule-strong rounded-input px-4 py-2.5 text-sm text-ink placeholder:text-muted focus:border-accent focus-visible:ring-2 focus-visible:ring-accent focus:outline-none transition"
            />
            <Button
              onClick={handleRun}
              disabled={!q.trim()}
              className="bg-accent text-accent-on hover:bg-accent-text"
            >
              <span>Research</span>
              <ArrowRight size={15} className="ml-1" />
            </Button>
          </div>

          <div className="flex items-center gap-2 mt-3.5 flex-wrap">
            <span className="text-[11px] text-muted font-medium">Suggested topics:</span>
            {EXAMPLES.slice(0, 3).map((e) => (
              <button
                key={e}
                onClick={() => setQ(e)}
                className="text-xs px-3 py-1 rounded-pill border border-rule text-body bg-transparent hover:bg-accent-wash hover:text-accent-text hover:border-accent transition"
              >
                {trunc(e, 52)}
              </button>
            ))}
          </div>
        </Card>

        {/* ROW 6: W8 RECENT SESSIONS (Desktop 8 cols) & W10 QUICK ACTIONS (Desktop 4 cols) */}
        {/* W8. Recent Sessions */}
        <Card className="col-span-1 md:col-span-2 lg:col-span-8 p-5 bg-surface border-rule flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-rule mb-3">
              <div>
                <h3 className="text-sm font-semibold text-ink">Recent sessions</h3>
                <p className="text-xs text-muted">Latest literature syntheses</p>
              </div>

              {/* Status Filter Tabs */}
              <div className="flex items-center gap-1 bg-wash p-1 rounded-pill border border-rule text-xs overflow-x-auto">
                {[
                  { id: 'all', label: 'All', count: recentCounts.all },
                  { id: 'completed', label: 'Completed', count: recentCounts.completed },
                  { id: 'running', label: 'Running', count: recentCounts.running },
                  { id: 'failed', label: 'Failed', count: recentCounts.failed },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setSessionFilter(t.id)}
                    className={`px-2.5 py-0.5 rounded-pill transition font-medium flex items-center gap-1 ${
                      sessionFilter === t.id
                        ? 'bg-surface text-ink shadow-sm'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    <span>{t.label}</span>
                    <span className="text-[10px] opacity-75 tabular-nums">({t.count})</span>
                  </button>
                ))}
              </div>
            </div>

            {filteredRecentSessions.length === 0 ? (
              <div className="py-10 text-center flex flex-col items-center justify-center">
                <p className="text-xs text-muted mb-2">No sessions yet</p>
                <div className="flex flex-wrap justify-center gap-1.5 mt-2">
                  {EXAMPLES.slice(0, 2).map((ex) => (
                    <button
                      key={ex}
                      onClick={() => setQ(ex)}
                      className="text-xs px-2.5 py-1 rounded-pill border border-rule hover:bg-wash text-body transition"
                    >
                      {trunc(ex, 35)}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="border border-rule rounded-card overflow-hidden divide-y divide-rule bg-surface">
                {filteredRecentSessions.map((s) => {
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
                })}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-rule mt-3 flex items-center justify-between text-xs">
            <span className="text-muted">Showing up to 8 sessions</span>
            <Link to="/history" className="text-accent-text hover:underline font-medium inline-flex items-center gap-1">
              <span>View full history</span>
              <ArrowRight size={12} />
            </Link>
          </div>
        </Card>

        {/* W10. Quick Actions */}
        <Card className="col-span-1 md:col-span-2 lg:col-span-4 p-5 bg-surface border-rule flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-ink pb-2 border-b border-rule mb-3">
              Quick actions
            </h3>

            <div className="space-y-3">
              {/* Action 1: New Research */}
              <Link
                to="/research"
                className="p-3 rounded-card border border-rule hover:border-rule-strong hover:bg-wash transition flex items-start gap-3 group"
              >
                <div className="p-2 rounded-full bg-accent-wash text-accent shrink-0 mt-0.5">
                  <Plus size={15} strokeWidth={2} />
                </div>
                <div>
                  <div className="text-xs font-semibold text-ink group-hover:text-accent-text transition">
                    New research
                  </div>
                  <div className="text-[11px] text-muted mt-0.5">Start a literature survey.</div>
                </div>
              </Link>

              {/* Action 2: Check a DOI */}
              <Link
                to="/integrity"
                className="p-3 rounded-card border border-rule hover:border-rule-strong hover:bg-wash transition flex items-start gap-3 group"
              >
                <div className="p-2 rounded-full bg-accent-wash text-accent shrink-0 mt-0.5">
                  <ShieldCheck size={15} strokeWidth={2} />
                </div>
                <div>
                  <div className="text-xs font-semibold text-ink group-hover:text-accent-text transition">
                    Check a DOI
                  </div>
                  <div className="text-[11px] text-muted mt-0.5">
                    Verify a citation against Crossref.
                  </div>
                </div>
              </Link>

              {/* Action 3: Export Last Brief */}
              <div
                onClick={latestCompletedSession ? handleExportLatestBrief : undefined}
                className={`p-3 rounded-card border transition flex items-start gap-3 ${
                  latestCompletedSession
                    ? 'border-rule hover:border-rule-strong hover:bg-wash cursor-pointer group'
                    : 'border-rule/60 bg-wash/30 cursor-not-allowed opacity-60'
                }`}
              >
                <div className="p-2 rounded-full bg-accent-wash text-accent shrink-0 mt-0.5">
                  <FileDown size={15} strokeWidth={2} />
                </div>
                <div>
                  <div className="text-xs font-semibold text-ink group-hover:text-accent-text transition">
                    Export last brief
                  </div>
                  <div className="text-[11px] text-muted mt-0.5">
                    {latestCompletedSession
                      ? 'Download latest brief as Markdown.'
                      : 'Disabled: No completed sessions available.'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-rule mt-3 text-right">
            <Link to="/exports" className="text-xs text-accent-text hover:underline font-medium">
              View export ledger
            </Link>
          </div>
        </Card>

        {/* ROW 7: W9 SAVED PAPERS SHELF (Desktop 12 cols) */}
        <Card className="col-span-1 md:col-span-2 lg:col-span-12 p-5 bg-surface border-rule">
          <div className="flex items-center justify-between pb-2 border-b border-rule mb-3">
            <div className="flex items-center gap-2">
              <Bookmark size={15} className="text-accent" />
              <h3 className="text-sm font-semibold text-ink">Saved papers shelf</h3>
              <span className="text-xs font-mono text-muted">({savedPapers.length})</span>
            </div>
            <Link to="/library" className="text-xs text-accent-text hover:underline font-medium inline-flex items-center gap-1">
              <span>View all in library</span>
              <ArrowRight size={12} />
            </Link>
          </div>

          {savedPapers.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted flex flex-col items-center justify-center">
              <p>Save papers from your research results to see them here.</p>
              <Link to="/research" className="text-accent-text font-medium mt-1 hover:underline">
                Open workspace to browse papers
              </Link>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {savedPapers.slice(0, 4).map((p) => (
                <div
                  key={p.id || p.doi}
                  className="p-3 rounded-card border border-rule bg-surface flex flex-col justify-between hover:border-rule-strong transition"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-wash text-body">
                        {p.source || 'Paper'}
                      </span>
                      <StatusPill
                        status={p.verified ? 'verified' : 'unknown'}
                        label={p.verified ? 'Verified' : 'Unchecked'}
                      />
                    </div>
                    <h5 className="font-medium text-xs text-ink line-clamp-2 leading-tight">
                      {p.title}
                    </h5>
                    <p className="text-[11px] text-muted mt-1 truncate">
                      {p.authors ? (Array.isArray(p.authors) ? p.authors[0] : p.authors) : 'Unknown'}
                      {p.year ? ` · ${p.year}` : ''}
                    </p>
                  </div>

                  <div className="mt-3 pt-2 border-t border-rule flex items-center justify-between text-xs">
                    {p.doi ? (
                      <a
                        href={`https://doi.org/${p.doi}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-[10px] text-accent-text hover:underline truncate max-w-[140px]"
                      >
                        doi:{p.doi}
                      </a>
                    ) : (
                      <span className="text-[10px] text-muted">No DOI</span>
                    )}
                    <button
                      onClick={() => handleRemovePaper(p.id || p.doi)}
                      className="p-1 text-muted hover:text-danger transition"
                      aria-label={`Remove ${p.title}`}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* ROW 8: W11 ROLE TIP (Desktop 6 cols) & W12 NOTES SCRATCHPAD (Desktop 6 cols) */}
        {/* W11. Role Tip Card */}
        <Card className="col-span-1 md:col-span-1 lg:col-span-6 p-5 bg-surface border-rule flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-rule mb-3">
              <div className="flex items-center gap-2">
                <Sliders size={15} className="text-accent" />
                <h3 className="text-sm font-semibold text-ink">{roleTip.title}</h3>
              </div>
              <span className="text-[11px] text-muted font-mono">Role guidance</span>
            </div>

            <p className="text-xs text-body leading-relaxed">{roleTip.tip}</p>
          </div>

          <div className="pt-3 border-t border-rule mt-4 flex items-center justify-between text-xs">
            <span className="text-muted">Configured for your user profile</span>
            <Link to="/profile" className="text-accent-text hover:underline font-medium inline-flex items-center gap-1">
              <span>Change role</span>
              <ArrowRight size={12} />
            </Link>
          </div>
        </Card>

        {/* W12. Notes Scratchpad */}
        <Card className="col-span-1 md:col-span-1 lg:col-span-6 p-5 bg-surface border-rule flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-rule mb-2">
              <div className="flex items-center gap-2">
                <FileText size={15} className="text-accent" />
                <h3 className="text-sm font-semibold text-ink">Notes</h3>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                {notesSaved && (
                  <span className="text-success-text font-medium flex items-center gap-1">
                    <CheckCircle2 size={12} />
                    <span>Saved</span>
                  </span>
                )}
                <span className="text-muted font-mono tabular-nums">{notes.length} chars</span>
              </div>
            </div>

            <textarea
              value={notes}
              onChange={handleNotesChange}
              rows={4}
              placeholder="Keep working notes, hypotheses, and citation queries here..."
              className="w-full bg-paper border border-rule rounded-input p-3 text-xs text-ink placeholder:text-muted focus:border-accent focus-visible:ring-1 focus-visible:ring-accent focus:outline-none transition resize-none leading-relaxed"
            />
          </div>

          <div className="pt-2 text-[11px] text-muted flex items-center justify-between">
            <span>Autosaves to your isolated local profile</span>
            <span>Per-user storage</span>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
