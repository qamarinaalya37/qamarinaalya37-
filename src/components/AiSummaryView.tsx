import React, { useEffect, useState } from 'react';
import {
  Language,
  StudyNote,
  SummaryContent,
  SummaryMode,
  SummaryVersion,
} from '../types';
import { UI_COPY } from '../data/i18n';
import { downloadTextFile, summaryToMarkdown } from '../utils/sm2';

interface AiSummaryViewProps {
  note: StudyNote;
  allNotes: StudyNote[];
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onSelectNote: (noteId: string) => void;
  onSaveSummaryVersion: (noteId: string, version: SummaryVersion) => void;
  onBackToLibrary: () => void;
  onShowToast: (msg: string) => void;
}

const MODE_LABELS: Record<SummaryMode, string> = {
  tldr: 'Short TL;DR',
  detailed: 'Detailed',
  bullets: 'Bullet Points',
  exam: 'Exam-Focused',
};

export const AiSummaryView: React.FC<AiSummaryViewProps> = ({
  note,
  allNotes,
  language,
  onLanguageChange,
  onSelectNote,
  onSaveSummaryVersion,
  onBackToLibrary,
  onShowToast,
}) => {
  const copy = UI_COPY[language];
  const versions = note.summaryVersions ?? [];
  const [selectedVersion, setSelectedVersion] = useState<string>(
    versions[0]?.version ?? 'v1'
  );
  const [mode, setMode] = useState<SummaryMode>(versions[0]?.mode ?? 'detailed');
  const [isGenerating, setIsGenerating] = useState(false);
  const [liveSummary, setLiveSummary] = useState<SummaryContent | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeVersionObj =
    versions.find((v) => v.version === selectedVersion) ?? versions[0];

  // Resolve displayed summary: live generated for current mode/lang, or cached version
  const displaySummary: SummaryContent | null = liveSummary
    ? liveSummary
    : activeVersionObj
      ? language === 'BM'
        ? activeVersionObj.bm
        : activeVersionObj.en
      : null;

  useEffect(() => {
    setLiveSummary(null);
    setErrorMsg(null);
    if (note.summaryVersions?.length) {
      setSelectedVersion(note.summaryVersions[0].version);
      setMode(note.summaryVersions[0].mode);
    } else {
      // Automatically generate summary if the note doesn't have one yet
      void generateSummary('detailed', language, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note.id]);

  const generateSummary = async (
    targetMode: SummaryMode,
    targetLang: Language,
    showSuccessToast = true
  ) => {
    setIsGenerating(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/gemini/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: note.title,
          courseCode: note.courseCode,
          content: note.content,
          mode: targetMode,
          language: targetLang,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to generate AI summary');
      }
      setLiveSummary(data as SummaryContent);
      if (showSuccessToast) {
        onShowToast(`Generated ${MODE_LABELS[targetMode]} summary (${targetLang})`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate summary.';
      setErrorMsg(msg);
      onShowToast(msg);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleModeClick = (nextMode: SummaryMode) => {
    setMode(nextMode);
    if (
      activeVersionObj &&
      activeVersionObj.mode === nextMode &&
      !liveSummary
    ) {
      return;
    }
    void generateSummary(nextMode, language);
  };

  const handleSaveAsNewVersion = async () => {
    if (!displaySummary) return;
    setIsGenerating(true);
    try {
      const otherLang: Language = language === 'EN' ? 'BM' : 'EN';
      const resp = await fetch('/api/gemini/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: note.title,
          courseCode: note.courseCode,
          content: note.content,
          mode,
          language: otherLang,
        }),
      });
      const otherData = await resp.json();
      const nextNum = (note.summaryVersions?.length ?? 0) + 1;
      const newVer: SummaryVersion = {
        version: `v${nextNum}`,
        date: new Date().toLocaleDateString('en-GB'),
        mode,
        en: language === 'EN' ? displaySummary : otherData,
        bm: language === 'BM' ? displaySummary : otherData,
      };
      onSaveSummaryVersion(note.id, newVer);
      setSelectedVersion(newVer.version);
      setLiveSummary(null);
      onShowToast(`Saved ${newVer.version} (${MODE_LABELS[mode]})`);
    } catch {
      onShowToast('Could not save bilingual version snapshot.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExportMarkdown = () => {
    if (!displaySummary) return;
    const md = summaryToMarkdown(note.courseCode, note.title, language, displaySummary);
    const safeName = note.title.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '');
    downloadTextFile(`${note.courseCode}_${safeName}.md`, md);
    onShowToast(`Exported as ${note.courseCode}_${safeName}.md`);
  };

  const handleExportPdf = () => {
    onShowToast(`Preparing PDF print layout for ${note.courseCode}...`);
    setTimeout(() => window.print(), 250);
  };

  const handleLangToggle = (nextLang: Language) => {
    onLanguageChange(nextLang);
    if (liveSummary) {
      void generateSummary(mode, nextLang, false);
    }
  };

  const metricToneClass = (tone: string) => {
    if (tone === 'tertiary') return 'text-tertiary';
    if (tone === 'amber') return 'text-accent-amber';
    if (tone === 'rose') return 'text-accent-rose';
    return 'text-on-surface';
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-on-surface-variant">
            <button
              type="button"
              onClick={onBackToLibrary}
              className="hover:text-on-surface transition-colors cursor-pointer"
            >
              Notes Library
            </button>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30 text-[11px] font-semibold">
              {note.courseCode}
            </span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-on-surface">AI Summary</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl sm:text-[32px] font-bold text-on-surface">
              {note.title}
            </h1>
            <select
              aria-label="Switch note"
              value={note.id}
              onChange={(e) => onSelectNote(e.target.value)}
              className="bg-surface-glass/60 border border-border-luminous/15 rounded-lg px-2.5 py-1 text-xs text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary/50 no-print"
            >
              {allNotes.map((n) => (
                <option key={n.id} value={n.id} className="bg-surface-container text-on-surface">
                  {n.courseCode} — {n.title}
                </option>
              ))}
            </select>
          </div>
          <p className="text-[13px] text-on-surface-variant">
            Last updated {note.updatedAt} • Source: {note.sourceFile}
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5 no-print">
          {versions.length > 0 && (
            <div className="relative">
              <select
                value={selectedVersion}
                onChange={(e) => {
                  setSelectedVersion(e.target.value);
                  setLiveSummary(null);
                  const found = versions.find((v) => v.version === e.target.value);
                  if (found) setMode(found.mode);
                  onShowToast(`Loaded summary ${e.target.value.toUpperCase()}`);
                }}
                className="appearance-none bg-surface-glass/60 backdrop-blur-xl border border-border-luminous/15 rounded-lg pl-3.5 pr-9 py-2 text-xs font-medium text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/50 cursor-pointer"
              >
                {versions.map((v, idx) => (
                  <option
                    key={v.version}
                    value={v.version}
                    className="bg-surface-container text-on-surface"
                  >
                    {v.version} {idx === 0 ? 'Latest' : ''} ({v.date})
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none text-[18px]">
                expand_more
              </span>
            </div>
          )}

          {liveSummary && (
            <button
              type="button"
              disabled={isGenerating}
              onClick={handleSaveAsNewVersion}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-secondary/15 border border-secondary/35 text-secondary text-xs font-semibold hover:bg-secondary/25 transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">bookmark_add</span>
              <span>Save Version</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportMarkdown}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-surface-glass/60 backdrop-blur-md border border-border-luminous/15 hover:border-border-luminous/30 hover:bg-surface-bright/40 text-xs font-medium text-on-surface transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-secondary">markdown</span>
            <span>{copy.summaryExportMd}</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-container text-on-primary-container font-bold hover:opacity-90 shadow-sm text-xs transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">picture_as_pdf</span>
            <span>{copy.summaryExportPdf}</span>
          </button>
        </div>
      </div>

      {/* AI Disclaimer Banner */}
      <div className="glass-panel rounded-xl px-4 py-3 border border-accent-amber/30 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-lg bg-accent-amber/15 text-accent-amber flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
          </span>
          <div>
            <p className="font-semibold text-sm text-on-surface">{copy.aiDisclaimer}</p>
            <p className="text-xs text-on-surface-variant">
              This summary was synthesized from your {note.courseCode} lecture notes. Always
              cross-check key edge cases with your lecturer&apos;s rubric.
            </p>
          </div>
        </div>
        <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-accent-amber/10 text-accent-amber border border-accent-amber/25 text-[11px] font-semibold shrink-0">
          Gemini Academic
        </span>
      </div>

      {/* Mode Switcher & Output Language Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl glass-panel">
          {(['tldr', 'detailed', 'bullets', 'exam'] as SummaryMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => handleModeClick(m)}
              className={`px-3.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                mode === m
                  ? 'bg-primary-container/25 text-primary border border-primary/30 font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {MODE_LABELS[m]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs font-medium text-on-surface-variant">
            {copy.summaryOutputLang}
          </span>
          <div className="inline-flex items-center p-1 rounded-full glass-panel">
            <button
              type="button"
              onClick={() => handleLangToggle('EN')}
              className={`px-3.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                language === 'EN'
                  ? 'bg-secondary-container text-on-secondary-container'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => handleLangToggle('BM')}
              className={`px-3.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                language === 'BM'
                  ? 'bg-secondary-container text-on-secondary-container'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              BM
            </button>
          </div>
        </div>
      </div>

      {/* Two-Column Glassmorphic Workspace */}
      {isGenerating ? (
        <div className="glass-panel rounded-xl p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-primary-container/20 border border-primary/30 flex items-center justify-center text-primary mx-auto animate-pulse">
            <span className="material-symbols-outlined text-2xl">auto_awesome</span>
          </div>
          <h2 className="font-display text-lg font-semibold text-on-surface">
            Synthesizing {MODE_LABELS[mode]} Summary ({language})...
          </h2>
          <p className="text-xs text-on-surface-variant max-w-md mx-auto">
            Extracting structured concepts, formulas, and key definitions from {note.sourceFile}.
          </p>
        </div>
      ) : errorMsg && !displaySummary ? (
        <div className="glass-panel rounded-xl p-8 text-center space-y-3 border border-accent-rose/35">
          <span className="material-symbols-outlined text-3xl text-accent-rose">error</span>
          <p className="text-sm text-on-surface font-semibold">{errorMsg}</p>
          <button
            type="button"
            onClick={() => void generateSummary(mode, language)}
            className="px-4 py-2 rounded-lg bg-primary-container text-on-primary-container text-xs font-semibold cursor-pointer"
          >
            Retry Generation
          </button>
        </div>
      ) : displaySummary ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Main Glass Panel: Structured Summary (8 cols) */}
          <section className="xl:col-span-8 glass-panel rounded-xl p-6 space-y-6">
            <div className="flex items-center justify-between gap-3 border-b border-outline-variant/30 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-primary">summarize</span>
                <h2 className="font-display text-xl font-semibold text-on-surface">
                  {displaySummary.summaryHeading}
                </h2>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-primary/15 text-primary border border-primary/30 text-[11px] font-semibold whitespace-nowrap">
                {MODE_LABELS[mode]} Mode • {language}
              </span>
            </div>

            <div className="space-y-6">
              {displaySummary.sections.map((section, idx) => (
                <React.Fragment key={idx}>
                  <div className="space-y-2.5">
                    <h3 className="font-display text-base font-semibold text-secondary flex items-center gap-2">
                      <span className="w-1.5 h-5 rounded-full bg-secondary" />
                      <span>{section.heading}</span>
                    </h3>
                    {section.paragraph && (
                      <p className="text-sm text-on-surface/90 leading-relaxed">
                        {section.paragraph}
                      </p>
                    )}
                    {section.bullets?.length > 0 && (
                      <ul className="space-y-2 text-sm text-on-surface/90 list-disc list-inside">
                        {section.bullets.map((b, bIdx) => (
                          <li key={bIdx} className="leading-relaxed">
                            {b}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Render Formulas Box after the first section */}
                  {idx === 0 && displaySummary.formulaCards?.length > 0 && (
                    <div className="rounded-xl bg-surface-container-lowest/70 border border-border-luminous/12 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-primary uppercase tracking-wider">
                          {displaySummary.formulasTitle}
                        </span>
                        <span className="text-[11px] text-on-surface-variant">
                          {displaySummary.formulasSubtitle}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px]">
                        {displaySummary.formulaCards.map((card, cIdx) => (
                          <div
                            key={cIdx}
                            className="p-3 rounded-lg bg-surface-container/60 border border-outline-variant/30 space-y-1"
                          >
                            <p
                              className={`font-semibold mb-1 ${
                                cIdx % 2 === 0 ? 'text-primary' : 'text-secondary'
                              }`}
                            >
                              {card.title}
                            </p>
                            {card.metrics.map((m, mIdx) => (
                              <p key={mIdx} className="text-on-surface-variant">
                                {m.label}:{' '}
                                <span
                                  className={`${metricToneClass(m.tone)} font-mono font-semibold`}
                                >
                                  {m.value}
                                </span>
                              </p>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </section>

          {/* Right-Hand Glass Panel: Key Terms & Definitions (4 cols) */}
          <aside className="xl:col-span-4 glass-panel rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary">dictionary</span>
                <h2 className="font-display text-lg font-semibold text-on-surface">
                  {copy.keyTermsTitle}
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-secondary/15 text-secondary border border-secondary/30 text-[11px] font-semibold tabular-nums">
                {displaySummary.keyTerms.length} Terms
              </span>
            </div>

            <div className="space-y-3">
              {displaySummary.keyTerms.map((item, idx) => {
                const badgePalette =
                  idx === 0
                    ? 'text-primary bg-primary/10'
                    : idx === 1
                      ? 'text-secondary bg-secondary/10'
                      : idx === 2
                        ? 'text-tertiary bg-tertiary/10'
                        : 'text-on-surface-variant bg-surface-bright';
                const titlePalette =
                  idx === 0
                    ? 'text-primary'
                    : idx === 1
                      ? 'text-secondary'
                      : idx === 2
                        ? 'text-tertiary'
                        : 'text-on-surface';

                return (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-surface-container-low/70 border border-border-luminous/10 hover:border-primary/40 transition-all"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className={`font-display text-sm font-semibold ${titlePalette}`}>
                        {item.term}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${badgePalette}`}
                      >
                        {item.badge}
                      </span>
                    </div>
                    <p className="text-[13px] text-on-surface-variant leading-relaxed">
                      {item.definition}
                    </p>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
};
