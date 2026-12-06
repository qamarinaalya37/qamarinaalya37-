import React, { useEffect, useMemo, useState } from 'react';
import { Flashcard, Language, Sm2Rating, StudyNote } from '../types';
import { UI_COPY } from '../data/i18n';
import { previewSm2Interval } from '../utils/sm2';

interface FlashcardsViewProps {
  language: Language;
  flashcards: Flashcard[];
  notes: StudyNote[];
  selectedNoteId: string;
  onRateCard: (cardId: string, rating: Sm2Rating) => void;
  onAddFlashcards: (cards: Flashcard[]) => void;
  onSelectNoteId: (noteId: string) => void;
  onBackToNotes: () => void;
  onShowToast: (msg: string) => void;
}

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({
  language,
  flashcards,
  notes,
  selectedNoteId,
  onRateCard,
  onAddFlashcards,
  onSelectNoteId,
  onBackToNotes,
  onShowToast,
}) => {
  const copy = UI_COPY[language];
  const [isFlipped, setIsFlipped] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [reviewedInSession, setReviewedInSession] = useState(0);
  const [sessionDone, setSessionDone] = useState(false);
  const [isGeneratingDeck, setIsGeneratingDeck] = useState(false);

  const noteCards = useMemo(
    () => flashcards.filter((c) => c.noteId === selectedNoteId),
    [flashcards, selectedNoteId]
  );

  const deckCards = noteCards.length > 0 ? noteCards : flashcards;
  const currentNote = notes.find((n) => n.id === selectedNoteId) ?? notes[0];
  const currentCard = deckCards[currentIndex] ?? deckCards[0];

  const masteredCount = deckCards.filter((c) => c.repetitions >= 1).length;
  const masteryPct = deckCards.length
    ? Math.max(68, Math.round((masteredCount / deckCards.length) * 100))
    : 0;

  useEffect(() => {
    setCurrentIndex(0);
    setIsFlipped(false);
    setSessionDone(false);
    setReviewedInSession(0);
  }, [selectedNoteId]);

  const handleRate = (rating: Sm2Rating) => {
    if (!currentCard) return;
    onRateCard(currentCard.id, rating);
    const nextReviewed = reviewedInSession + 1;
    setReviewedInSession(nextReviewed);
    setIsFlipped(false);

    if (currentIndex + 1 >= deckCards.length) {
      setSessionDone(true);
      onShowToast('Flashcard review session complete!');
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (!sessionDone) setIsFlipped((prev) => !prev);
      } else if (!sessionDone && isFlipped) {
        if (e.key === '1') handleRate('again');
        if (e.key === '2') handleRate('hard');
        if (e.key === '3') handleRate('good');
        if (e.key === '4') handleRate('easy');
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFlipped, sessionDone, currentIndex, currentCard?.id]);

  const handleGenerateDeckForNote = async () => {
    if (!currentNote) return;
    setIsGeneratingDeck(true);
    try {
      const resp = await fetch('/api/gemini/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: currentNote.title,
          courseCode: currentNote.courseCode,
          content: currentNote.content,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to generate flashcards');

      const now = Date.now();
      const generated: Flashcard[] = (data.cards || []).map(
        (c: Record<string, string>, idx: number) => ({
          id: `fc-${currentNote.id}-${now}-${idx}`,
          noteId: currentNote.id,
          courseCode: currentNote.courseCode,
          deckTitle: `${currentNote.courseCode}: ${currentNote.title}`,
          topic: c.topic || currentNote.courseCode,
          difficulty: (['Easy', 'Medium', 'Hard'].includes(c.difficulty)
            ? c.difficulty
            : 'Medium') as 'Easy' | 'Medium' | 'Hard',
          questionEn: c.questionEn,
          questionBm: c.questionBm,
          answerEn: c.answerEn,
          answerBm: c.answerBm,
          explanationEn: c.explanationEn,
          explanationBm: c.explanationBm,
          repetitions: 0,
          intervalDays: 0,
          easeFactor: 2.5,
          dueAt: now,
        })
      );

      onAddFlashcards(generated);
      setCurrentIndex(0);
      setSessionDone(false);
      setIsFlipped(false);
      onShowToast(`Generated ${generated.length} bilingual SM-2 cards!`);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Could not generate flashcards');
    } finally {
      setIsGeneratingDeck(false);
    }
  };

  const progressRatio =
    deckCards.length > 0
      ? Math.min(100, Math.round(((currentIndex + 1) / deckCards.length) * 100))
      : 0;

  return (
    <div className="max-w-5xl mx-auto flex flex-col justify-between gap-6 py-2">
      {/* Deck Header & Progress Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-on-surface-variant text-xs font-medium">
              <button
                type="button"
                onClick={onBackToNotes}
                className="hover:text-on-surface transition-colors flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                <span>Flashcards</span>
              </button>
              <span>/</span>
              <span className="text-secondary">
                {currentCard?.courseCode ?? currentNote?.courseCode}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-2xl font-bold text-on-surface tracking-tight">
                {currentCard?.deckTitle ?? `${currentNote?.courseCode}: ${currentNote?.title}`}
              </h1>
              <select
                aria-label="Select note deck"
                value={selectedNoteId}
                onChange={(e) => onSelectNoteId(e.target.value)}
                className="bg-surface-glass/60 border border-border-luminous/15 rounded-lg px-2.5 py-1 text-xs text-on-surface-variant focus:outline-none"
              >
                {notes.map((n) => (
                  <option key={n.id} value={n.id} className="bg-surface-container text-on-surface">
                    {n.courseCode} — {n.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={isGeneratingDeck}
              onClick={handleGenerateDeckForNote}
              className="px-3.5 py-2 rounded-xl bg-secondary/15 border border-secondary/35 text-secondary text-xs font-semibold flex items-center gap-1.5 hover:bg-secondary/25 transition-all cursor-pointer disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
              <span>{isGeneratingDeck ? 'Generating...' : 'AI Generate Deck'}</span>
            </button>

            <div className="px-3.5 py-2 rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-border-luminous/15 flex items-center gap-2.5">
              <span className="material-symbols-outlined text-[18px] text-tertiary">
                trending_up
              </span>
              <div>
                <p className="text-[11px] font-semibold text-on-surface-variant">Mastery</p>
                <p className="font-display text-sm font-semibold text-tertiary leading-tight tabular-nums">
                  {masteryPct}%
                </p>
              </div>
            </div>

            <div className="px-3.5 py-2 rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-border-luminous/15 flex items-center gap-2.5">
              <span className="material-symbols-outlined text-[18px] text-primary">layers</span>
              <div>
                <p className="text-[11px] font-semibold text-on-surface-variant">Progress</p>
                <p className="font-display text-sm font-semibold text-on-surface leading-tight tabular-nums">
                  Card {Math.min(currentIndex + 1, deckCards.length)} of {deckCards.length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Gradient Progress Bar */}
        <div className="w-full h-2.5 rounded-full bg-surface-container-lowest/80 border border-border-luminous/10 overflow-hidden p-0.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-primary-container via-secondary to-tertiary transition-all duration-300"
            style={{ width: `${sessionDone ? 100 : progressRatio}%` }}
          />
        </div>
      </section>

      {noteCards.length === 0 ? (
        <section className="glass-panel rounded-xl p-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-secondary/15 border border-secondary/30 flex items-center justify-center text-secondary mx-auto">
            <span className="material-symbols-outlined text-3xl">style</span>
          </div>
          <h2 className="font-display text-xl font-bold text-on-surface">
            No flashcards yet for {currentNote?.title}
          </h2>
          <p className="text-sm text-on-surface-variant max-w-md mx-auto">
            Generate a bilingual EN/BM SM-2 spaced repetition deck straight from your lecture notes
            using Gemini AI.
          </p>
          <button
            type="button"
            disabled={isGeneratingDeck}
            onClick={handleGenerateDeckForNote}
            className="px-5 py-2.5 rounded-lg bg-primary-container text-on-primary-container text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
            <span>{isGeneratingDeck ? 'Generating Deck...' : 'Generate Flashcards with AI'}</span>
          </button>
        </section>
      ) : sessionDone ? (
        <section className="glass-panel rounded-xl p-10 text-center space-y-4 max-w-2xl mx-auto w-full">
          <div className="w-14 h-14 rounded-2xl bg-tertiary/15 border border-tertiary/30 flex items-center justify-center text-tertiary mx-auto">
            <span className="material-symbols-outlined material-symbols-filled text-3xl">
              check_circle
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-on-surface">
            Session Complete!
          </h2>
          <p className="text-sm text-on-surface-variant">
            You reviewed {reviewedInSession} cards in {currentCard?.deckTitle}. SM-2 intervals have
            been updated for your next study cycle.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setCurrentIndex(0);
                setSessionDone(false);
                setIsFlipped(false);
              }}
              className="px-5 py-2.5 rounded-lg bg-primary-container text-on-primary-container text-sm font-semibold cursor-pointer"
            >
              Study Deck Again
            </button>
            <button
              type="button"
              onClick={onBackToNotes}
              className="px-5 py-2.5 rounded-lg bg-surface-container-high/70 border border-border-luminous/15 text-on-surface text-sm font-medium cursor-pointer"
            >
              Back to Notes Library
            </button>
          </div>
        </section>
      ) : (
        currentCard && (
          <>
            {/* Centerpiece Frosted-Glass Flip Card */}
            <section className="flex-1 flex items-center justify-center py-2">
              <div className="w-full max-w-3xl perspective-1000">
                <div
                  role="button"
                  tabIndex={0}
                  aria-label="Flashcard: Click or press Space to flip"
                  onClick={() => setIsFlipped((prev) => !prev)}
                  onKeyDown={(e) => {
                    if (e.code === 'Enter') {
                      e.preventDefault();
                      setIsFlipped((prev) => !prev);
                    }
                  }}
                  className={`relative w-full min-h-[340px] sm:min-h-[380px] cursor-pointer transform-style-3d transition-transform duration-300 ease-out focus:outline-none focus:ring-2 focus:ring-primary/50 rounded-xl ${
                    isFlipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Front Face */}
                  <div className="absolute inset-0 backface-hidden rounded-xl bg-surface-glass/65 backdrop-blur-xl border border-border-luminous/15 hover:border-border-luminous/25 shadow-2xl p-6 sm:p-8 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1 rounded-full bg-primary/15 border border-primary/30 text-primary text-xs font-medium">
                          {currentCard.topic}
                        </span>
                        <span className="px-3 py-1 rounded-full bg-accent-amber/15 border border-accent-amber/30 text-accent-amber text-xs font-medium">
                          {currentCard.difficulty}
                        </span>
                      </div>
                      <span className="text-xs text-on-surface-variant flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px]">help_outline</span>
                        <span>Front • Question ({language})</span>
                      </span>
                    </div>

                    <div className="my-auto py-6 text-center space-y-3">
                      <h2 className="font-display text-2xl sm:text-[30px] font-bold text-on-surface leading-snug text-balance">
                        {language === 'BM' ? currentCard.questionBm : currentCard.questionEn}
                      </h2>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-border-luminous/10 text-on-surface-variant text-xs">
                      <span className="flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px] text-secondary">
                          touch_app
                        </span>
                        <span>{copy.fcPromptHint}</span>
                      </span>
                      <span className="text-primary font-medium flex items-center gap-1">
                        <span>{copy.fcShowAnswer}</span>
                        <span className="material-symbols-outlined text-[16px]">flip</span>
                      </span>
                    </div>
                  </div>

                  {/* Back Face */}
                  <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-xl bg-surface-glass/80 backdrop-blur-2xl border border-secondary/35 shadow-2xl p-6 sm:p-8 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1 rounded-full bg-primary/15 border border-primary/30 text-primary text-xs font-medium">
                          {currentCard.topic}
                        </span>
                        <span className="px-3 py-1 rounded-full bg-accent-amber/15 border border-accent-amber/30 text-accent-amber text-xs font-medium">
                          {currentCard.difficulty}
                        </span>
                      </div>
                      <span className="text-xs text-secondary flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px]">check_circle</span>
                        <span>Back • Answer ({language})</span>
                      </span>
                    </div>

                    <div className="my-auto py-6 text-center space-y-4">
                      <p className="font-display text-xl sm:text-2xl font-semibold text-on-surface leading-relaxed">
                        {language === 'BM' ? currentCard.answerBm : currentCard.answerEn}
                      </p>
                      <div className="w-24 h-px bg-border-luminous/15 mx-auto" />
                      <p className="text-sm text-on-surface-variant max-w-xl mx-auto leading-relaxed">
                        {language === 'BM'
                          ? currentCard.explanationBm
                          : currentCard.explanationEn}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-border-luminous/10 text-on-surface-variant text-xs">
                      <span>Rate your recall below using SM-2</span>
                      <span className="text-secondary font-medium flex items-center gap-1">
                        <span>{copy.fcFlipQuestion}</span>
                        <span className="material-symbols-outlined text-[16px]">flip</span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Bottom SM-2 Spaced Repetition Rating Bar */}
            <section className="w-full max-w-3xl mx-auto space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-medium text-on-surface-variant">
                  {copy.fcRatePrompt}
                </span>
                <span className="text-xs text-on-surface-variant hidden sm:inline">
                  Shortcuts:{' '}
                  <kbd className="px-1.5 py-0.5 rounded bg-surface-container-high border border-border-luminous/10 text-on-surface">
                    1
                  </kbd>{' '}
                  –{' '}
                  <kbd className="px-1.5 py-0.5 rounded bg-surface-container-high border border-border-luminous/10 text-on-surface">
                    4
                  </kbd>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => handleRate('again')}
                  className="group flex flex-col items-center justify-center gap-1 py-3.5 px-4 rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-accent-rose/30 hover:border-accent-rose/70 hover:bg-accent-rose/15 transition-all cursor-pointer"
                >
                  <span className="font-display text-base font-semibold text-accent-rose">
                    {copy.fcAgain}
                  </span>
                  <span className="text-xs text-on-surface-variant group-hover:text-on-surface tabular-nums">
                    {previewSm2Interval(currentCard, 'again')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRate('hard')}
                  className="group flex flex-col items-center justify-center gap-1 py-3.5 px-4 rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-accent-amber/30 hover:border-accent-amber/70 hover:bg-accent-amber/15 transition-all cursor-pointer"
                >
                  <span className="font-display text-base font-semibold text-accent-amber">
                    {copy.fcHard}
                  </span>
                  <span className="text-xs text-on-surface-variant group-hover:text-on-surface tabular-nums">
                    {previewSm2Interval(currentCard, 'hard')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRate('good')}
                  className="group flex flex-col items-center justify-center gap-1 py-3.5 px-4 rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-secondary/30 hover:border-secondary/70 hover:bg-secondary/15 transition-all cursor-pointer"
                >
                  <span className="font-display text-base font-semibold text-secondary">
                    {copy.fcGood}
                  </span>
                  <span className="text-xs text-on-surface-variant group-hover:text-on-surface tabular-nums">
                    {previewSm2Interval(currentCard, 'good')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRate('easy')}
                  className="group flex flex-col items-center justify-center gap-1 py-3.5 px-4 rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-tertiary/30 hover:border-tertiary/70 hover:bg-tertiary/15 transition-all cursor-pointer"
                >
                  <span className="font-display text-base font-semibold text-tertiary">
                    {copy.fcEasy}
                  </span>
                  <span className="text-xs text-on-surface-variant group-hover:text-on-surface tabular-nums">
                    {previewSm2Interval(currentCard, 'easy')}
                  </span>
                </button>
              </div>
            </section>
          </>
        )
      )}
    </div>
  );
};
