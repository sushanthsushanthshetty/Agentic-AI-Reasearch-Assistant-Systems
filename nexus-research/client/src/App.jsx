import { Component } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from './context/ThemeContext';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import ResearchPage from './pages/ResearchPage';
import SessionDetailPage from './pages/SessionDetailPage';
import IntegrityPage from './pages/IntegrityPage';
import ProfilePage from './pages/ProfilePage';
import LibraryPage from './pages/LibraryPage';
import HistoryPage from './pages/HistoryPage';
import ExportsPage from './pages/ExportsPage';
import SettingsPage from './pages/SettingsPage';

class ErrorBoundary extends Component {
  state = { hasError: false, error: null };
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error('Unhandled UI error:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-canvas text-ink flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md bg-surface border border-rule rounded-card p-8 shadow-sm">
            <h2 className="text-xl font-display font-medium text-ink mb-2">Something went wrong</h2>
            <p className="text-sm text-muted mb-4 leading-relaxed">
              {this.state.error?.message || 'An unexpected rendering error occurred.'}
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="px-4 py-2 bg-accent text-accent-contrast rounded-pill text-sm font-medium hover:opacity-90 transition"
            >
              Reload workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const qc = new QueryClient();

function Guard({ children }) {
  const t = localStorage.getItem('nexus_access');
  return t ? children : <Navigate to="/auth" />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <QueryClientProvider client={qc}>
          <BrowserRouter
            future={{
              v7_startTransition: true,
              v7_relativeSplatPath: true,
            }}
          >
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/dashboard" element={<Guard><DashboardPage /></Guard>} />
              <Route path="/research" element={<Guard><ResearchPage /></Guard>} />
              <Route path="/library" element={<Guard><LibraryPage /></Guard>} />
              <Route path="/history" element={<Guard><HistoryPage /></Guard>} />
              <Route path="/sessions/:id" element={<Guard><SessionDetailPage /></Guard>} />
              <Route path="/integrity" element={<Guard><IntegrityPage /></Guard>} />
              <Route path="/exports" element={<Guard><ExportsPage /></Guard>} />
              <Route path="/profile" element={<Guard><ProfilePage /></Guard>} />
              <Route path="/settings" element={<Guard><SettingsPage /></Guard>} />
            </Routes>
          </BrowserRouter>
        </QueryClientProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
