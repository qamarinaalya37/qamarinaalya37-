import React, { useState } from 'react';
import { Language } from '../types';
import { UI_COPY } from '../data/i18n';
import { DEMO_USERS } from '../data/seedData';
import { signInWithGoogle } from '../firebase/client';

interface LandingAuthViewProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onAuthenticate: (email: string, name?: string) => void;
  onShowToast: (msg: string) => void;
}

export const LandingAuthView: React.FC<LandingAuthViewProps> = ({
  language,
  onLanguageChange,
  onAuthenticate,
  onShowToast,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('aina.student@example.com');
  const [password, setPassword] = useState('StudyBuddy123!');
  const [demoFilled, setDemoFilled] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const copy = UI_COPY[language];

  const handleDemoFill = (demoEmail: string, demoPass: string) => {
    setAuthMode('login');
    setEmail(demoEmail);
    setPassword(demoPass);
    setDemoFilled(true);
    setTimeout(() => setDemoFilled(false), 2000);
    onShowToast(`Demo account filled: ${demoEmail}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    onAuthenticate(email.trim(), authMode === 'signup' ? fullName.trim() : undefined);
  };

  const handleGoogleAuth = async () => {
    if (isGoogleLoading) return;
    setIsGoogleLoading(true);
    try {
      const signedInUser = await signInWithGoogle();
      onShowToast(`Signed in with Google (${signedInUser.email || 'Cloud Sync active'})`);
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Google sign-in popup was closed'
          : err instanceof Error
            ? err.message
            : 'Unable to sign in with Google';
      onShowToast(msg);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="bg-surface text-on-surface min-h-screen relative overflow-x-hidden antialiased">
      {/* Ambient Background Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-primary-container/20 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-80 h-80 rounded-full bg-secondary-container/15 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 w-96 h-96 rounded-full bg-tertiary-container/15 blur-3xl" />
      </div>

      {/* Header */}
      <header className="w-full max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pt-6 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-container/20 border border-border-luminous/15 backdrop-blur-xl flex items-center justify-center text-primary">
            <span className="material-symbols-outlined material-symbols-filled">school</span>
          </div>
          <div>
            <span className="font-display text-xl font-bold text-on-surface tracking-tight block leading-none">
              StudyBuddy MY
            </span>
            <span className="text-[11px] font-semibold tracking-wide text-secondary">
              {copy.tagline}
            </span>
          </div>
        </div>

        <div
          aria-label="Language toggle"
          role="group"
          className="flex items-center bg-surface-glass/60 backdrop-blur-xl border border-border-luminous/15 rounded-full p-1 shadow-sm"
        >
          <button
            type="button"
            onClick={() => onLanguageChange('EN')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              language === 'EN'
                ? 'bg-secondary text-on-secondary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange('BM')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              language === 'BM'
                ? 'bg-secondary text-on-secondary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            BM
          </button>
        </div>
      </header>

      {/* Main Hero & Auth Card */}
      <main className="w-full max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Hero + Feature Cards */}
          <section className="lg:col-span-7 space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-glass/60 backdrop-blur-xl border border-border-luminous/15 text-secondary text-xs font-medium">
                <span className="material-symbols-outlined text-base">auto_awesome</span>
                <span>{copy.heroBadge}</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[40px] lg:leading-[48px] font-bold tracking-tight text-on-surface text-balance">
                {copy.heroTitle}
              </h1>
              <p className="text-base leading-relaxed text-on-surface-variant max-w-2xl">
                {copy.heroSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-border-luminous/15 hover:border-border-luminous/25 transition-all">
                <div className="w-10 h-10 rounded-lg bg-secondary/15 border border-secondary/30 flex items-center justify-center text-secondary mb-4">
                  <span className="material-symbols-outlined">translate</span>
                </div>
                <h2 className="font-display text-base font-semibold text-on-surface mb-1.5">
                  {copy.feat1Title}
                </h2>
                <p className="text-[13px] leading-relaxed text-on-surface-variant">
                  {copy.feat1Desc}
                </p>
              </div>

              <div className="p-5 rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-border-luminous/15 hover:border-border-luminous/25 transition-all">
                <div className="w-10 h-10 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary mb-4">
                  <span className="material-symbols-outlined">style</span>
                </div>
                <h2 className="font-display text-base font-semibold text-on-surface mb-1.5">
                  {copy.feat2Title}
                </h2>
                <p className="text-[13px] leading-relaxed text-on-surface-variant">
                  {copy.feat2Desc}
                </p>
              </div>

              <div className="p-5 rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-border-luminous/15 hover:border-border-luminous/25 transition-all">
                <div className="w-10 h-10 rounded-lg bg-tertiary/15 border border-tertiary/30 flex items-center justify-center text-tertiary mb-4">
                  <span className="material-symbols-outlined">quiz</span>
                </div>
                <h2 className="font-display text-base font-semibold text-on-surface mb-1.5">
                  {copy.feat3Title}
                </h2>
                <p className="text-[13px] leading-relaxed text-on-surface-variant">
                  {copy.feat3Desc}
                </p>
              </div>

              <div className="p-5 rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-border-luminous/15 hover:border-border-luminous/25 transition-all">
                <div className="w-10 h-10 rounded-lg bg-accent-amber/15 border border-accent-amber/30 flex items-center justify-center text-accent-amber mb-4">
                  <span className="material-symbols-outlined">chat_bubble</span>
                </div>
                <h2 className="font-display text-base font-semibold text-on-surface mb-1.5">
                  {copy.feat4Title}
                </h2>
                <p className="text-[13px] leading-relaxed text-on-surface-variant">
                  {copy.feat4Desc}
                </p>
              </div>
            </div>
          </section>

          {/* Right Auth Card */}
          <section className="lg:col-span-5">
            <div className="p-6 sm:p-8 rounded-xl bg-surface-glass/70 backdrop-blur-2xl border border-border-luminous/20 shadow-2xl space-y-6">
              <div className="grid grid-cols-2 p-1 rounded-lg bg-surface-container-lowest/70 border border-border-luminous/10">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`py-2 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-primary-container text-on-primary-container'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {copy.loginTab}
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('signup')}
                  className={`py-2 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                    authMode === 'signup'
                      ? 'bg-primary-container text-on-primary-container'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {copy.signupTab}
                </button>
              </div>

              <div className="space-y-1">
                <h2 className="font-display text-2xl font-semibold text-on-surface">
                  {authMode === 'login' ? copy.loginHeading : copy.signupHeading}
                </h2>
                <p className="text-[13px] text-on-surface-variant">
                  {authMode === 'login' ? copy.loginSubheading : copy.signupSubheading}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {authMode === 'signup' && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="fullname"
                      className="block text-xs font-medium text-on-surface-variant"
                    >
                      {copy.fullNameLabel}
                    </label>
                    <input
                      id="fullname"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Aina Sofea"
                      required
                      className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-lowest/70 border border-border-luminous/15 text-on-surface placeholder-outline text-sm focus:outline-none focus:ring-2 focus:ring-primary-container"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="email"
                    className="block text-xs font-medium text-on-surface-variant"
                  >
                    {copy.emailLabel}
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="aina.student@example.com"
                    required
                    className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-lowest/70 border border-border-luminous/15 text-on-surface placeholder-outline text-sm focus:outline-none focus:ring-2 focus:ring-primary-container"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="block text-xs font-medium text-on-surface-variant"
                    >
                      {copy.passwordLabel}
                    </label>
                    {authMode === 'login' && (
                      <button
                        type="button"
                        onClick={() =>
                          onShowToast('Password reset link sent to your university email')
                        }
                        className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                      >
                        {copy.forgotPassword}
                      </button>
                    )}
                  </div>
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-lowest/70 border border-border-luminous/15 text-on-surface placeholder-outline text-sm focus:outline-none focus:ring-2 focus:ring-primary-container"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-lg bg-primary-container hover:bg-primary text-on-primary-container font-semibold text-base transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary-container/20 cursor-pointer"
                >
                  <span>{authMode === 'login' ? copy.loginButton : copy.signupButton}</span>
                  <span className="material-symbols-outlined text-lg">arrow_forward</span>
                </button>
              </form>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-outline-variant/40" />
                <span className="flex-shrink mx-3 text-[11px] font-semibold text-outline">
                  {copy.orDivider}
                </span>
                <div className="flex-grow border-t border-outline-variant/40" />
              </div>

              <button
                type="button"
                disabled={isGoogleLoading}
                onClick={() => void handleGoogleAuth()}
                className="w-full py-2.5 px-4 rounded-lg bg-surface-container-high/60 hover:bg-surface-bright/60 disabled:opacity-60 border border-border-luminous/15 text-on-surface text-sm font-medium transition-all flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <svg aria-hidden="true" className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    fill="#EA4335"
                  />
                </svg>
                <span>{isGoogleLoading ? 'Connecting with Google...' : copy.googleButton}</span>
              </button>

              {/* Demo Accounts (Dev Mode) */}
              <div className="pt-4 border-t border-outline-variant/30 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-on-surface-variant flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-sm text-secondary">
                      terminal
                    </span>
                    <span>{copy.demoTitle}</span>
                  </span>
                  {demoFilled && (
                    <span className="text-[11px] font-semibold text-tertiary">Filled!</span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {Object.entries(DEMO_USERS).map(([demoEmail, profile]) => {
                    const accentClass =
                      profile.role === 'Student'
                        ? 'text-primary'
                        : profile.role === 'Lecturer'
                          ? 'text-secondary'
                          : 'text-accent-amber';
                    const pass =
                      profile.role === 'Student'
                        ? 'StudyBuddy123!'
                        : profile.role === 'Lecturer'
                          ? 'Lecturer123!'
                          : 'Admin123!';
                    return (
                      <button
                        key={demoEmail}
                        type="button"
                        onClick={() => handleDemoFill(demoEmail, pass)}
                        className="px-2.5 py-2 rounded-lg bg-surface-container-lowest/60 hover:bg-surface-bright/50 border border-border-luminous/10 text-left transition-all cursor-pointer"
                      >
                        <span className={`block text-xs font-semibold ${accentClass}`}>
                          {profile.role}
                        </span>
                        <span className="block text-[11px] text-on-surface-variant truncate">
                          {demoEmail}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="text-[11px] font-medium text-outline text-center flex items-center justify-center gap-1.5">
                <span className="material-symbols-outlined text-sm text-secondary">
                  verified_user
                </span>
                <span>{copy.aiDisclaimer}</span>
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
