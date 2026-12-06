import React from 'react';
import {
  AppView,
  Course,
  Flashcard,
  Language,
  QuizAttempt,
  StudyNote,
  UserProfile,
} from '../types';
import { UI_COPY } from '../data/i18n';

interface DashboardViewProps {
  user: UserProfile;
  language: Language;
  courses: Course[];
  notes: StudyNote[];
  flashcards: Flashcard[];
  quizAttempts: QuizAttempt[];
  searchQuery: string;
  onNavigate: (view: AppView) => void;
  onOpenLibraryTab: (tab: 'upload' | 'paste') => void;
  onOpenNoteSummary: (noteId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  language,
  courses,
  notes,
  flashcards,
  quizAttempts,
  searchQuery,
  onNavigate,
  onOpenLibraryTab,
  onOpenNoteSummary,
}) => {
  const copy = UI_COPY[language];
  const now = Date.now();
  const dueCards = flashcards.filter((c) => c.dueAt <= now);
  const dueDisplayCount = dueCards.length || flashcards.length;

  const filteredNotes = notes.filter((n) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      n.title.toLowerCase().includes(q) ||
      n.courseCode.toLowerCase().includes(q) ||
      n.snippet.toLowerCase().includes(q)
    );
  });

  const recentNotes = filteredNotes.slice(0, 3);

  const avgScore = quizAttempts.length
    ? Math.round(quizAttempts.reduce((acc, a) => acc + a.percentage, 0) / quizAttempts.length)
    : 84;
  const lastQuizDate = quizAttempts[0]?.completedOn ?? '14/05/2026';

  const barColors: Record<Course['color'], { text: string; bg: string }> = {
    primary: { text: 'text-primary', bg: 'bg-primary-container' },
    secondary: { text: 'text-secondary', bg: 'bg-secondary-container' },
    tertiary: { text: 'text-tertiary', bg: 'bg-tertiary-container' },
    amber: { text: 'text-accent-amber', bg: 'bg-accent-amber' },
  };

  return (
    <div className="space-y-6">
      {/* Top Bento Row: Welcome Banner + Due Flashcards Today */}
      <section className="grid grid-cols-12 gap-6">
        {/* Welcome Banner (8 cols) */}
        <div className="col-span-12 lg:col-span-8 rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-border-luminous/15 p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute right-0 top-0 w-64 h-64 bg-primary-container/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
          <div className="flex flex-wrap items-start justify-between gap-4 relative z-10">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-container/15 border border-primary/20 text-primary mb-3">
                <span className="material-symbols-outlined text-[15px]">school</span>
                <span className="text-[11px] font-semibold">
                  {user.university} • {user.program}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-[32px] font-bold text-on-surface leading-tight">
                {copy.welcomeTitle}, {user.name}!
              </h1>
              <p className="text-sm text-on-surface-variant mt-1">{copy.welcomeSub}</p>
            </div>

            {/* Study Streak Badge */}
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-surface-container-low/80 border border-accent-amber/25">
              <div className="w-10 h-10 rounded-lg bg-accent-amber/15 flex items-center justify-center text-accent-amber">
                <span className="material-symbols-outlined material-symbols-filled text-[24px]">
                  local_fire_department
                </span>
              </div>
              <div>
                <p className="font-display text-lg font-bold text-on-surface tabular-nums">
                  {user.streakDays}-Day Streak
                </p>
                <p className="text-[11px] font-semibold text-on-surface-variant">
                  {copy.streakSub}
                </p>
              </div>
            </div>
          </div>

          {/* Quick Stats Strip */}
          <div className="grid grid-cols-3 gap-4 mt-6 pt-4 border-t border-border-luminous/10 relative z-10">
            <div>
              <p className="text-[11px] font-semibold text-on-surface-variant">{copy.statCourses}</p>
              <p className="font-display text-base font-semibold text-on-surface mt-0.5 tabular-nums">
                {courses.length} Subjects
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-on-surface-variant">{copy.statNotes}</p>
              <p className="font-display text-base font-semibold text-on-surface mt-0.5 tabular-nums">
                {notes.length} Notes
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-on-surface-variant">{copy.statUpdated}</p>
              <p className="font-display text-base font-semibold text-on-surface mt-0.5 tabular-nums">
                14/05/2026
              </p>
            </div>
          </div>
        </div>

        {/* Due Flashcards Today Card (4 cols) */}
        <div className="col-span-12 lg:col-span-4 rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-border-luminous/15 p-6 flex flex-col justify-between hover:border-border-luminous/25 transition-all">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-secondary/15 text-secondary text-[11px] font-semibold mb-2">
                <span className="material-symbols-outlined text-[14px]">style</span>
                <span>{copy.flashcardsTag}</span>
              </span>
              <h2 className="font-display text-xl font-semibold text-on-surface">
                {copy.flashcardsTitle}
              </h2>
            </div>
            <span className="font-display text-[40px] leading-none font-bold text-secondary tabular-nums">
              {dueDisplayCount}
            </span>
          </div>
          <p className="text-[13px] text-on-surface-variant my-3">
            {dueCards.length > 0
              ? `${dueCards.length} cards due across CSC248 (Data Structures) and ICT200 (Database Design).`
              : `All due cards reviewed today! Practice ${flashcards.length} cards anytime.`}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('flashcards')}
            className="w-full py-2.5 px-4 rounded-lg bg-primary-container text-on-primary-container font-semibold text-sm flex items-center justify-center gap-2 hover:bg-primary transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">play_arrow</span>
            <span>{copy.flashcardsCta}</span>
          </button>
        </div>
      </section>

      {/* Quick Actions Row */}
      <section>
        <h2 className="font-display text-base font-semibold text-on-surface mb-3">
          {copy.quickActions}
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => onOpenLibraryTab('upload')}
            className="group p-4 rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-border-luminous/15 hover:border-border-luminous/25 hover:bg-surface-bright/40 flex items-center gap-3 text-left transition-all cursor-pointer"
          >
            <div className="w-10 h-10 rounded-lg bg-primary-container/20 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">upload_file</span>
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm text-on-surface truncate">{copy.qaUpload}</p>
              <p className="text-xs text-on-surface-variant truncate">{copy.qaUploadSub}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenLibraryTab('paste')}
            className="group p-4 rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-border-luminous/15 hover:border-border-luminous/25 hover:bg-surface-bright/40 flex items-center gap-3 text-left transition-all cursor-pointer"
          >
            <div className="w-10 h-10 rounded-lg bg-secondary/15 text-secondary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">content_paste</span>
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm text-on-surface truncate">{copy.qaPaste}</p>
              <p className="text-xs text-on-surface-variant truncate">{copy.qaPasteSub}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              if (notes[0]) onOpenNoteSummary(notes[0].id);
            }}
            className="group p-4 rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-border-luminous/15 hover:border-border-luminous/25 hover:bg-surface-bright/40 flex items-center gap-3 text-left transition-all cursor-pointer"
          >
            <div className="w-10 h-10 rounded-lg bg-tertiary/15 text-tertiary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm text-on-surface truncate">{copy.qaSummarise}</p>
              <p className="text-xs text-on-surface-variant truncate">{copy.qaSummariseSub}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('quizzes')}
            className="group p-4 rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-border-luminous/15 hover:border-border-luminous/25 hover:bg-surface-bright/40 flex items-center gap-3 text-left transition-all cursor-pointer"
          >
            <div className="w-10 h-10 rounded-lg bg-accent-amber/15 text-accent-amber flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">quiz</span>
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm text-on-surface truncate">{copy.qaQuiz}</p>
              <p className="text-xs text-on-surface-variant truncate">{copy.qaQuizSub}</p>
            </div>
          </button>
        </div>
      </section>

      {/* Bottom Bento Row: Recent Notes + Quiz Score & Mastery */}
      <section className="grid grid-cols-12 gap-6">
        {/* Recent Notes (7 cols) */}
        <div className="col-span-12 lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-on-surface">
              {copy.recentNotes}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="text-xs font-medium text-primary hover:underline cursor-pointer"
            >
              {copy.viewAll}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recentNotes.map((note) => {
              const badgeTone =
                note.courseCode === 'CSC248'
                  ? 'bg-primary-container/20 text-primary'
                  : note.courseCode === 'ICT200'
                    ? 'bg-secondary/15 text-secondary'
                    : 'bg-tertiary/15 text-tertiary';

              return (
                <article
                  key={note.id}
                  onClick={() => onOpenNoteSummary(note.id)}
                  className="rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-border-luminous/15 p-4 flex flex-col justify-between hover:border-border-luminous/30 transition-all cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${badgeTone}`}>
                        {note.courseCode}
                      </span>
                      <span className="text-[11px] text-on-surface-variant tabular-nums">
                        {note.updatedAt}
                      </span>
                    </div>
                    <h3 className="font-display text-sm font-semibold text-on-surface leading-snug">
                      {note.title}
                    </h3>
                    <p className="text-xs text-on-surface-variant mt-2 line-clamp-2">
                      {note.snippet}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-border-luminous/10 flex items-center justify-between text-on-surface-variant">
                    <span className="text-[11px] font-semibold text-secondary">
                      {note.flashcardCount} Flashcards
                    </span>
                    <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Quiz Score & Mastery Card (5 cols) */}
        <div className="col-span-12 lg:col-span-5 rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-border-luminous/15 p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-on-surface">
                {copy.masteryTitle}
              </h2>
              <p className="text-[13px] text-on-surface-variant tabular-nums">
                Overall average: {avgScore}%
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-tertiary/15 text-tertiary text-[11px] font-semibold">
              +6% this week
            </span>
          </div>

          <div className="space-y-4">
            {courses.slice(0, 3).map((course) => {
              const palette = barColors[course.color];
              return (
                <div key={course.code}>
                  <div className="flex justify-between text-xs font-medium mb-1.5">
                    <span className="text-on-surface">
                      {course.code} • {course.name}
                    </span>
                    <span className={`${palette.text} font-semibold tabular-nums`}>
                      {course.mastery}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-surface-container-lowest overflow-hidden">
                    <div
                      className={`h-full rounded-full ${palette.bg} transition-all duration-300`}
                      style={{ width: `${course.mastery}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-border-luminous/10 flex items-center justify-between text-xs text-on-surface-variant">
            <span>Last quiz: {lastQuizDate}</span>
            <button
              type="button"
              onClick={() => onNavigate('quizzes')}
              className="text-tertiary font-medium hover:underline cursor-pointer tabular-nums"
            >
              {quizAttempts.length} {quizAttempts.length === 1 ? 'Quiz' : 'Quizzes'} Completed
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
