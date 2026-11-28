import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Shield, BookOpen, Calendar, Check, AlertCircle, Edit3, X } from 'lucide-react';
import { AppShell } from '../components/layout/shell';
import { Card, Button } from '../components/ui/kit';
import { StatusPill } from '../components/ui/StatusPill';
import { useAuthStore } from '../store/authStore';
import { UserAvatar, getInitials } from '../components/ui/UserAvatar';
import { preferencesService } from '../services/preferences';

const AVATAR_STYLES = [
  { id: 'initials', label: 'Initials (Default)', desc: 'Ink text on warm wash' },
  { id: 'accent', label: 'Accent', desc: 'Ultramarine text on accent wash' },
  { id: 'ink', label: 'Ink', desc: 'Paper text on solid ink' },
  { id: 'outline', label: 'Outline', desc: 'Ink text on framed surface' },
  { id: 'graph', label: 'Graph', desc: 'Connected node geometry' },
];

export default function ProfilePage() {
  const { user, setUser } = useAuthStore();

  // Name editing state
  const [isEditing, setIsEditing] = useState(false);
  const [nameInput, setNameInput] = useState(user?.name || 'Researcher');
  const [nameError, setNameError] = useState('');
  const [saveStatus, setSaveStatus] = useState(''); // 'saved' | ''
  const inputRef = useRef(null);

  // Avatar style state
  const [avatarStyle, setAvatarStyleState] = useState(() => preferencesService.getAvatarStyle());

  // Focus input when entering edit mode
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  // Validation function
  const validateName = (val) => {
    const trimmed = val.trim();
    if (trimmed.length < 2) {
      return 'Name must be at least 2 characters long.';
    }
    if (trimmed.length > 50) {
      return 'Name cannot exceed 50 characters.';
    }
    // Reject HTML tags
    if (/<[^>]*>/g.test(val)) {
      return 'HTML tags are not allowed.';
    }
    // Allow unicode letters, spaces, hyphens, apostrophes, and periods
    const validPattern = /^[\p{L}\s\-'.]+$/u;
    if (!validPattern.test(trimmed)) {
      return 'Name may only contain letters, spaces, hyphens, apostrophes, and periods.';
    }
    return '';
  };

  const handleStartEdit = () => {
    setNameInput(user?.name || 'Researcher');
    setNameError('');
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setNameInput(user?.name || 'Researcher');
    setNameError('');
    setIsEditing(false);
  };

  const handleSaveName = () => {
    const err = validateName(nameInput);
    if (err) {
      setNameError(err);
      return;
    }

    const trimmed = nameInput.trim();
    // Save to local storage
    preferencesService.setProfileName(trimmed);

    // Update global auth store state so the name reflects across the entire UI
    if (user) {
      setUser({ ...user, name: trimmed });
    }

    setIsEditing(false);
    setNameError('');
    setSaveStatus('Saved on this device');
    setTimeout(() => setSaveStatus(''), 3000);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSaveName();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleCancelEdit();
    }
  };

  const handleAvatarStyleChange = (styleId) => {
    setAvatarStyleState(styleId);
    preferencesService.setAvatarStyle(styleId);
  };

  // Formatted registration date
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      })
    : 'November 2026';

  return (
    <AppShell title="Profile">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header & Status message */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display font-medium text-2xl md:text-3xl text-ink tracking-tight">
              Researcher profile
            </h1>
            <p className="text-xs text-muted mt-1">
              Personal identity, avatar styling, and research account attributes.
            </p>
          </div>
          <div aria-live="polite" className="h-6">
            {saveStatus && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-text bg-accent-wash px-2.5 py-1 rounded-pill">
                <Check size={12} />
                <span>{saveStatus}</span>
              </span>
            )}
          </div>
        </div>

        {/* 1. Profile Identity Card */}
        <Card className="p-6 md:p-8 bg-surface border-rule space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-rule">
            <div className="flex items-center gap-5">
              {/* Dynamic Avatar (updates immediately with typed name and chosen style) */}
              <UserAvatar
                name={isEditing ? nameInput : user?.name || 'Researcher'}
                style={avatarStyle}
                size="xl"
              />

              <div className="min-w-0 flex-1">
                {isEditing ? (
                  <div className="space-y-2">
                    <label htmlFor="profile-name-input" className="block text-xs font-medium text-muted">
                      Display name
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        ref={inputRef}
                        id="profile-name-input"
                        type="text"
                        value={nameInput}
                        onChange={(e) => {
                          setNameInput(e.target.value);
                          if (nameError) setNameError('');
                        }}
                        onKeyDown={handleKeyDown}
                        maxLength={50}
                        aria-describedby={nameError ? 'name-err' : undefined}
                        className={`px-3 py-1.5 text-base font-medium rounded-input border bg-surface text-ink focus:border-accent focus:ring-1 focus:ring-accent ${
                          nameError ? 'border-danger' : 'border-rule-strong'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={handleSaveName}
                        className="px-3.5 py-1.5 text-xs font-semibold rounded-pill bg-accent text-accent-on hover:bg-accent-text transition"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="p-1.5 text-muted hover:text-ink rounded-pill transition"
                        aria-label="Cancel editing"
                      >
                        <X size={16} />
                      </button>
                    </div>
                    {nameError && (
                      <p id="name-err" className="text-xs text-danger font-medium flex items-center gap-1">
                        <AlertCircle size={12} />
                        <span>{nameError}</span>
                      </p>
                    )}
                    <p className="text-[11px] text-muted">
                      Press Enter to save, Escape to cancel.
                    </p>
                  </div>
                ) : (
                  <div>
                    <h2 className="font-display font-medium text-2xl md:text-3xl text-ink leading-tight truncate">
                      {user?.name || 'Researcher'}
                    </h2>
                    <div className="text-xs text-muted mt-1.5 flex items-center gap-1.5">
                      <Mail size={13} className="shrink-0" />
                      <span className="font-mono">{user?.email || 'demo@nexus.local'}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {!isEditing && (
              <button
                type="button"
                onClick={handleStartEdit}
                className="self-start sm:self-center px-4 py-2 rounded-pill border border-rule text-xs font-medium text-ink hover:bg-wash transition inline-flex items-center gap-1.5 shrink-0"
              >
                <Edit3 size={13} />
                <span>Edit profile</span>
              </button>
            )}
          </div>

          {/* Avatar Choices */}
          <div className="space-y-3">
            <div>
              <h3 className="text-xs font-semibold text-ink">Avatar style</h3>
              <p className="text-[11px] text-muted mt-0.5">
                Choose an aesthetic presentation for your identity badge across navigation and workspace ledger rows.
              </p>
            </div>

            <div
              role="radiogroup"
              aria-label="Avatar style choices"
              className="grid grid-cols-2 sm:grid-cols-5 gap-3"
            >
              {AVATAR_STYLES.map((st) => {
                const isSelected = avatarStyle === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleAvatarStyleChange(st.id)}
                    className={`p-3 rounded-card border text-center transition flex flex-col items-center justify-between gap-2.5 ${
                      isSelected
                        ? 'border-accent bg-accent-wash/30 ring-2 ring-accent'
                        : 'border-rule hover:border-rule-strong bg-surface'
                    }`}
                  >
                    <div className="w-12 h-12 flex items-center justify-center">
                      <UserAvatar
                        name={isEditing ? nameInput : user?.name || 'Researcher'}
                        style={st.id}
                        size="lg"
                      />
                    </div>
                    <div>
                      <div className="text-xs font-medium text-ink">{st.label}</div>
                      <div className="text-[10px] text-muted mt-0.5 leading-tight">{st.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        {/* 2. Account Details Card */}
        <Card className="p-6 md:p-8 bg-surface border-rule space-y-4">
          <div className="border-b border-rule pb-3">
            <h3 className="font-display font-medium text-lg text-ink">Account details</h3>
            <p className="text-xs text-muted mt-0.5">
              Metadata and defaults associated with your research session authorization.
            </p>
          </div>

          <div className="space-y-3 divide-y divide-rule text-sm">
            {/* Account Role */}
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-medium text-muted flex items-center gap-2">
                <Shield size={14} />
                <span>Account role</span>
              </span>
              <StatusPill status="neutral" label={user?.role || 'student'} />
            </div>

            {/* Default Perspective */}
            <div className="flex items-center justify-between pt-3">
              <span className="text-xs font-medium text-muted flex items-center gap-2">
                <BookOpen size={14} />
                <span>Default perspective</span>
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-ink capitalize">
                  {user?.role || 'student'} audience
                </span>
                <Link
                  to="/settings#research-defaults"
                  className="text-xs font-medium text-accent-text hover:underline"
                >
                  Change in settings
                </Link>
              </div>
            </div>

            {/* Data Mode */}
            <div className="flex items-center justify-between pt-3">
              <span className="text-xs font-medium text-muted">Data mode</span>
              <StatusPill status="simulated" label="Simulated data mode" />
            </div>

            {/* Member Since */}
            <div className="flex items-center justify-between pt-3">
              <span className="text-xs font-medium text-muted flex items-center gap-2">
                <Calendar size={14} />
                <span>Member since</span>
              </span>
              <span className="text-xs font-medium text-ink">{memberSince}</span>
            </div>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
