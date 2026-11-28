import { Card } from '../ui/kit';
import { StatusPill } from '../ui/StatusPill';
import { trunc } from '../../utils/constants';

export function SessionCard({ session, onOpen }) {
  const isCompleted = session.status === 'completed';
  return (
    <Card className="p-4 hover:border-rule-strong transition cursor-pointer" onClick={onOpen}>
      <div className="text-sm font-medium text-ink leading-snug">{trunc(session.query, 90)}</div>
      <div className="flex items-center gap-2 mt-3">
        <StatusPill status="neutral" label={session.profile || 'student'} />
        <StatusPill
          status={isCompleted ? 'verified' : session.status === 'failed' ? 'retracted' : 'unknown'}
          label={isCompleted ? 'Completed' : session.status === 'failed' ? 'Failed' : 'Processing'}
        />
        <span className="text-xs text-muted ml-auto">
          {session.sources?.length || 0} sources
        </span>
      </div>
    </Card>
  );
}
export default SessionCard;
