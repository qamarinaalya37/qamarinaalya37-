import React, { useState } from 'react';
import { AppView, Language, UserProfile } from '../types';
import { UI_COPY } from '../data/i18n';

interface AppShellProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  user: UserProfile;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: AppView; icon: string; labelKey: string }> = [
  { id: 'dashboard', icon: 'dashboard', labelKey: 'navDashboard' },
  { id: 'library', icon: 'menu_book', labelKey: 'navNotes' },
  { id: 'flashcards', icon: 'style', labelKey: 'navFlashcards' },
  { id: 'quizzes', icon: 'quiz', labelKey: 'navQuizzes' },
  { id: 'ask', icon: 'chat_bubble', labelKey: 'navAsk' },
  { id: 'courses', icon: 'school', labelKey: 'navCourses' },
  { id: 'settings', icon: 'settings', labelKey: 'navSettings' },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeView,
  onNavigate,
  language,
  onLanguageChange,
  isDark,
  onToggleTheme,
  searchQuery,
  onSearchChange,
  user,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const copy = UI_COPY[language];

  const handleNav = (view: AppView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-background text-on-background relative overflow-x-hidden">
      {/* Ambient Radial Gradient Backdrop */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 no-print">
        <div className="absolute -top-36 -left-28 w-[32rem] h-[32rem] rounded-full bg-primary-container/15 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-[30rem] h-[30rem] rounded-full bg-secondary-container/12 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 w-[28rem] h-[28rem] rounded-full bg-tertiary-container/10 blur-3xl" />
      </div>

      {/* Desktop Persistent Sidebar */}
      <aside className="fixed left-0 top-0 h-screen w-64 bg-surface-glass/65 backdrop-blur-xl border-r border-outline-variant/30 z-30 hidden lg:flex flex-col justify-between p-4 no-print">
        <div>
          {/* Brand Header */}
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="w-full flex items-center gap-3 px-3 py-2 mb-6 text-left rounded-xl hover:bg-surface-bright/30 transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-primary-container/20 border border-border-luminous/15 flex items-center justify-center text-primary shrink-0">
              <span className="material-symbols-outlined text-[20px]">auto_stories</span>
            </div>
            <span className="font-display text-[19px] font-bold text-on-surface tracking-tight whitespace-nowrap">
              StudyBuddy MY
            </span>
          </button>

          {/* Navigation Links */}
          <nav aria-label="Main Navigation" className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive =
                activeView === item.id || (activeView === 'summary' && item.id === 'library');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`w-full flex items-center gap-3 py-2.5 px-3 rounded-lg text-sm transition-all duration-150 cursor-pointer ${
                    isActive
                      ? 'text-primary font-semibold bg-primary-container/15 border border-primary/25'
                      : 'text-on-surface-variant hover:bg-surface-bright/40 hover:text-on-surface border border-transparent'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[20px] ${
                      isActive ? 'material-symbols-filled' : ''
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className="whitespace-nowrap truncate">{copy[item.labelKey]}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Student Profile Footer */}
        <button
          type="button"
          onClick={() => handleNav('settings')}
          className="w-full p-3 rounded-xl bg-surface-container-low/75 border border-border-luminous/10 hover:border-border-luminous/25 flex items-center gap-3 text-left transition-all cursor-pointer"
        >
          <img
            src={user.avatar}
            alt={user.name}
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-full object-cover border border-border-luminous/20 shrink-0 bg-surface-container-high"
          />
          <div className="min-w-0">
            <p className="font-semibold text-sm text-on-surface truncate">{user.name}</p>
            <p className="text-xs text-on-surface-variant truncate">{user.program}</p>
          </div>
        </button>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] h-full bg-surface-container-low border-r border-outline-variant/30 p-4 flex flex-col justify-between z-10">
            <div>
              <div className="flex items-center justify-between px-2 py-2 mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-primary-container/20 border border-primary/30 flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined text-[18px]">auto_stories</span>
                  </div>
                  <span className="font-display text-lg font-bold text-on-surface">
                    StudyBuddy MY
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation"
                  className="p-2 rounded-lg text-on-surface-variant hover:bg-surface-bright/40"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>
              <nav className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const isActive =
                    activeView === item.id || (activeView === 'summary' && item.id === 'library');
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNav(item.id)}
                      className={`w-full flex items-center gap-3 py-2.5 px-3 rounded-lg text-sm transition-colors ${
                        isActive
                          ? 'text-primary font-semibold bg-primary-container/15'
                          : 'text-on-surface-variant hover:bg-surface-bright/40 hover:text-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                      <span>{copy[item.labelKey]}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="p-3 rounded-xl bg-surface-container/80 border border-border-luminous/10 flex items-center gap-3">
              <img
                src={user.avatar}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover border border-border-luminous/20 shrink-0"
              />
              <div className="min-w-0">
                <p className="font-semibold text-sm text-on-surface truncate">{user.name}</p>
                <p className="text-xs text-on-surface-variant truncate">{user.program}</p>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="lg:pl-64 relative z-10 min-h-screen flex flex-col">
        {/* TopNavBar */}
        <header className="sticky top-0 z-20 bg-surface-glass/65 backdrop-blur-xl border-b border-outline-variant/25 no-print">
          <div className="flex justify-between items-center w-full px-4 sm:px-6 h-16 max-w-7xl mx-auto gap-4">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className="lg:hidden w-10 h-10 rounded-lg bg-surface-container-low/70 border border-border-luminous/15 flex items-center justify-center text-on-surface shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]">menu</span>
              </button>

              <div className="relative w-full max-w-sm">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px] pointer-events-none">
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    if (
                      e.target.value.trim() &&
                      activeView !== 'library' &&
                      activeView !== 'dashboard'
                    ) {
                      onNavigate('library');
                    }
                  }}
                  placeholder={copy.searchPlaceholder}
                  className="w-full pl-9 pr-4 py-1.5 rounded-lg bg-surface-container-lowest/70 border border-border-luminous/15 text-on-surface placeholder:text-on-surface-variant/65 text-sm focus:outline-none focus:ring-2 focus:ring-primary-container transition-all"
                />
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              <div className="hidden xl:flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-amber/10 border border-accent-amber/25 text-accent-amber text-xs font-medium whitespace-nowrap">
                <span className="material-symbols-outlined text-[15px]">auto_awesome</span>
                <span>{copy.aiDisclaimer}</span>
              </div>

              {/* EN / BM Toggle */}
              <div
                aria-label="Language toggle"
                role="group"
                className="flex items-center p-0.5 rounded-full bg-surface-container-lowest/80 border border-border-luminous/15"
              >
                <button
                  type="button"
                  onClick={() => onLanguageChange('EN')}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    language === 'EN'
                      ? 'bg-secondary-container text-on-secondary-container'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => onLanguageChange('BM')}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    language === 'BM'
                      ? 'bg-secondary-container text-on-secondary-container'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  BM
                </button>
              </div>

              {/* Dark / Light Theme Toggle */}
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Toggle theme"
                className="w-9 h-9 rounded-lg bg-surface-container-low/70 border border-border-luminous/15 flex items-center justify-center text-on-surface-variant hover:bg-surface-bright/40 hover:text-on-surface transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[19px]">
                  {isDark ? 'light_mode' : 'dark_mode'}
                </span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">{children}</main>
      </div>
    </div>
  );
};
