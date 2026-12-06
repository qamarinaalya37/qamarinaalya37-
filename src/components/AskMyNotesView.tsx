import React, { useRef, useState } from 'react';
import { CitationRef, Language, StudyNote, TutorMessage } from '../types';
import { UI_COPY } from '../data/i18n';

interface AskMyNotesViewProps {
  language: Language;
  notes: StudyNote[];
  selectedNoteId: string;
  messages: TutorMessage[];
  onSelectNoteId: (noteId: string) => void;
  onAddMessages: (newMsgs: TutorMessage[]) => void;
  onUpdateMessage: (msgId: string, updater: (prev: TutorMessage) => TutorMessage) => void;
  onShowToast: (msg: string) => void;
}

export const AskMyNotesView: React.FC<AskMyNotesViewProps> = ({
  language,
  notes,
  selectedNoteId,
  messages,
  onSelectNoteId,
  onAddMessages,
  onUpdateMessage,
  onShowToast,
}) => {
  const copy = UI_COPY[language];
  const [questionInput, setQuestionInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [modalCitation, setModalCitation] = useState<CitationRef | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const selectedNote = notes.find((n) => n.id === selectedNoteId) ?? notes[0];
  const relatedNotes = notes.filter((n) => n.id !== selectedNote?.id).slice(0, 3);

  const askServer = async (
    questionText: string,
    style: 'standard' | 'eli5' | 'example' | 'exam_tip' = 'standard'
  ) => {
    if (!selectedNote) return null;
    const resp = await fetch('/api/gemini/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: questionText,
        noteTitle: selectedNote.title,
        courseCode: selectedNote.courseCode,
        chunks: selectedNote.chunks,
        language,
        style,
      }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data.error || 'Failed to reach AI Tutor');
    }
    return data as {
      foundInNotes: boolean;
      missingConcept: string;
      answer: string;
      citedChunkLabels: string[];
      generalAnswer: string;
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = questionInput.trim();
    if (!q || isAsking || !selectedNote) return;

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const studentMsg: TutorMessage = {
      id: `msg-${Date.now()}`,
      role: 'student',
      timestamp: nowTime,
      text: q,
    };

    setQuestionInput('');
    onAddMessages([studentMsg]);
    setIsAsking(true);

    try {
      const data = await askServer(q, 'standard');
      if (!data) return;

      const citations: CitationRef[] = (data.citedChunkLabels || []).map((label, idx) => {
        const matched = selectedNote.chunks.find(
          (c) => c.label.toLowerCase() === label.toLowerCase()
        );
        return {
          label: idx === 0 ? `Source: ${selectedNote.title} • ${label}` : label,
          excerpt: matched?.text || selectedNote.chunks[0]?.text || selectedNote.snippet,
        };
      });

      const tutorMsg: TutorMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'tutor',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        foundInNotes: data.foundInNotes,
        missingConcept: data.missingConcept,
        text: data.answer,
        citations,
        generalAnswer: data.generalAnswer,
        showGeneralAnswer: false,
        activeStyle: 'standard',
        sourceQuestion: q,
      };

      onAddMessages([tutorMsg]);
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Unable to answer question');
    } finally {
      setIsAsking(false);
    }
  };

  const handleStyleAdjust = async (
    msg: TutorMessage,
    style: 'eli5' | 'example' | 'exam_tip'
  ) => {
    if (!msg.sourceQuestion || isAsking || !selectedNote) return;
    onUpdateMessage(msg.id, (prev) => ({ ...prev, activeStyle: style }));
    setIsAsking(true);
    try {
      const data = await askServer(msg.sourceQuestion, style);
      if (!data) return;
      onUpdateMessage(msg.id, (prev) => ({
        ...prev,
        activeStyle: style,
        text: data.answer || prev.text,
      }));
      onShowToast(
        `Adjusted explanation style: ${
          style === 'eli5' ? 'ELI5' : style === 'example' ? 'Example' : 'Exam Tip'
        }`
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Could not adjust style');
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Context Selector (4 cols) */}
      <section className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
        <div className="rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-border-luminous/15 p-4 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-semibold text-secondary uppercase tracking-wider flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[15px]">verified</span>
              {copy.activeScope}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-primary/15 border border-primary/30 text-primary text-[11px] font-semibold tabular-nums">
              {selectedNote?.chunks.length ?? 0} Chunks
            </span>
          </div>

          {selectedNote && (
            <div className="p-3.5 rounded-lg bg-surface-container-lowest/70 border border-primary/30 mb-4">
              <p className="text-[11px] font-semibold text-on-surface-variant mb-1">
                {copy.selectedNote}
              </p>
              <h2 className="font-display text-sm font-semibold text-on-surface leading-snug">
                Course: {selectedNote.courseCode} — {selectedNote.title}
              </h2>
              <div className="flex items-center gap-2 mt-2.5 text-on-surface-variant text-xs">
                <span className="material-symbols-outlined text-[16px] text-secondary">
                  description
                </span>
                <span className="truncate">{selectedNote.sourceFile}</span>
                <span className="text-outline">•</span>
                <span className="tabular-nums">{selectedNote.updatedAt}</span>
              </div>
            </div>
          )}

          {/* Switch Context */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-on-surface-variant">{copy.switchContext}</p>
            {relatedNotes.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  onSelectNoteId(n.id);
                  onShowToast(`Grounding context switched to ${n.courseCode}: ${n.title}`);
                }}
                className="w-full text-left p-2.5 rounded-lg bg-surface-container/50 hover:bg-surface-bright/40 border border-border-luminous/10 transition-all flex items-center justify-between group cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-[13px] text-on-surface truncate group-hover:text-primary transition-colors">
                    {n.courseCode}: {n.title}
                  </p>
                  <p className="text-[11px] text-on-surface-variant tabular-nums">
                    {n.chunks.length} Chunks • {n.updatedAt}
                  </p>
                </div>
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant group-hover:text-primary shrink-0">
                  chevron_right
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Strict Note Grounding Info Card */}
        <div className="rounded-xl bg-surface-glass/50 backdrop-blur-xl border border-border-luminous/10 p-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-tertiary/15 border border-tertiary/30 flex items-center justify-center text-tertiary shrink-0 mt-0.5">
              <span className="material-symbols-outlined text-[18px]">fact_check</span>
            </div>
            <div>
              <h3 className="font-display text-sm font-semibold text-on-surface mb-1">
                {copy.strictGrounding}
              </h3>
              <p className="text-[13px] text-on-surface-variant leading-relaxed">
                Answers are strictly synthesized from your uploaded{' '}
                <span className="text-on-surface font-medium">{selectedNote?.courseCode}</span>{' '}
                notes. If a topic is missing, StudyBuddy MY will notify you instead of guessing.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Glass Chat Area (8 cols) */}
      <section className="lg:col-span-8 flex flex-col rounded-xl bg-surface-glass/60 backdrop-blur-xl border border-border-luminous/15 shadow-xl overflow-hidden min-h-[680px]">
        {/* Chat Header */}
        <div className="px-6 py-4 border-b border-outline-variant/30 flex flex-wrap items-center justify-between gap-3 bg-surface-container-low/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary-container/20 border border-primary/30 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[20px]">psychology</span>
            </div>
            <div>
              <h1 className="font-display text-xl font-semibold text-on-surface">Ask My Notes</h1>
              <p className="text-xs text-on-surface-variant">
                Grounded AI Tutor • {selectedNote?.courseCode}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/15 border border-secondary/30 text-secondary text-[11px] font-semibold">
            <span className="material-symbols-outlined text-[14px]">auto_awesome</span>
            EN / BM Bilingual Ready
          </span>
        </div>

        {/* Chat Messages Stream */}
        <div className="flex-1 p-5 sm:p-6 space-y-6 overflow-y-auto max-h-[540px]">
          {messages.map((msg) => {
            if (msg.role === 'student') {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[82%] rounded-xl rounded-tr-sm bg-primary-container/25 border border-primary/40 px-4 py-3 text-on-surface shadow-sm">
                    <p className="text-sm leading-relaxed">{msg.text}</p>
                    <span className="block text-right text-[11px] text-on-surface-variant/70 mt-1.5 tabular-nums">
                      {msg.timestamp}
                    </span>
                  </div>
                </div>
              );
            }

            if (msg.foundInNotes === false) {
              return (
                <div key={msg.id} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-accent-amber/15 border border-accent-amber/30 flex items-center justify-center text-accent-amber shrink-0 mt-1">
                    <span className="material-symbols-outlined text-[18px]">search_off</span>
                  </div>
                  <div className="flex-1 space-y-3">
                    <div className="rounded-xl rounded-tl-sm bg-surface-container-low/80 border border-accent-amber/35 p-4 space-y-3">
                      <div className="flex items-start gap-2.5">
                        <span className="material-symbols-outlined text-[20px] text-accent-amber shrink-0 mt-0.5">
                          warning
                        </span>
                        <div>
                          <p className="font-display text-sm font-semibold text-on-surface">
                            I could not find this in your notes / Saya tidak jumpa jawapan dalam
                            nota anda
                          </p>
                          <p className="text-[13px] text-on-surface-variant mt-1">{msg.text}</p>
                        </div>
                      </div>

                      {msg.generalAnswer && (
                        <>
                          <div className="pt-2 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateMessage(msg.id, (prev) => ({
                                  ...prev,
                                  showGeneralAnswer: !prev.showGeneralAnswer,
                                }))
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-accent-amber/15 hover:bg-accent-amber/25 border border-accent-amber/40 text-accent-amber text-xs font-medium transition-all cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[16px]">public</span>
                              <span>
                                {msg.showGeneralAnswer
                                  ? 'Hide general answer'
                                  : 'Show general answer (Not from your notes)'}
                              </span>
                            </button>
                          </div>

                          {msg.showGeneralAnswer && (
                            <div className="mt-3 p-3.5 rounded-lg bg-surface-container-lowest/80 border border-accent-rose/35 space-y-2">
                              <div className="flex items-center gap-1.5 text-accent-rose text-[11px] font-semibold">
                                <span className="material-symbols-outlined text-[15px]">info</span>
                                <span>
                                  General AI Knowledge • Not from your {selectedNote?.courseCode}{' '}
                                  notes
                                </span>
                              </div>
                              <p className="text-[13px] text-on-surface-variant leading-relaxed">
                                {msg.generalAnswer}
                              </p>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            }

            // Grounded Tutor Answer
            return (
              <div key={msg.id} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-secondary/15 border border-secondary/30 flex items-center justify-center text-secondary shrink-0 mt-1">
                  <span className="material-symbols-outlined text-[18px]">smart_toy</span>
                </div>
                <div className="flex-1 space-y-3">
                  <div className="rounded-xl rounded-tl-sm bg-surface-container-low/80 border border-border-luminous/15 p-4 space-y-3">
                    <div className="text-sm text-on-surface leading-relaxed whitespace-pre-wrap">
                      {msg.text}
                    </div>

                    {msg.citations && msg.citations.length > 0 && (
                      <div className="pt-2 border-t border-outline-variant/25 flex flex-wrap items-center gap-2">
                        {msg.citations.map((cit, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setModalCitation(cit)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-medium transition-all cursor-pointer ${
                              idx === 0
                                ? 'bg-primary/15 hover:bg-primary/25 border-primary/35 text-primary'
                                : 'bg-surface-container/80 hover:bg-surface-bright/50 border-border-luminous/15 text-on-surface-variant hover:text-on-surface'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[15px]">menu_book</span>
                            <span>{cit.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Style Control Chips */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-medium text-on-surface-variant mr-1">
                      Adjust explanation:
                    </span>
                    <button
                      type="button"
                      disabled={isAsking}
                      onClick={() => void handleStyleAdjust(msg, 'eli5')}
                      className={`px-3 py-1 rounded-full border text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                        msg.activeStyle === 'eli5'
                          ? 'bg-primary/20 border-primary/50 text-primary'
                          : 'bg-surface-container/70 hover:bg-primary/20 border-border-luminous/15 text-on-surface-variant hover:text-primary'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]">child_care</span>
                      <span>ELI5</span>
                    </button>

                    <button
                      type="button"
                      disabled={isAsking}
                      onClick={() => void handleStyleAdjust(msg, 'example')}
                      className={`px-3 py-1 rounded-full border text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                        msg.activeStyle === 'example'
                          ? 'bg-secondary/20 border-secondary/50 text-secondary'
                          : 'bg-surface-container/70 hover:bg-secondary/20 border-border-luminous/15 text-on-surface-variant hover:text-secondary'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]">code</span>
                      <span>Give Example</span>
                    </button>

                    <button
                      type="button"
                      disabled={isAsking}
                      onClick={() => void handleStyleAdjust(msg, 'exam_tip')}
                      className={`px-3 py-1 rounded-full border text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                        msg.activeStyle === 'exam_tip'
                          ? 'bg-accent-amber/15 border-accent-amber/40 text-accent-amber'
                          : 'bg-surface-container/70 hover:bg-accent-amber/15 border-border-luminous/15 text-on-surface-variant hover:text-accent-amber'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]">lightbulb</span>
                      <span>Exam Tip</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {isAsking && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-secondary/15 border border-secondary/30 flex items-center justify-center text-secondary shrink-0">
                <span className="material-symbols-outlined text-[18px] animate-spin">
                  progress_activity
                </span>
              </div>
              <div className="rounded-xl bg-surface-container-low/80 border border-border-luminous/15 px-4 py-3 text-xs text-on-surface-variant">
                Searching {selectedNote?.chunks.length} chunks in {selectedNote?.courseCode}...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input Bar */}
        <div className="p-4 border-t border-outline-variant/30 bg-surface-container-low/60">
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder={`Ask a question grounded in ${selectedNote?.courseCode} — ${selectedNote?.title}...`}
              className="flex-1 px-4 py-2.5 rounded-lg bg-surface-container-lowest/80 border border-border-luminous/15 text-on-surface placeholder:text-on-surface-variant/60 text-sm focus:outline-none focus:ring-2 focus:ring-primary-container/60"
            />
            <button
              type="submit"
              disabled={isAsking || !questionInput.trim()}
              className="px-4 py-2.5 rounded-lg bg-primary-container hover:bg-primary-container/90 disabled:opacity-60 text-on-primary-container font-semibold text-sm flex items-center gap-1.5 transition-all shrink-0 shadow-sm cursor-pointer"
            >
              <span>{copy.askBtn}</span>
              <span className="material-symbols-outlined text-[18px]">send</span>
            </button>
          </form>
        </div>
      </section>

      {/* Citation Preview Modal */}
      {modalCitation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="max-w-lg w-full rounded-xl glass-panel-elevated p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-primary">
                <span className="material-symbols-outlined text-[20px]">menu_book</span>
                <h3 className="font-display text-base font-semibold">{modalCitation.label}</h3>
              </div>
              <button
                type="button"
                onClick={() => setModalCitation(null)}
                className="w-8 h-8 rounded-lg bg-surface-container/60 hover:bg-surface-bright/60 flex items-center justify-center text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            <p className="text-sm text-on-surface-variant leading-relaxed bg-surface-container-lowest/70 p-4 rounded-lg border border-border-luminous/10">
              {modalCitation.excerpt}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setModalCitation(null)}
                className="px-4 py-2 rounded-lg bg-primary-container text-on-primary-container text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
