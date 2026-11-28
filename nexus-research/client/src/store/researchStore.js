import { create } from 'zustand';
export const STEPS = ['Query Interpreted','Planning subtasks','Retrieving sources','Extracting knowledge','Applying profile context','Verifying citations','Synthesizing output'];
export const useResearchStore = create((set) => ({
  sessionId: null, query: '', profile: 'student', steps: STEPS.map((label) => ({ label, status: 'pending' })),
  plan: [], sources: [], synthesis: null, citations: [], isMock: false, status: 'idle', error: null,
  set: (p) => set(p),
  reset: () => set({ sessionId: null, steps: STEPS.map((label) => ({ label, status: 'pending' })), plan: [], sources: [], synthesis: null, citations: [], isMock: false, status: 'idle', error: null }),
  applyEvent: (ev) => set((s) => {
    const steps = [...s.steps];
    if (ev.step >= 1 && ev.step <= 7) {
      for (let i = 0; i < ev.step - 1; i++) steps[i] = { ...steps[i], status: 'completed' };
      if (ev.status === 'completed') steps[ev.step - 1] = { ...steps[ev.step - 1], status: 'completed' };
      else steps[ev.step - 1] = { ...steps[ev.step - 1], status: 'active' };
    }
    const next = { steps };
    if (ev.plan) next.plan = ev.plan;
    if (ev.sources) next.sources = ev.sources;
    if (ev.count && !ev.sources) next.sourceCount = ev.count;
    if (ev.done) next.status = 'completed';
    if (ev.error) next.error = ev.error;
    return next;
  }),
}));
