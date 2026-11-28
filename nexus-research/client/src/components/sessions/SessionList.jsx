import { SessionCard } from './SessionCard';

export function SessionList({ sessions, onOpen }) {
  if (!sessions.length) {
    return (
      <div className="border border-dashed border-rule rounded-card p-10 text-center text-xs text-muted">
        No sessions yet.
      </div>
    );
  }
  return (
    <div className="grid md:grid-cols-2 gap-4">
      {sessions.map((s) => (
        <SessionCard key={s._id} session={s} onOpen={() => onOpen && onOpen(s)} />
      ))}
    </div>
  );
}
export default SessionList;
