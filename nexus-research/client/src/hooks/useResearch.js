import { researchService } from '../services/research.service';
import { useResearchStore } from '../store/researchStore';

let activeEventSource = null;
let chunkTimeoutId = null;

const INACTIVITY_TIMEOUT_MS = 30000; // 30 seconds

export function useResearch() {
  const st = useResearchStore();

  const cleanupStream = () => {
    if (chunkTimeoutId) {
      clearTimeout(chunkTimeoutId);
      chunkTimeoutId = null;
    }
    if (activeEventSource) {
      activeEventSource.close();
      activeEventSource = null;
    }
  };

  const start = async (query, profile) => {
    cleanupStream();
    st.reset();
    st.set({ query, profile, status: 'processing', error: null });

    try {
      const { sessionId } = await researchService.initiate(query, profile);
      st.set({ sessionId });

      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
      const es = new EventSource(`${baseUrl}/api/research/stream/${sessionId}`);
      activeEventSource = es;

      const resetInactivityTimer = () => {
        if (chunkTimeoutId) clearTimeout(chunkTimeoutId);
        chunkTimeoutId = setTimeout(() => {
          cleanupStream();
          useResearchStore.getState().set({
            status: 'failed',
            error: 'Summary stopped unexpectedly.',
          });
        }, INACTIVITY_TIMEOUT_MS);
      };

      resetInactivityTimer();

      es.onmessage = async (e) => {
        resetInactivityTimer();
        let ev;
        try {
          ev = JSON.parse(e.data);
        } catch {
          return;
        }

        if (ev.status === 'connected') return;

        useResearchStore.getState().applyEvent(ev);

        if (ev.done) {
          cleanupStream();
          try {
            const r = await researchService.result(sessionId);
            useResearchStore.getState().set({
              synthesis: r.session.synthesis,
              citations: r.session.citations,
              sources: r.session.sources,
              plan: r.session.plan,
              isMock: Boolean(r.session?.isMock),
              status: 'completed',
              error: null,
            });
          } catch (err) {
            useResearchStore.getState().set({
              status: 'completed',
              error: null,
            });
          }
        }

        if (ev.status === 'failed') {
          cleanupStream();
          useResearchStore.getState().set({
            status: 'failed',
            error: ev.error || 'Summary stopped unexpectedly.',
          });
        }
      };

      es.onerror = () => {
        // If connection dropped without closing event
        const currentStatus = useResearchStore.getState().status;
        if (currentStatus === 'processing') {
          cleanupStream();
          useResearchStore.getState().set({
            status: 'failed',
            error: 'Summary stopped unexpectedly.',
          });
        }
      };

      return sessionId;
    } catch (err) {
      cleanupStream();
      st.set({
        status: 'failed',
        error: err.message || 'Failed to start research session',
      });
      throw err;
    }
  };

  const retry = () => {
    const state = useResearchStore.getState();
    if (state.query) {
      return start(state.query, state.profile);
    }
  };

  return { ...st, start, retry };
}
