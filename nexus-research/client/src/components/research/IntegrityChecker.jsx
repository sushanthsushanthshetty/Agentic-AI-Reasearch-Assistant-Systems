import { useState } from 'react';
import { Card, Button, Input } from '../ui/kit';
import { researchService } from '../../services/research.service';
export function IntegrityChecker() {
  const [doi, setDoi] = useState('');
  const [res, setRes] = useState(null);
  const check = async () => { setRes(await researchService.verifyDoi(doi)); };
  return (
    <Card className="p-4">
      <div className="flex gap-2">
        <input value={doi} onChange={(e) => setDoi(e.target.value)} placeholder="Enter DOI" className="flex-1 bg-surface-overlay border border-surface-border rounded-md px-3 py-2 text-sm" />
        <Button onClick={check}>Verify</Button>
      </div>
      {res && <pre className="text-xs mt-2 text-ink-muted">{JSON.stringify(res, null, 2)}</pre>}
    </Card>
  );
}
export default IntegrityChecker;
