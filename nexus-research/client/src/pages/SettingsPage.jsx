import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Sun,
  Moon,
  Monitor,
  Layout,
  Sliders,
  Database,
  FileDown,
  Bell,
  User as UserIcon,
  Shield,
  Trash2,
  RotateCcw,
  Check,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Lock,
} from 'lucide-react';
import { AppShell } from '../components/layout/shell';
import { Card, Button } from '../components/ui/kit';
import { StatusPill } from '../components/ui/StatusPill';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../context/ThemeContext';
import { preferencesService } from '../services/preferences';

const SECTIONS = [
  { id: 'appearance', label: 'Appearance' },
  { id: 'research-defaults', label: 'Research defaults' },
  { id: 'data-sources', label: 'Data sources' },
  { id: 'export', label: 'Export' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'account', label: 'Account' },
  { id: 'data-privacy', label: 'Data and privacy' },
];

export default function SettingsPage() {
  const { user } = useAuthStore();
  const { theme, setTheme } = useTheme();

  // Appearance state
  const [density, setDensityState] = useState(() => preferencesService.getDensity());
  const [motion, setMotionState] = useState(() => preferencesService.getMotion());
  const [fontSize, setFontSizeState] = useState(() => preferencesService.getFontSize());
  const [appearanceSaved, setAppearanceSaved] = useState(false);

  // Research Defaults state
  const [researchDefaults, setResearchDefaults] = useState(() => preferencesService.getResearchDefaults());
  const [initialResearchDefaults] = useState(() => preferencesService.getResearchDefaults());
  const [researchSaved, setResearchSaved] = useState(false);

  // Export Defaults state
  const [exportDefaults, setExportDefaults] = useState(() => preferencesService.getExportDefaults());
  const [initialExportDefaults] = useState(() => preferencesService.getExportDefaults());
  const [exportSaved, setExportSaved] = useState(false);
  const [patternError, setPatternError] = useState('');

  // Notifications state
  const [notifications, setNotifications] = useState(() => preferencesService.getNotifications());

  // Password modal/form state
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  // Clear preferences modal
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearSuccess, setClearSuccess] = useState(false);

  // Delete account confirmation
  const [deleteEmailInput, setDeleteEmailInput] = useState('');

  // Active section for sticky nav highlighting
  const [activeSection, setActiveSection] = useState('appearance');

  // Trigger temporary "Saved" badge
  const triggerAppearanceSaved = () => {
    setAppearanceSaved(true);
    setTimeout(() => setAppearanceSaved(false), 2000);
  };

  // Theme change handler
  const handleThemeChange = (newTheme) => {
    setTheme(newTheme);
    triggerAppearanceSaved();
  };

  // Density handler
  const handleDensityChange = (newDensity) => {
    setDensityState(newDensity);
    preferencesService.setDensity(newDensity);
    triggerAppearanceSaved();
  };

  // Motion handler
  const handleMotionChange = (newMotion) => {
    setMotionState(newMotion);
    preferencesService.setMotion(newMotion);
    triggerAppearanceSaved();
  };

  // Font size handler
  const handleFontSizeChange = (newSize) => {
    setFontSizeState(newSize);
    preferencesService.setFontSize(newSize);
    triggerAppearanceSaved();
  };

  // Save Research Defaults
  const isResearchDirty =
    JSON.stringify(researchDefaults) !== JSON.stringify(initialResearchDefaults);

  const handleSaveResearch = () => {
    preferencesService.setResearchDefaults(researchDefaults);
    setResearchSaved(true);
    setTimeout(() => setResearchSaved(false), 2000);
  };

  // Validate filename pattern
  const validatePattern = (pattern) => {
    if (!pattern || !pattern.trim()) {
      return 'Pattern cannot be empty.';
    }
    if (pattern.includes('/') || pattern.includes('\\')) {
      return 'Pattern cannot contain path separators (/ or \\).';
    }
    if (pattern.length > 120) {
      return 'Pattern must be 120 characters or fewer.';
    }
    return '';
  };

  const handlePatternChange = (val) => {
    setExportDefaults((prev) => ({ ...prev, filenamePattern: val }));
    const err = validatePattern(val);
    setPatternError(err);
  };

  const isExportDirty =
    JSON.stringify(exportDefaults) !== JSON.stringify(initialExportDefaults);

  const handleSaveExport = () => {
    const err = validatePattern(exportDefaults.filenamePattern);
    if (err) {
      setPatternError(err);
      return;
    }
    preferencesService.setExportDefaults(exportDefaults);
    setExportSaved(true);
    setTimeout(() => setExportSaved(false), 2000);
  };

  // Handle Notifications change (stored locally, marked coming soon)
  const handleNotificationToggle = (key) => {
    const updated = { ...notifications, [key]: !notifications[key] };
    setNotifications(updated);
    preferencesService.setNotifications(updated);
  };

  // Clear local preferences
  const handleClearPreferences = () => {
    preferencesService.clearAll();
    setDensityState('comfortable');
    setMotionState('system');
    setFontSizeState('default');
    setTheme('system');
    setResearchDefaults(preferencesService.getResearchDefaults());
    setExportDefaults(preferencesService.getExportDefaults());
    setNotifications(preferencesService.getNotifications());
    setShowClearConfirm(false);
    setClearSuccess(true);
    setTimeout(() => setClearSuccess(false), 3000);
  };

  // Generate live export preview
  const generateExportPreview = (pattern, format) => {
    const sample = pattern
      .replace('{year}', '2024')
      .replace('{first-author}', 'vaswani')
      .replace('{topic}', 'transformer_attention');
    const ext = format === 'bibtex' ? '.bib' : '.md';
    return sample + ext;
  };

  return (
    <AppShell title="Settings">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="pb-4 border-b border-rule flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="font-display font-medium text-2xl md:text-3xl text-ink tracking-tight">
              Settings
            </h1>
            <p className="text-xs text-muted mt-1">
              Manage appearance, research defaults, data sources, exports, and account preferences.
            </p>
          </div>
          <div aria-live="polite" className="h-6">
            {clearSuccess && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success-text bg-success-wash px-2.5 py-1 rounded-pill">
                <Check size={13} />
                <span>Preferences reset to defaults</span>
              </span>
            )}
            {appearanceSaved && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-text bg-accent-wash px-2.5 py-1 rounded-pill">
                <Check size={13} />
                <span>Saved</span>
              </span>
            )}
          </div>
        </div>

        {/* Two-column layout on desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Sticky Section Nav (desktop) */}
          <nav
            aria-label="Settings sections"
            className="lg:col-span-3 lg:sticky lg:top-6 space-y-1 bg-surface border border-rule rounded-card p-3"
          >
            <div className="text-[11px] font-medium text-muted px-3 py-1.5 uppercase tracking-wider">
              Sections
            </div>
            {SECTIONS.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                onClick={() => setActiveSection(sec.id)}
                className={`flex items-center justify-between px-3 py-2 text-xs font-medium rounded-card transition ${
                  activeSection === sec.id
                    ? 'bg-accent-wash text-accent-text font-semibold'
                    : 'text-muted hover:text-ink hover:bg-wash'
                }`}
              >
                <span>{sec.label}</span>
                <ChevronRight size={13} className="opacity-60" />
              </a>
            ))}
          </nav>

          {/* Right: Settings Sections */}
          <div className="lg:col-span-9 space-y-8">
            {/* 1. Appearance */}
            <section id="appearance" className="scroll-mt-6">
              <Card className="p-6 bg-surface border-rule space-y-6">
                <div className="border-b border-rule pb-3 flex items-center justify-between">
                  <div>
                    <h2 className="font-display font-medium text-xl text-ink">Appearance</h2>
                    <p className="text-xs text-muted mt-0.5">
                      Customize how Nexus Research looks and feels on this device.
                    </p>
                  </div>
                  {appearanceSaved && (
                    <span className="text-xs font-medium text-accent-text bg-accent-wash px-2.5 py-0.5 rounded-pill">
                      Saved
                    </span>
                  )}
                </div>

                {/* Theme Selector */}
                <div className="space-y-3">
                  <label className="block text-xs font-medium text-ink">Theme</label>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      {
                        id: 'light',
                        label: 'Light',
                        icon: Sun,
                        desc: 'Warm paper with dark ink',
                        preview: (
                          <div className="w-full h-8 rounded border border-[#E4E1DA] bg-[#F6F5F1] p-1 flex items-center justify-between">
                            <div className="w-8 h-2 rounded-sm bg-[#FFFFFF] border border-[#E4E1DA]" />
                            <div className="w-3 h-3 rounded-full bg-[#3449D1]" />
                          </div>
                        ),
                      },
                      {
                        id: 'dark',
                        label: 'Dark',
                        icon: Moon,
                        desc: 'Deep ink with soft contrast',
                        preview: (
                          <div className="w-full h-8 rounded border border-[#2A2E37] bg-[#0F1115] p-1 flex items-center justify-between">
                            <div className="w-8 h-2 rounded-sm bg-[#171A21] border border-[#2A2E37]" />
                            <div className="w-3 h-3 rounded-full bg-[#7C8FF5]" />
                          </div>
                        ),
                      },
                      {
                        id: 'system',
                        label: 'System',
                        icon: Monitor,
                        desc: 'Follows operating system',
                        preview: (
                          <div className="w-full h-8 rounded border border-rule overflow-hidden flex">
                            <div className="w-1/2 h-full bg-[#F6F5F1] p-1 flex items-center">
                              <div className="w-4 h-2 rounded-sm bg-[#FFFFFF] border border-[#E4E1DA]" />
                            </div>
                            <div className="w-1/2 h-full bg-[#0F1115] p-1 flex items-center justify-end">
                              <div className="w-4 h-2 rounded-sm bg-[#171A21] border border-[#2A2E37]" />
                            </div>
                          </div>
                        ),
                      },
                    ].map((opt) => {
                      const active = theme === opt.id;
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleThemeChange(opt.id)}
                          className={`p-3.5 rounded-card border text-left transition select-none flex flex-col justify-between gap-2 ${
                            active
                              ? 'border-accent bg-accent-wash/40 ring-1 ring-accent'
                              : 'border-rule hover:border-rule-strong bg-surface'
                          }`}
                        >
                          {opt.preview}
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-ink flex items-center gap-1.5">
                                <Icon size={13} className={active ? 'text-accent' : 'text-muted'} />
                                <span>{opt.label}</span>
                              </span>
                              {active && <span className="w-1.5 h-1.5 rounded-full bg-accent" />}
                            </div>
                            <p className="text-[11px] text-muted mt-0.5">{opt.desc}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Density Control */}
                <div className="space-y-2 pt-2 border-t border-rule">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-medium text-ink">Interface density</div>
                      <div className="text-[11px] text-muted">
                        Compact reduces card padding and row heights by 25%.
                      </div>
                    </div>
                    <div className="inline-flex rounded-pill border border-rule p-0.5 bg-paper">
                      {[
                        { id: 'comfortable', label: 'Comfortable' },
                        { id: 'compact', label: 'Compact' },
                      ].map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => handleDensityChange(d.id)}
                          className={`px-3 py-1 text-xs font-medium rounded-pill transition ${
                            density === d.id
                              ? 'bg-surface text-ink shadow-sm'
                              : 'text-muted hover:text-ink'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Reduce Motion */}
                <div className="space-y-2 pt-2 border-t border-rule">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-medium text-ink">Animation motion</div>
                      <div className="text-[11px] text-muted">
                        Disable interface loops, pulses, and transitions.
                      </div>
                    </div>
                    <div className="inline-flex rounded-pill border border-rule p-0.5 bg-paper">
                      {[
                        { id: 'system', label: 'Follow system' },
                        { id: 'reduce', label: 'Always reduce' },
                        { id: 'no-preference', label: 'Never reduce' },
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleMotionChange(m.id)}
                          className={`px-3 py-1 text-xs font-medium rounded-pill transition ${
                            motion === m.id
                              ? 'bg-surface text-ink shadow-sm'
                              : 'text-muted hover:text-ink'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Font Size Scaling */}
                <div className="space-y-2 pt-2 border-t border-rule">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-medium text-ink">Base font size</div>
                      <div className="text-[11px] text-muted">
                        Adjust text scale across all workspace screens.
                      </div>
                    </div>
                    <div className="inline-flex rounded-pill border border-rule p-0.5 bg-paper">
                      {[
                        { id: 'small', label: 'Small (14px)' },
                        { id: 'default', label: 'Default (16px)' },
                        { id: 'large', label: 'Large (18px)' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => handleFontSizeChange(f.id)}
                          className={`px-3 py-1 text-xs font-medium rounded-pill transition ${
                            fontSize === f.id
                              ? 'bg-surface text-ink shadow-sm'
                              : 'text-muted hover:text-ink'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            </section>

            {/* 2. Research Defaults */}
            <section id="research-defaults" className="scroll-mt-6">
              <Card className="p-6 bg-surface border-rule space-y-6">
                <div className="border-b border-rule pb-3 flex items-center justify-between">
                  <div>
                    <h2 className="font-display font-medium text-xl text-ink">Research defaults</h2>
                    <p className="text-xs text-muted mt-0.5">
                      Configure baseline depth, sources, and verification options for new syntheses.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {isResearchDirty && (
                      <span className="text-xs text-muted">Unsaved changes</span>
                    )}
                    {researchSaved && (
                      <span className="text-xs font-medium text-accent-text bg-accent-wash px-2 py-0.5 rounded-pill flex items-center gap-1">
                        <Check size={12} />
                        <span>Saved</span>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleSaveResearch}
                      disabled={!isResearchDirty}
                      className="px-4 py-1.5 rounded-pill text-xs font-semibold bg-accent text-accent-on disabled:bg-rule disabled:text-muted disabled:cursor-not-allowed transition"
                    >
                      Save changes
                    </button>
                  </div>
                </div>

                {/* Audience Perspective */}
                <div className="space-y-3">
                  <label className="block text-xs font-medium text-ink">
                    Default audience perspective
                  </label>
                  <div className="grid sm:grid-cols-3 gap-3">
                    {[
                      {
                        id: 'student',
                        title: 'Student',
                        desc: 'Accessible definitions, foundations, and introductory reading paths.',
                      },
                      {
                        id: 'academic',
                        title: 'Academic',
                        desc: 'Detailed methodological analysis, gap evaluation, and direct citations.',
                      },
                      {
                        id: 'industry',
                        title: 'Industry',
                        desc: 'Translational feasibility, technological readiness, and comparative tradeoffs.',
                      },
                    ].map((p) => {
                      const active = researchDefaults.perspective === p.id;
                      return (
                        <div
                          key={p.id}
                          role="button"
                          tabIndex={0}
                          onClick={() =>
                            setResearchDefaults((prev) => ({ ...prev, perspective: p.id }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              setResearchDefaults((prev) => ({ ...prev, perspective: p.id }));
                            }
                          }}
                          className={`p-3.5 rounded-card border cursor-pointer transition select-none flex flex-col justify-between ${
                            active
                              ? 'border-accent bg-accent-wash/40 ring-1 ring-accent'
                              : 'border-rule hover:border-rule-strong bg-surface'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-semibold text-xs text-ink">{p.title}</span>
                            {active && <span className="w-1.5 h-1.5 rounded-full bg-accent" />}
                          </div>
                          <p className="text-[11px] text-muted leading-relaxed">{p.desc}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Default Export Format */}
                <div className="space-y-2 pt-2 border-t border-rule">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-medium text-ink">Default export format</div>
                      <div className="text-[11px] text-muted">
                        Primary download format applied in session summaries.
                      </div>
                    </div>
                    <div className="inline-flex rounded-pill border border-rule p-0.5 bg-paper">
                      {[
                        { id: 'markdown', label: 'Markdown (.md)' },
                        { id: 'bibtex', label: 'BibTeX (.bib)' },
                      ].map((fmt) => (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() =>
                            setResearchDefaults((prev) => ({ ...prev, exportFormat: fmt.id }))
                          }
                          className={`px-3 py-1 text-xs font-medium rounded-pill transition ${
                            researchDefaults.exportFormat === fmt.id
                              ? 'bg-surface text-ink shadow-sm'
                              : 'text-muted hover:text-ink'
                          }`}
                        >
                          {fmt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Include Simulated Results in Exports */}
                <div className="space-y-2 pt-2 border-t border-rule">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-medium text-ink">
                        Include simulated results in exports
                      </div>
                      <div className="text-[11px] text-muted">
                        When enabled, simulated mock citations are exported with explicit [Simulated] labels.
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={researchDefaults.includeSimulatedInExports}
                      onClick={() =>
                        setResearchDefaults((prev) => ({
                          ...prev,
                          includeSimulatedInExports: !prev.includeSimulatedInExports,
                        }))
                      }
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        researchDefaults.includeSimulatedInExports ? 'bg-accent' : 'bg-rule-strong'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-surface transition-transform ${
                          researchDefaults.includeSimulatedInExports
                            ? 'translate-x-6'
                            : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Default Source Selection */}
                <div className="space-y-3 pt-2 border-t border-rule">
                  <div>
                    <div className="text-xs font-medium text-ink">Default source selection</div>
                    <div className="text-[11px] text-muted">
                      Select repositories queried automatically upon session initialization.
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-2.5">
                    {[
                      { id: 'arxiv', label: 'arXiv Preprints' },
                      { id: 'semanticscholar', label: 'Semantic Scholar' },
                      { id: 'crossref', label: 'Crossref Metadata' },
                    ].map((s) => {
                      const isChecked = researchDefaults.sources?.[s.id] ?? true;
                      return (
                        <label
                          key={s.id}
                          className="flex items-center gap-2.5 p-2.5 border border-rule rounded-card bg-surface hover:border-rule-strong cursor-pointer select-none"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() =>
                              setResearchDefaults((prev) => ({
                                ...prev,
                                sources: {
                                  ...prev.sources,
                                  [s.id]: !isChecked,
                                },
                              }))
                            }
                            className="rounded border-rule-strong text-accent focus:ring-accent"
                          />
                          <span className="text-xs font-medium text-ink">{s.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Show Verification Details by Default */}
                <div className="space-y-2 pt-2 border-t border-rule">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-medium text-ink">
                        Show verification details by default
                      </div>
                      <div className="text-[11px] text-muted">
                        Automatically expand citation audit checklists and integrity breakdowns.
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={researchDefaults.showVerificationDetails}
                      onClick={() =>
                        setResearchDefaults((prev) => ({
                          ...prev,
                          showVerificationDetails: !prev.showVerificationDetails,
                        }))
                      }
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        researchDefaults.showVerificationDetails ? 'bg-accent' : 'bg-rule-strong'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-surface transition-transform ${
                          researchDefaults.showVerificationDetails
                            ? 'translate-x-6'
                            : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </Card>
            </section>

            {/* 3. Data Sources */}
            <section id="data-sources" className="scroll-mt-6">
              <Card className="p-6 bg-surface border-rule space-y-4">
                <div className="border-b border-rule pb-3">
                  <h2 className="font-display font-medium text-xl text-ink">Data sources</h2>
                  <p className="text-xs text-muted mt-0.5">
                    Scholarly repositories accessed concurrently during automated literature retrieval.
                  </p>
                </div>

                <div className="divide-y divide-rule border border-rule rounded-card overflow-hidden">
                  {[
                    {
                      id: 'arxiv',
                      name: 'arXiv',
                      desc: 'Open-access preprint repository for physics, mathematics, and computer science.',
                    },
                    {
                      id: 'semanticscholar',
                      name: 'Semantic Scholar',
                      desc: 'AI-backed scholarly search across 200M+ publications and citations.',
                    },
                    {
                      id: 'crossref',
                      name: 'Crossref',
                      desc: 'Canonical digital object identifier resolution and publication metadata.',
                    },
                    {
                      id: 'openalex',
                      name: 'OpenAlex',
                      desc: 'Global scholarly catalog and retraction index auditing.',
                    },
                  ].map((src) => (
                    <div
                      key={src.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface"
                    >
                      <div>
                        <div className="text-xs font-semibold text-ink">{src.name}</div>
                        <div className="text-[11px] text-muted mt-0.5">{src.desc}</div>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="text-[11px] text-muted">Managed by the server</span>
                        <StatusPill status="verified" label="Active" />
                      </div>
                    </div>
                  ))}
                </div>

                <p className="text-[11px] text-muted pt-1">
                  Sources are deduplicated by title and canonical DOI.
                </p>
              </Card>
            </section>

            {/* 4. Export */}
            <section id="export" className="scroll-mt-6">
              <Card className="p-6 bg-surface border-rule space-y-6">
                <div className="border-b border-rule pb-3 flex items-center justify-between">
                  <div>
                    <h2 className="font-display font-medium text-xl text-ink">Export</h2>
                    <p className="text-xs text-muted mt-0.5">
                      Configure export formatting and default filename structures.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {isExportDirty && <span className="text-xs text-muted">Unsaved changes</span>}
                    {exportSaved && (
                      <span className="text-xs font-medium text-accent-text bg-accent-wash px-2 py-0.5 rounded-pill flex items-center gap-1">
                        <Check size={12} />
                        <span>Saved</span>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleSaveExport}
                      disabled={!isExportDirty || Boolean(patternError)}
                      className="px-4 py-1.5 rounded-pill text-xs font-semibold bg-accent text-accent-on disabled:bg-rule disabled:text-muted disabled:cursor-not-allowed transition"
                    >
                      Save changes
                    </button>
                  </div>
                </div>

                {/* Filename Pattern Field */}
                <div className="space-y-2">
                  <label htmlFor="filename-pattern" className="block text-xs font-medium text-ink">
                    Filename pattern
                  </label>
                  <p className="text-[11px] text-muted">
                    Available variables: <code className="bg-wash px-1 rounded">{'{year}'}</code>,{' '}
                    <code className="bg-wash px-1 rounded">{'{first-author}'}</code>,{' '}
                    <code className="bg-wash px-1 rounded">{'{topic}'}</code>.
                  </p>
                  <input
                    id="filename-pattern"
                    type="text"
                    value={exportDefaults.filenamePattern}
                    onChange={(e) => handlePatternChange(e.target.value)}
                    maxLength={120}
                    aria-describedby={patternError ? 'pattern-error' : 'pattern-preview'}
                    className={`w-full max-w-md px-3 py-2 text-xs font-mono bg-surface border rounded-card text-ink focus:border-accent focus:ring-1 focus:ring-accent ${
                      patternError ? 'border-danger' : 'border-rule-strong'
                    }`}
                  />
                  {patternError ? (
                    <p id="pattern-error" className="text-xs text-danger font-medium">
                      {patternError}
                    </p>
                  ) : (
                    <div id="pattern-preview" className="text-[11px] text-muted flex items-center gap-2">
                      <span>Live preview:</span>
                      <code className="font-mono text-accent-text bg-accent-wash px-2 py-0.5 rounded">
                        {generateExportPreview(
                          exportDefaults.filenamePattern,
                          exportDefaults.format
                        )}
                      </code>
                    </div>
                  )}
                </div>

                {/* Verification Status Column Toggle */}
                <div className="space-y-2 pt-2 border-t border-rule">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-medium text-ink">
                        Include verification status column in Markdown exports
                      </div>
                      <div className="text-[11px] text-muted">
                        Adds an integrity audit table column (Verified / Retracted / Unknown) to reference lists.
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={exportDefaults.includeVerificationColumn}
                      onClick={() =>
                        setExportDefaults((prev) => ({
                          ...prev,
                          includeVerificationColumn: !prev.includeVerificationColumn,
                        }))
                      }
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        exportDefaults.includeVerificationColumn ? 'bg-accent' : 'bg-rule-strong'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-surface transition-transform ${
                          exportDefaults.includeVerificationColumn
                            ? 'translate-x-6'
                            : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </Card>
            </section>

            {/* 5. Notifications */}
            <section id="notifications" className="scroll-mt-6">
              <Card className="p-6 bg-surface border-rule space-y-4">
                <div className="border-b border-rule pb-3 flex items-center justify-between">
                  <div>
                    <h2 className="font-display font-medium text-xl text-ink">Notifications</h2>
                    <p className="text-xs text-muted mt-0.5">
                      Configure email and in-app alerts for automated research events.
                    </p>
                  </div>
                  <span className="text-xs font-medium text-muted bg-wash px-2.5 py-0.5 rounded-pill">
                    Coming soon
                  </span>
                </div>

                <div className="p-3 bg-wash/60 border border-rule rounded-card text-xs text-muted">
                  Notification service requires background worker and email gateway integration. Preferences are saved locally on this client.
                </div>

                <div className="space-y-4 pt-1">
                  <div className="flex items-center justify-between py-1">
                    <div>
                      <div className="text-xs font-medium text-ink">
                        Email me when a long research run finishes
                      </div>
                      <div className="text-[11px] text-muted">
                        Receive a markdown digest upon completion of deep multi-stage queries.
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={notifications.emailOnComplete}
                      onClick={() => handleNotificationToggle('emailOnComplete')}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        notifications.emailOnComplete ? 'bg-accent' : 'bg-rule-strong'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-surface transition-transform ${
                          notifications.emailOnComplete ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between py-1 border-t border-rule">
                    <div>
                      <div className="text-xs font-medium text-ink">
                        Alert me when a saved source is retracted
                      </div>
                      <div className="text-[11px] text-muted">
                        Monitor saved library papers against retraction notices.
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={notifications.alertOnRetraction}
                      onClick={() => handleNotificationToggle('alertOnRetraction')}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        notifications.alertOnRetraction ? 'bg-accent' : 'bg-rule-strong'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-surface transition-transform ${
                          notifications.alertOnRetraction ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </Card>
            </section>

            {/* 6. Account */}
            <section id="account" className="scroll-mt-6">
              <Card className="p-6 bg-surface border-rule space-y-6">
                <div className="border-b border-rule pb-3">
                  <h2 className="font-display font-medium text-xl text-ink">Account</h2>
                  <p className="text-xs text-muted mt-0.5">
                    Manage your credentials, authentication profile, and active sessions.
                  </p>
                </div>

                {/* Profile Link */}
                <div className="flex items-center justify-between p-3.5 border border-rule rounded-card bg-surface">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-wash border border-rule flex items-center justify-center text-xs font-semibold text-ink">
                      {(user?.name || 'R')[0]}
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-ink">{user?.name || 'Researcher'}</div>
                      <div className="text-[11px] text-muted">Edit display name and select avatar</div>
                    </div>
                  </div>
                  <Link
                    to="/profile"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-text hover:underline"
                  >
                    <span>Open profile</span>
                    <ExternalLink size={12} />
                  </Link>
                </div>

                {/* Email Address */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-ink">Email address</label>
                  <div className="flex items-center justify-between p-3 bg-wash/40 border border-rule rounded-card">
                    <span className="text-xs text-ink font-mono">{user?.email || 'demo@nexus.local'}</span>
                    <button
                      type="button"
                      disabled
                      title="Email change endpoint not implemented on the server"
                      className="text-xs font-medium text-muted cursor-not-allowed opacity-60"
                    >
                      Change email
                    </button>
                  </div>
                  <p className="text-[11px] text-muted">
                    Email change is currently unavailable (endpoint not implemented on the server).
                  </p>
                </div>

                {/* Password Management */}
                <div className="space-y-3 pt-2 border-t border-rule">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-medium text-ink">Password</div>
                      <div className="text-[11px] text-muted">
                        Requires minimum 12 characters with letters, numbers, and symbols.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPasswordForm(!showPasswordForm)}
                      className="px-3 py-1.5 rounded-pill border border-rule text-xs font-medium text-ink hover:bg-wash transition"
                    >
                      {showPasswordForm ? 'Close' : 'Change password'}
                    </button>
                  </div>

                  {showPasswordForm && (
                    <div className="p-4 border border-rule rounded-card bg-wash/30 space-y-3">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-medium text-ink">Current password</label>
                        <input
                          type="password"
                          disabled
                          placeholder="••••••••••••"
                          className="w-full max-w-sm px-3 py-1.5 text-xs bg-surface border border-rule rounded text-muted cursor-not-allowed"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[11px] font-medium text-ink">New password</label>
                        <input
                          type="password"
                          disabled
                          placeholder="Minimum 12 characters"
                          className="w-full max-w-sm px-3 py-1.5 text-xs bg-surface border border-rule rounded text-muted cursor-not-allowed"
                        />
                        <p className="text-[10px] text-muted">
                          Password policy: 12+ characters, no common dictionary words.
                        </p>
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[11px] font-medium text-ink">Confirm new password</label>
                        <input
                          type="password"
                          disabled
                          placeholder="Re-enter new password"
                          className="w-full max-w-sm px-3 py-1.5 text-xs bg-surface border border-rule rounded text-muted cursor-not-allowed"
                        />
                      </div>
                      <div className="pt-2 flex items-center gap-3">
                        <button
                          type="button"
                          disabled
                          className="px-4 py-1.5 rounded-pill text-xs font-semibold bg-rule text-muted cursor-not-allowed"
                        >
                          Update password
                        </button>
                        <span className="text-[11px] text-muted">
                          Password update endpoint not implemented on the server.
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Session Management */}
                <div className="space-y-2 pt-2 border-t border-rule">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-medium text-ink">Active sessions</div>
                      <div className="text-[11px] text-muted">
                        Signed in on this browser device.
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled
                      title="Multi-session tracking endpoint not implemented on the server"
                      className="px-3 py-1.5 rounded-pill border border-rule text-xs font-medium text-muted cursor-not-allowed opacity-60"
                    >
                      Sign out of all other sessions
                    </button>
                  </div>
                  <p className="text-[11px] text-muted">
                    Available after multi-session tracking endpoint is implemented on the server.
                  </p>
                </div>
              </Card>
            </section>

            {/* 7. Data and Privacy */}
            <section id="data-privacy" className="scroll-mt-6">
              <Card className="p-6 bg-surface border-rule space-y-6">
                <div className="border-b border-rule pb-3">
                  <h2 className="font-display font-medium text-xl text-ink">Data and privacy</h2>
                  <p className="text-xs text-muted mt-0.5">
                    Export your records, manage client-side storage, or request account removal.
                  </p>
                </div>

                {/* Export My Data */}
                <div className="flex items-center justify-between py-2 border-b border-rule">
                  <div>
                    <div className="text-xs font-medium text-ink">Export my data</div>
                    <div className="text-[11px] text-muted">
                      Download a complete JSON archive of all your research sessions and syntheses.
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled
                    title="Data export archive endpoint not implemented on the server"
                    className="px-4 py-1.5 rounded-pill border border-rule text-xs font-medium text-muted cursor-not-allowed opacity-60 shrink-0"
                  >
                    Export JSON archive
                  </button>
                </div>

                {/* Clear Local Preferences */}
                <div className="flex items-center justify-between py-2 border-b border-rule">
                  <div>
                    <div className="text-xs font-medium text-ink">Clear local preferences</div>
                    <div className="text-[11px] text-muted">
                      Reset theme, font size, density, and research defaults to factory settings.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowClearConfirm(true)}
                    className="px-4 py-1.5 rounded-pill border border-rule text-xs font-medium text-ink hover:bg-wash transition shrink-0 flex items-center gap-1.5"
                  >
                    <RotateCcw size={12} />
                    <span>Reset preferences</span>
                  </button>
                </div>

                {/* Clear confirmation modal dialog */}
                {showClearConfirm && (
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="clear-pref-title"
                    className="p-4 border border-rule rounded-card bg-wash/50 space-y-3"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle size={16} className="text-warning mt-0.5 shrink-0" />
                      <div>
                        <h4 id="clear-pref-title" className="text-xs font-semibold text-ink">
                          Reset all local preferences?
                        </h4>
                        <p className="text-[11px] text-muted mt-0.5">
                          This will reset your theme, density, font scale, and saved research defaults on this browser. Your account and stored research sessions will not be affected.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowClearConfirm(false)}
                        className="px-3 py-1.5 text-xs font-medium text-muted hover:text-ink"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleClearPreferences}
                        className="px-4 py-1.5 text-xs font-semibold bg-ink text-surface rounded-pill hover:opacity-90"
                      >
                        Confirm reset
                      </button>
                    </div>
                  </div>
                )}

                {/* Delete Account Danger Zone */}
                <div className="p-4 rounded-card border border-danger-wash bg-danger-wash/40 space-y-3">
                  <div className="flex items-start gap-2">
                    <Trash2 size={16} className="text-danger mt-0.5 shrink-0" />
                    <div>
                      <h4 className="text-xs font-semibold text-danger-text">Delete account</h4>
                      <p className="text-[11px] text-danger-text/90 mt-0.5">
                        Permanently delete your account and all associated research session records.
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-danger-wash/60 space-y-2">
                    <label className="block text-[11px] font-medium text-danger-text">
                      Type your email (<span className="font-mono">{user?.email || 'demo@nexus.local'}</span>) to confirm:
                    </label>
                    <input
                      type="email"
                      value={deleteEmailInput}
                      onChange={(e) => setDeleteEmailInput(e.target.value)}
                      placeholder={user?.email || 'demo@nexus.local'}
                      className="w-full max-w-sm px-3 py-1.5 text-xs bg-surface border border-danger-wash rounded text-ink focus:border-danger focus:ring-1 focus:ring-danger"
                    />
                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        disabled
                        title="Account deletion endpoint not implemented on the server"
                        className="px-4 py-1.5 rounded-pill text-xs font-semibold bg-danger text-danger-on disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Delete account
                      </button>
                      <span className="text-[11px] text-danger-text">
                        Account deletion endpoint not implemented on the server.
                      </span>
                    </div>
                  </div>
                </div>
              </Card>
            </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
