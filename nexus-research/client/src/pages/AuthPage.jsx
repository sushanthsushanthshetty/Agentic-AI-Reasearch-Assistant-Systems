import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Check, ArrowLeft } from 'lucide-react';
import { authService } from '../services/auth.service';
import { useAuthStore } from '../store/authStore';
import { Input, Button, Spinner } from '../components/ui/kit';
import { LogoMark } from '../components/layout/shell';
import { NetworkGraph } from '../components/motion/NetworkGraph';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'student' });
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [seqStep, setSeqStep] = useState(0);
  const nav = useNavigate();
  const { setUser } = useAuthStore();

  const isValidEmail = Boolean(f.email && f.email.includes('@') && f.email.includes('.'));

  useEffect(() => {
    let t1, t2;
    if (loading) {
      setSeqStep(1);
      t1 = setTimeout(() => {
        setSeqStep(2);
      }, 400);
      t2 = setTimeout(() => {
        setSeqStep(3);
      }, 800);
    } else {
      setSeqStep(0);
    }
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [loading]);

  const authNodes = [
    {
      id: 'query',
      label: err ? 'Sign-in failed' : 'Identity verified',
      status: err
        ? 'retracted'
        : loading
        ? (seqStep >= 1 ? 'verified' : 'active')
        : isValidEmail
        ? 'active'
        : 'pending',
    },
    {
      id: 'sources',
      label: 'Session token',
      status: err
        ? 'pending'
        : loading
        ? (seqStep >= 2 ? 'verified' : seqStep >= 1 ? 'active' : 'pending')
        : 'pending',
    },
    {
      id: 'verification',
      label: 'Workspace access',
      status: err
        ? 'pending'
        : loading
        ? (seqStep >= 3 ? 'verified' : seqStep >= 2 ? 'active' : 'pending')
        : 'pending',
    },
  ];

  const authEdges = [
    { from: 'query', to: 'sources', active: loading && seqStep >= 1 },
    { from: 'sources', to: 'verification', active: loading && seqStep >= 2 },
  ];

  const handleDemoFill = () => {
    setMode('login');
    setF({ name: '', email: 'demo@nexus.local', password: 'NexusDemo123!', role: 'student' });
    setErr('');
  };

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      const d =
        mode === 'login'
          ? await authService.login({ email: f.email, password: f.password })
          : await authService.register(f);
      localStorage.setItem('nexus_access', d.accessToken);
      localStorage.setItem('nexus_refresh', d.refreshToken);
      setUser(d.user);
      // Brief 300ms success pulse before navigation
      setTimeout(() => {
        nav('/dashboard');
      }, 300);
    } catch (ex) {
      setErr(ex.response?.data?.error || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-paper text-body">
      {/* Left Panel (Desktop) */}
      <div className="hidden md:flex w-5/12 bg-surface border-r border-rule flex-col justify-between p-12 lg:p-16">
        <div>
          <Link to="/" className="inline-flex items-center gap-2.5 font-display font-medium text-lg text-ink tracking-tight">
            <LogoMark className="w-5 h-5 text-accent-text" />
            <span>Nexus Research</span>
          </Link>
          <div className="mt-16">
            <h1 className="font-display font-medium text-3xl lg:text-4xl text-ink leading-tight tracking-tight">
              Grounded, cited, agentic research.
            </h1>
            <p className="text-muted text-sm mt-4 leading-relaxed max-w-sm">
              State a hypothesis or research question. The agent autonomously retrieves peer-reviewed literature, plans subtasks, and synthesizes cited findings.
            </p>
          </div>

          {/* Dynamic Living Network Graph */}
          <div className="my-8 p-4 bg-paper rounded-card border border-rule flex justify-center items-center">
            <NetworkGraph
              nodes={authNodes}
              edges={authEdges}
              variant="panel"
              playing={true}
            />
          </div>

          {/* Three item checklist */}
          <div className="space-y-3">
            {[
              'Direct DOI resolution against Crossref metadata',
              'Retraction index checks via OpenAlex',
              'Role-tailored synthesis across multiple sources',
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5 text-xs text-muted">
                <span className="p-0.5 rounded-full bg-success-wash text-success-text shrink-0 mt-0.5">
                  <Check size={12} strokeWidth={2.5} />
                </span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="text-xs text-muted">
          Nexus Research — Agentic Literature Assistant
        </div>
      </div>

      {/* Right Panel (Form) */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-sm space-y-6">
          <div className="md:hidden flex items-center justify-between mb-2">
            <Link to="/" className="inline-flex items-center gap-2 font-display font-medium text-lg text-ink">
              <LogoMark className="w-5 h-5 text-accent-text" />
              <span>Nexus</span>
            </Link>
          </div>

          <div>
            <h2 className="font-display font-medium text-2xl text-ink">
              {mode === 'login' ? 'Sign in to your account' : 'Create an account'}
            </h2>
            <p className="text-muted text-xs mt-1">
              {mode === 'login'
                ? 'Enter your credentials to continue your research sessions.'
                : 'Get started with grounded literature synthesis.'}
            </p>
          </div>

          {/* Segmented Control */}
          <div className="grid grid-cols-2 p-1 bg-wash border border-rule rounded-pill">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErr('');
              }}
              className={`py-1.5 text-xs font-medium rounded-pill transition ${
                mode === 'login'
                  ? 'bg-surface text-ink shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErr('');
              }}
              className={`py-1.5 text-xs font-medium rounded-pill transition ${
                mode === 'register'
                  ? 'bg-surface text-ink shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Sign up
            </button>
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === 'register' && (
              <Input
                label="Full name"
                value={f.name}
                onChange={(e) => setF({ ...f, name: e.target.value })}
                required
                placeholder="Jane Doe"
              />
            )}

            <Input
              label="Email"
              type="email"
              value={f.email}
              onChange={(e) => setF({ ...f, email: e.target.value })}
              required
              placeholder="researcher@institution.edu"
            />

            <Input
              label="Password"
              type="password"
              value={f.password}
              onChange={(e) => setF({ ...f, password: e.target.value })}
              required
              placeholder="••••••••••••"
            />

            {mode === 'register' && (
              <>
                <p className="text-[11px] text-muted -mt-2">Password must be at least 12 characters.</p>
                <div>
                  <label className="text-[12px] font-medium text-muted mb-1.5 block">Role profile</label>
                  <select
                    className="w-full bg-surface border border-rule-strong rounded-input px-3.5 py-2.5 text-sm text-ink focus:border-accent focus-visible:ring-2 focus-visible:ring-accent focus:outline-none transition"
                    value={f.role}
                    onChange={(e) => setF({ ...f, role: e.target.value })}
                  >
                    <option value="student">Student researcher</option>
                    <option value="academic">Academic researcher</option>
                    <option value="industry">Industry analyst</option>
                  </select>
                </div>
              </>
            )}

            {err && (
              <div className="p-3 border border-danger-wash bg-danger-wash text-danger-text rounded-card text-xs">
                {err}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? <Spinner size={16} /> : mode === 'login' ? 'Sign in' : 'Create account'}
            </Button>

            {mode === 'login' && (
              <div className="pt-3 border-t border-rule text-center">
                <button
                  type="button"
                  onClick={handleDemoFill}
                  className="text-xs text-muted hover:text-ink underline transition"
                >
                  Fill demo credentials (demo@nexus.local)
                </button>
              </div>
            )}

            <div className="text-center pt-2">
              <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink transition">
                <ArrowLeft size={13} />
                <span>Back to home</span>
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
