import React, { useEffect, useState } from 'react';
import { AppView, Course, Flashcard, Language, StudyNote, UserProfile } from '../types';
import { sanitizeCourseCode } from '../firebase/firestoreService';

interface CoursesViewProps {
  courses: Course[];
  notes: StudyNote[];
  flashcards: Flashcard[];
  onAddCourse: (course: Course) => void;
  onNavigate: (view: AppView) => void;
  onSelectNoteForSummary: (noteId: string) => void;
  onShowToast: (msg: string) => void;
}

export const CoursesView: React.FC<CoursesViewProps> = ({
  courses,
  notes,
  flashcards,
  onAddCourse,
  onNavigate,
  onSelectNoteForSummary,
  onShowToast,
}) => {
  const [showAdd, setShowAdd] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [lecturer, setLecturer] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    const cleanCode = sanitizeCourseCode(code);
    const colors: Course['color'][] = ['primary', 'secondary', 'tertiary', 'amber'];
    onAddCourse({
      code: cleanCode,
      name: name.trim(),
      lecturer: lecturer.trim() || 'Faculty Lecturer',
      color: colors[courses.length % colors.length],
      mastery: 0,
    });
    setCode('');
    setName('');
    setLecturer('');
    setShowAdd(false);
    onShowToast(`Added course ${cleanCode}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-on-surface">My Courses</h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Semester 2 (2025/2026) enrolled Malaysian university subjects and mastery tracking.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((s) => !s)}
          className="px-4 py-2 rounded-lg bg-primary-container text-on-primary-container text-xs font-semibold flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          <span>Add Course</span>
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleCreate} className="glass-panel rounded-xl p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-on-surface">
            Enrol New Course
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Course Code (e.g. CSC301)"
              className="rounded-lg bg-surface-container-lowest/80 border border-border-luminous/15 px-3.5 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
            />
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Course Title (e.g. Algorithm Design)"
              className="rounded-lg bg-surface-container-lowest/80 border border-border-luminous/15 px-3.5 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
            />
            <input
              type="text"
              value={lecturer}
              onChange={(e) => setLecturer(e.target.value)}
              placeholder="Lecturer Name"
              className="rounded-lg bg-surface-container-lowest/80 border border-border-luminous/15 px-3.5 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-4 py-2 rounded-lg bg-surface-container-high text-on-surface-variant text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-secondary-container text-on-secondary-container text-xs font-semibold cursor-pointer"
            >
              Save Course
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {courses.map((course) => {
          const courseNotes = notes.filter((n) => n.courseCode === course.code);
          const courseCards = flashcards.filter((f) => f.courseCode === course.code);
          return (
            <div key={course.code} className="glass-panel rounded-xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="px-2.5 py-0.5 rounded-full bg-primary/15 border border-primary/30 text-primary text-[11px] font-semibold">
                    {course.code}
                  </span>
                  <h2 className="font-display text-xl font-bold text-on-surface mt-2">
                    {course.name}
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Lecturer: {course.lecturer}
                  </p>
                </div>
                <span className="font-display text-2xl font-bold text-tertiary tabular-nums">
                  {course.mastery}%
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-surface-container-lowest overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary-container to-secondary"
                  style={{ width: `${course.mastery}%` }}
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-outline-variant/25 text-xs text-on-surface-variant">
                <span className="tabular-nums">
                  {courseNotes.length} Notes · {courseCards.length} Flashcards
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (courseNotes[0]) {
                        onSelectNoteForSummary(courseNotes[0].id);
                      } else {
                        onNavigate('library');
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-surface-container-high/70 hover:bg-primary-container/25 text-on-surface font-medium transition-colors cursor-pointer"
                  >
                    Open Notes
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('quizzes')}
                    className="px-3 py-1.5 rounded-lg bg-secondary/15 text-secondary font-medium hover:bg-secondary/25 transition-colors cursor-pointer"
                  >
                    Practice Quiz
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface SettingsViewProps {
  user: UserProfile;
  language: Language;
  isDark: boolean;
  onUpdateUser: (next: UserProfile) => void;
  onLanguageChange: (lang: Language) => void;
  onToggleTheme: () => void;
  onResetDemoData: () => void;
  onSignOut: () => void;
  onShowToast: (msg: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  language,
  isDark,
  onUpdateUser,
  onLanguageChange,
  onToggleTheme,
  onResetDemoData,
  onSignOut,
  onShowToast,
}) => {
  const [name, setName] = useState(user.name);
  const [program, setProgram] = useState(user.program);
  const [university, setUniversity] = useState(user.university);

  useEffect(() => {
    setName(user.name);
    setProgram(user.program);
    setUniversity(user.university);
  }, [user.name, user.program, user.university]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateUser({
      ...user,
      name: name.trim() || user.name,
      program: program.trim() || user.program,
      university: university.trim() || user.university,
    });
    onShowToast('Student profile saved');
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-on-surface">Settings</h1>
        <p className="text-sm text-on-surface-variant mt-1">
          Manage your student profile, bilingual EN/BM preference, theme, and session.
        </p>
      </div>

      {/* Profile Form */}
      <form onSubmit={handleSaveProfile} className="glass-panel rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-4 pb-4 border-b border-outline-variant/30">
          <img
            src={user.avatar}
            alt={user.name}
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-full object-cover border border-border-luminous/20"
          />
          <div>
            <h2 className="font-display text-xl font-bold text-on-surface">{user.name}</h2>
            <p className="text-xs text-on-surface-variant">
              {user.email} · {user.role}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-on-surface-variant">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg bg-surface-container-lowest/80 border border-border-luminous/15 px-3.5 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-on-surface-variant">
              Academic Program
            </label>
            <input
              type="text"
              value={program}
              onChange={(e) => setProgram(e.target.value)}
              className="w-full rounded-lg bg-surface-container-lowest/80 border border-border-luminous/15 px-3.5 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
            />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <label className="block text-xs font-medium text-on-surface-variant">University</label>
            <input
              type="text"
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              className="w-full rounded-lg bg-surface-container-lowest/80 border border-border-luminous/15 px-3.5 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-primary-container text-on-primary-container text-xs font-semibold cursor-pointer"
          >
            Save Changes
          </button>
        </div>
      </form>

      {/* Preferences */}
      <section className="glass-panel rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-on-surface">
          Study Preferences
        </h2>

        <div className="flex items-center justify-between py-2 border-b border-outline-variant/20">
          <div>
            <p className="text-sm font-medium text-on-surface">Interface & AI Output Language</p>
            <p className="text-xs text-on-surface-variant">
              Switch between English and Bahasa Malaysia across summaries, flashcards, and tutor.
            </p>
          </div>
          <div className="flex items-center p-0.5 rounded-full bg-surface-container-lowest/80 border border-border-luminous/15">
            <button
              type="button"
              onClick={() => onLanguageChange('EN')}
              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                language === 'EN'
                  ? 'bg-secondary-container text-on-secondary-container'
                  : 'text-on-surface-variant'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange('BM')}
              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                language === 'BM'
                  ? 'bg-secondary-container text-on-secondary-container'
                  : 'text-on-surface-variant'
              }`}
            >
              BM
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between py-2">
          <div>
            <p className="text-sm font-medium text-on-surface">Appearance Theme</p>
            <p className="text-xs text-on-surface-variant">
              Toggle between Dark Glassmorphism and Light Mode.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="px-4 py-2 rounded-lg bg-surface-container-high border border-border-luminous/15 text-xs font-medium text-on-surface flex items-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">
              {isDark ? 'dark_mode' : 'light_mode'}
            </span>
            <span>{isDark ? 'Dark Mode' : 'Light Mode'}</span>
          </button>
        </div>
      </section>

      {/* Account & Data */}
      <section className="glass-panel rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onResetDemoData}
          className="px-4 py-2 rounded-lg bg-surface-container-high border border-border-luminous/15 text-xs font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
        >
          Reset Sample Study Data
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="px-5 py-2 rounded-lg bg-accent-rose/15 border border-accent-rose/35 text-accent-rose text-xs font-semibold flex items-center gap-2 hover:bg-accent-rose/25 transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">logout</span>
          <span>Sign Out</span>
        </button>
      </section>
    </div>
  );
};
