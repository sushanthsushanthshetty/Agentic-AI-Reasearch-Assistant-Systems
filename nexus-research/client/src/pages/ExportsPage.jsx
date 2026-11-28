import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileDown, ArrowRight, ExternalLink } from 'lucide-react';
import { AppShell } from '../components/layout/shell';
import { Card, Button } from '../components/ui/kit';
import { StatusPill } from '../components/ui/StatusPill';
import { LedgerRow } from '../components/ui/LedgerRow';
import { useAuthStore } from '../store/authStore';
import { dashboardAdapter } from '../services/dashboardData';

export default function ExportsPage() {
  const { user } = useAuthStore();
  const userId = user?.email || 'default';
  const [exportsList, setExportsList] = useState([]);

  useEffect(() => {
    setExportsList(dashboardAdapter.getExportHistory(userId));
  }, [userId]);

  return (
    <AppShell title="Exports">
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 pb-1 border-b border-rule">
          <div>
            <h1 className="font-display font-medium text-2xl md:text-3xl text-ink tracking-tight">
              Generated exports
            </h1>
            <p className="text-xs text-muted mt-1">
              Download records of your literature briefs in Markdown and BibTeX formats.
            </p>
          </div>
          <span className="text-xs font-mono text-muted shrink-0">
            {exportsList.length} recorded
          </span>
        </div>

        {exportsList.length === 0 ? (
          <Card className="p-12 text-center bg-surface border-rule flex flex-col items-center justify-center min-h-[320px]">
            <div className="w-12 h-12 rounded-full bg-accent-wash text-accent flex items-center justify-center mb-3">
              <FileDown size={20} strokeWidth={1.75} />
            </div>
            <h3 className="font-display font-medium text-xl text-ink">
              No exports yet
            </h3>
            <p className="text-xs text-muted mt-1 max-w-sm leading-relaxed">
              Complete a literature synthesis session in the research workspace to download formatted briefs and reference lists.
            </p>
            <div className="mt-5">
              <Link to="/research">
                <Button>
                  Open research workspace <ArrowRight size={14} className="ml-1.5" />
                </Button>
              </Link>
            </div>
          </Card>
        ) : (
          <div className="border border-rule rounded-card overflow-hidden divide-y divide-rule bg-surface shadow-sm">
            {exportsList.map((exp) => (
              <LedgerRow
                key={exp.id}
                title={exp.fileName}
                meta={`${exp.format} · ${exp.sessionQuery} · ${exp.date}`}
                tag={exp.format}
                status={
                  <div className="flex items-center gap-1.5">
                    {exp.isMock && <StatusPill status="simulated" label="Simulated" />}
                    <StatusPill status="completed" label="Downloaded" />
                  </div>
                }
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
