import { useQuery } from '@tanstack/react-query';
import { researchService } from '../services/research.service';
export function useSessions(params) { return useQuery({ queryKey: ['sessions', params], queryFn: () => researchService.sessions(params) }); }
