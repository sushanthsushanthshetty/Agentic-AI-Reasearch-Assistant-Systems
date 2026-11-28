import { useAuthStore } from '../store/authStore';
import { authService } from '../services/auth.service';
export function useAuth() { const { user, setUser, logout } = useAuthStore(); const refresh = async () => { try { const d = await authService.me(); setUser(d.user); } catch (e) {} }; return { user, setUser, logout, refresh }; }
