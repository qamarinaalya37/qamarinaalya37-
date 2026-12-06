import React, { useEffect, useState } from 'react';
import {
  Language,
  QuizAttempt,
  QuizDefinition,
  RubricResultItem,
  StudyNote,
} from '../types';
import { UI_COPY } from '../data/i18n';
import { formatDuration } from '../utils/sm2';

interface QuizViewProps {
  language: Language;
  notes: StudyNote[];
  selectedNoteId: string;
  activeQuiz: QuizDefinition;
  latestAttempt: QuizAttempt;
  onSetActiveQuiz: (quiz: QuizDefinition) => void;
  onRecordAttempt: (attempt: QuizAttempt) => void;
  onAskMyNotes: (noteId: string) => void;
  onShowToast: (msg: string) => void;
}

export const QuizView: React.FC<QuizViewProps> = ({
  language,
  notes,
  selectedNoteId,
  activeQuiz,
  latestAttempt,
  onSetActiveQuiz,
  onRecordAttempt,
  onAskMyNotes,
  onShowToast,
}) => {
  const copy = UI_COPY[language];
  const [viewMode, setViewMode] = useState<'results' | 'taking'>('results');
  const [objectiveAnswers, setObjectiveAnswers] = useState<Record<string, number>>({});
  const [structuredAnswer, setStructuredAnswer] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGrading, setIsGrading] = useState(false);
  const [targetNoteId, setTargetNoteId] = useState(selectedNoteId);

  useEffect(() => {
    setTargetNoteId(selectedNoteId);
  }, [selectedNoteId]);

  useEffect(() => {
    if (viewMode !== 'taking') return;
    const timer = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [viewMode]);

  const startRetake = () => {
    setObjectiveAnswers({});
    setStructuredAnswer('');
    setElapsedSeconds(0);
    setViewMode('taking');
  };

  const handleGenerateAiQuiz = async () => {
    const note = notes.find((n) => n.id === targetNoteId) ?? notes[0];
    if (!note) return;
    setIsGenerating(true);
    try {
      const resp = await fetch('/api/gemini/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: note.title,
          courseCode: note.courseCode,
          content: note.content,
          language,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to generate quiz');

      const generatedQuiz: QuizDefinition = {
        id: `quiz-${note.id}-${Date.now()}`,
        noteId: note.id,
        courseCode: note.courseCode,
        courseName: `${note.courseCode} • ${note.title}`,
        title: data.quizTitle || `${note.courseCode} Practice Test`,
        partA: data.partA || [],
        partB: data.partB,
      };
      onSetActiveQuiz(generatedQuiz);
      setObjectiveAnswers({});
      setStructuredAnswer('');
      setElapsedSeconds(0);
      setViewMode('taking');
      onShowToast(`Generated Exam-Pattern Quiz for ${note.courseCode}`);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Quiz generation failed');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGrading(true);

    try {
      // Grade Part A
      let partAScore = 0;
      const weakTopics: string[] = [];
      for (const q of activeQuiz.partA) {
        if (objectiveAnswers[q.id] === q.correctIndex) {
          partAScore += 1;
        } else {
          weakTopics.push(q.topic);
        }
      }

      // Grade Part B via Gemini Rubric Grading
      let rubricResults: RubricResultItem[] = activeQuiz.partB.rubricItems.map((c) => ({
        criterion: c,
        awarded: false,
      }));
      try {
        const resp = await fetch('/api/gemini/grade-quiz', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: activeQuiz.partB.question,
            rubricItems: activeQuiz.partB.rubricItems,
            studentAnswer: structuredAnswer,
          }),
        });
        const graded = await resp.json();
        if (resp.ok && Array.isArray(graded.results)) {
          rubricResults = graded.results;
        }
      } catch {
        // Fallback deterministic keyword check only if server call throws network error
        const lower = structuredAnswer.toLowerCase();
        rubricResults = activeQuiz.partB.rubricItems.map((c) => {
          const keywords = c
            .toLowerCase()
            .split(/\W+/)
            .filter((w) => w.length > 4);
          const hits = keywords.filter((kw) => lower.includes(kw)).length;
          return { criterion: c, awarded: hits >= 2 };
        });
      }

      const partBScore = rubricResults.filter((r) => r.awarded).length;
      if (partBScore < activeQuiz.partB.totalMarks) {
        weakTopics.push('Structured Rubric Completeness');
      }

      const totalEarned = partAScore + partBScore;
      const totalPossible = activeQuiz.partA.length + activeQuiz.partB.totalMarks;
      const pct = totalPossible > 0 ? Math.round((totalEarned / totalPossible) * 100) : 0;

      const attempt: QuizAttempt = {
        id: `attempt-${Date.now()}`,
        quizId: activeQuiz.id,
        courseCode: activeQuiz.courseCode,
        courseName: activeQuiz.courseName,
        quizTitle: activeQuiz.title,
        completedOn: new Date().toLocaleDateString('en-GB'),
        timeTakenSeconds: Math.max(12, elapsedSeconds),
        objectiveAnswers,
        structuredAnswer: structuredAnswer.trim() || '(No response submitted)',
        rubricResults,
        scoreEarned: totalEarned,
        scoreTotal: totalPossible,
        percentage: pct,
        weakTopics: Array.from(new Set(weakTopics)),
        partA: activeQuiz.partA,
        partB: activeQuiz.partB,
      };

      onRecordAttempt(attempt);
      setViewMode('results');
      onShowToast(`Quiz graded: ${totalEarned}/${totalPossible} (${pct}%)`);
    } finally {
      setIsGrading(false);
    }
  };

  if (viewMode === 'taking') {
    return (
      <form onSubmit={handleSubmitQuiz} className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-on-surface-variant">
              <span>Quizzes</span>
              <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              <span>{activeQuiz.courseName}</span>
              <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              <span className="text-secondary">Active Test</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-on-surface">
              {activeQuiz.title}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3.5 py-2 rounded-xl glass-panel flex items-center gap-2 text-xs font-semibold text-secondary tabular-nums">
              <span className="material-symbols-outlined text-[18px]">timer</span>
              <span>{formatDuration(elapsedSeconds)}</span>
            </div>
            <button
              type="button"
              onClick={() => setViewMode('results')}
              className="px-4 py-2 rounded-lg bg-surface-container-high/70 border border-border-luminous/15 text-xs font-medium text-on-surface cursor-pointer"
            >
              View Last Results
            </button>
          </div>
        </div>

        {/* Part A Interactive */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 rounded-lg bg-secondary/15 text-secondary text-[11px] font-semibold">
                Part A
              </span>
              <h2 className="font-display text-xl font-semibold text-on-surface">
                {copy.partAHeading}
              </h2>
            </div>
            <span className="text-xs text-on-surface-variant tabular-nums">
              {Object.keys(objectiveAnswers).length} / {activeQuiz.partA.length} Answered
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {activeQuiz.partA.map((q, idx) => (
              <article key={q.id} className="glass-panel rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-container-highest text-on-surface-variant text-[11px] font-semibold">
                    Q{idx + 1} · {q.type}
                  </span>
                  <span className="text-[11px] text-on-surface-variant">1 Mark</span>
                </div>
                <p className="font-display text-base font-semibold text-on-surface">{q.question}</p>
                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const selected = objectiveAnswers[q.id] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() =>
                          setObjectiveAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                        }
                        className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm transition-all cursor-pointer ${
                          selected
                            ? 'bg-primary-container/25 border-primary text-on-surface font-medium'
                            : 'bg-surface-container-lowest/50 border-outline-variant/30 text-on-surface-variant hover:border-border-luminous/30'
                        }`}
                      >
                        {q.type === 'MCQ' ? `${String.fromCharCode(65 + optIdx)}. ` : ''}
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Part B Interactive */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 rounded-lg bg-primary-container/20 text-primary text-[11px] font-semibold">
                Part B
              </span>
              <h2 className="font-display text-xl font-semibold text-on-surface">
                Structured [{activeQuiz.partB.totalMarks} marks]
              </h2>
            </div>
          </div>

          <div className="glass-panel rounded-xl p-6 space-y-4">
            <p className="font-display text-lg font-semibold text-on-surface">
              {activeQuiz.partB.question}
            </p>
            <textarea
              rows={5}
              value={structuredAnswer}
              onChange={(e) => setStructuredAnswer(e.target.value)}
              placeholder="Write your structured answer addressing key definitions, time complexities, or examples..."
              className="w-full rounded-xl bg-surface-container-lowest/80 border border-border-luminous/15 p-4 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:ring-2 focus:ring-primary-container"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isGrading}
                className="px-6 py-2.5 rounded-lg bg-primary-container text-on-primary-container text-sm font-semibold flex items-center gap-2 hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">fact_check</span>
                <span>{isGrading ? 'Grading against Rubric...' : 'Submit & Grade Quiz'}</span>
              </button>
            </div>
          </div>
        </section>
      </form>
    );
  }

  // RESULTS VIEW (Faithful Stitch Quiz_Taker___Results.html)
  const circumference = 2 * Math.PI * 34; // ~213.6
  const dashOffset = circumference - (latestAttempt.percentage / 100) * circumference;
  const partBScore = latestAttempt.rubricResults.filter((r) => r.awarded).length;
  const gradeLabel =
    latestAttempt.percentage >= 80
      ? 'Distinction'
      : latestAttempt.percentage >= 65
        ? 'Merit'
        : 'Pass';

  return (
    <div className="space-y-6">
      {/* Page Header & Breadcrumb */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-on-surface-variant text-xs font-medium">
            <span>Quizzes</span>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <span>{latestAttempt.courseName}</span>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <span className="text-secondary">Results</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl sm:text-[32px] font-bold text-on-surface">
              {latestAttempt.quizTitle}
            </h1>
            <span className="px-3 py-1 rounded-full bg-primary-container/20 border border-primary/30 text-primary text-[11px] font-semibold">
              Exam-Pattern Mode
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Note for AI Quiz"
            value={targetNoteId}
            onChange={(e) => setTargetNoteId(e.target.value)}
            className="bg-surface-glass/60 border border-border-luminous/15 rounded-lg px-3 py-2 text-xs text-on-surface focus:outline-none"
          >
            {notes.map((n) => (
              <option key={n.id} value={n.id} className="bg-surface-container text-on-surface">
                {n.courseCode}: {n.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={isGenerating}
            onClick={handleGenerateAiQuiz}
            className="px-3.5 py-2 rounded-lg bg-secondary/15 border border-secondary/35 text-secondary hover:bg-secondary/25 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[17px]">auto_awesome</span>
            <span>{isGenerating ? 'Generating...' : copy.newAiQuiz}</span>
          </button>

          <button
            type="button"
            onClick={startRetake}
            className="px-4 py-2 rounded-lg bg-surface-glass/60 border border-border-luminous/15 text-on-surface hover:bg-surface-bright/40 text-xs font-medium flex items-center gap-2 transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">refresh</span>
            <span>{copy.retakeQuiz}</span>
          </button>

          <button
            type="button"
            onClick={() => onAskMyNotes(targetNoteId)}
            className="px-4 py-2 rounded-lg bg-primary-container text-on-primary-container hover:opacity-90 text-xs font-semibold flex items-center gap-2 transition-all shadow-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">chat_bubble</span>
            <span>{copy.askNotesBtn}</span>
          </button>
        </div>
      </div>

      {/* Top Summary Banner (Bento Glassmorphism) */}
      <section className="glass-panel rounded-xl p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Score Block */}
        <div className="md:col-span-4 flex items-center gap-5 md:border-r md:border-outline-variant/30 md:pr-6">
          <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                fill="none"
                r="34"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="7"
              />
              <circle
                cx="40"
                cy="40"
                fill="none"
                r="34"
                stroke="#4edea3"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
                strokeWidth="7"
              />
            </svg>
            <span className="absolute font-display text-lg font-bold text-tertiary tabular-nums">
              {latestAttempt.percentage}%
            </span>
          </div>
          <div>
            <p className="text-xs font-medium text-on-surface-variant">{copy.finalScore}</p>
            <p className="font-display text-4xl font-bold text-on-surface leading-tight tabular-nums">
              {latestAttempt.scoreEarned}
              <span className="text-on-surface-variant text-2xl font-semibold">
                /{latestAttempt.scoreTotal}
              </span>
            </p>
            <span className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-tertiary/15 text-tertiary text-[11px] font-semibold">
              <span className="material-symbols-outlined text-[14px]">verified</span>
              {gradeLabel}
            </span>
          </div>
        </div>

        {/* Time Taken & Metadata */}
        <div className="md:col-span-3 space-y-3 md:border-r md:border-outline-variant/30 md:pr-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-secondary/15 text-secondary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">timer</span>
            </div>
            <div>
              <p className="text-xs text-on-surface-variant">{copy.timeTaken}</p>
              <p className="font-display text-base font-semibold text-on-surface tabular-nums">
                {formatDuration(latestAttempt.timeTakenSeconds)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">calendar_today</span>
            </div>
            <div>
              <p className="text-xs text-on-surface-variant">{copy.completedOn}</p>
              <p className="font-display text-base font-semibold text-on-surface tabular-nums">
                {latestAttempt.completedOn}
              </p>
            </div>
          </div>
        </div>

        {/* Weak Topics */}
        <div className="md:col-span-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-on-surface-variant flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px] text-accent-amber">
                warning
              </span>
              {copy.weakTopics}
            </p>
            <span className="text-[11px] font-semibold text-on-surface-variant tabular-nums">
              {latestAttempt.weakTopics.length}{' '}
              {latestAttempt.weakTopics.length === 1 ? 'topic' : 'topics'} flagged
            </span>
          </div>
          {latestAttempt.weakTopics.length === 0 ? (
            <p className="text-xs text-tertiary font-medium">
              No weak topics flagged — full mastery across all questions!
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {latestAttempt.weakTopics.map((topic, idx) => (
                <span
                  key={topic}
                  className={`px-3 py-1.5 rounded-full border text-xs font-medium flex items-center gap-1.5 ${
                    idx % 2 === 0
                      ? 'bg-accent-amber/15 border-accent-amber/30 text-accent-amber'
                      : 'bg-accent-rose/15 border-accent-rose/30 text-accent-rose'
                  }`}
                >
                  {topic}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Part A: Objective (MCQ & True/False) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-lg bg-secondary/15 text-secondary text-[11px] font-semibold">
              Part A
            </span>
            <h2 className="font-display text-2xl font-semibold text-on-surface">
              {copy.partAHeading}
            </h2>
          </div>
          <span className="text-xs text-on-surface-variant tabular-nums">
            {latestAttempt.partA.length} / {latestAttempt.partA.length} Questions Reviewed
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {latestAttempt.partA.map((q, idx) => {
            const chosen = latestAttempt.objectiveAnswers[q.id];
            const isCorrect = chosen === q.correctIndex;

            return (
              <article key={q.id} className="glass-panel rounded-xl p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-container-highest text-on-surface-variant text-[11px] font-semibold">
                    Q{idx + 1} · {q.type}
                  </span>
                  {isCorrect ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-tertiary/15 text-tertiary text-[11px] font-semibold flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">check_circle</span>
                      1/1 Mark
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-accent-rose/15 text-accent-rose text-[11px] font-semibold flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">cancel</span>
                      0/1 Mark
                    </span>
                  )}
                </div>

                <p className="font-display text-base font-semibold text-on-surface">
                  {q.question}
                </p>

                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const isUserPick = chosen === optIdx;
                    const isRightOption = q.correctIndex === optIdx;
                    let rowClass =
                      'bg-surface-container-lowest/50 border-outline-variant/30 text-on-surface-variant';
                    let badgeText: string | null = null;

                    if (isRightOption) {
                      rowClass = 'bg-tertiary/15 border-tertiary/40 text-tertiary';
                      badgeText = isUserPick ? 'Your Answer' : 'Correct Answer';
                    } else if (isUserPick && !isRightOption) {
                      rowClass = 'bg-accent-rose/15 border-accent-rose/40 text-accent-rose';
                      badgeText = 'Your Answer';
                    }

                    return (
                      <div
                        key={optIdx}
                        className={`px-3.5 py-2.5 rounded-lg border text-sm flex items-center justify-between gap-2 ${rowClass}`}
                      >
                        <span>
                          {q.type === 'MCQ' ? `${String.fromCharCode(65 + optIdx)}. ` : ''}
                          {opt}
                        </span>
                        {badgeText && (
                          <span className="text-[11px] font-semibold shrink-0">{badgeText}</span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="p-3.5 rounded-lg bg-surface-container-low/80 border border-border-luminous/10 space-y-1">
                  <p className="text-[11px] font-semibold text-secondary flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[15px]">lightbulb</span>
                    Explanation
                  </p>
                  <p className="text-[13px] text-on-surface-variant leading-relaxed">
                    {q.explanation}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Part B: Structured [5 marks] */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-lg bg-primary-container/20 text-primary text-[11px] font-semibold">
              Part B
            </span>
            <h2 className="font-display text-2xl font-semibold text-on-surface">
              {copy.partBHeading}
            </h2>
          </div>
          <span className="px-3 py-1 rounded-full bg-tertiary/15 text-tertiary text-xs font-semibold tabular-nums">
            {partBScore} / {latestAttempt.partB.totalMarks} Marks Awarded
          </span>
        </div>

        <div className="glass-panel rounded-xl p-6 space-y-6">
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-on-surface-variant">
              Question {latestAttempt.partA.length + 1} [{latestAttempt.partB.totalMarks} Marks]
            </span>
            <h3 className="font-display text-xl font-semibold text-on-surface">
              {latestAttempt.partB.question}
            </h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Student Answer */}
            <div className="lg:col-span-6 space-y-2.5">
              <p className="text-xs font-medium text-on-surface-variant flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]">edit_note</span>
                Your Answer
              </p>
              <div className="p-4 rounded-xl bg-surface-container-lowest/70 border border-border-luminous/10 text-sm text-on-surface leading-relaxed whitespace-pre-wrap">
                {latestAttempt.structuredAnswer}
              </div>
            </div>

            {/* Itemized Marking Scheme Checklist */}
            <div className="lg:col-span-6 space-y-2.5">
              <p className="text-xs font-medium text-on-surface-variant flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-secondary">
                  fact_check
                </span>
                {copy.markingScheme}
              </p>
              <div className="space-y-2">
                {latestAttempt.rubricResults.map((item, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start gap-3 p-2.5 rounded-lg border ${
                      item.awarded
                        ? 'bg-tertiary/10 border-tertiary/25'
                        : 'bg-accent-amber/10 border-accent-amber/30'
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[18px] mt-0.5 ${
                        item.awarded ? 'material-symbols-filled text-tertiary' : 'text-accent-amber'
                      }`}
                    >
                      {item.awarded ? 'check_box' : 'check_box_outline_blank'}
                    </span>
                    <div className="flex-1">
                      <p className="text-[13px] text-on-surface">{item.criterion}</p>
                    </div>
                    <span
                      className={`text-[11px] font-semibold tabular-nums ${
                        item.awarded ? 'text-tertiary' : 'text-accent-amber'
                      }`}
                    >
                      {item.awarded ? '1/1' : '0/1'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
