import React, { useRef, useState } from 'react';
import { Course, Language, StudyNote } from '../types';
import { UI_COPY } from '../data/i18n';
import { chunkNoteText } from '../utils/sm2';

interface NotesLibraryViewProps {
  language: Language;
  courses: Course[];
  notes: StudyNote[];
  searchQuery: string;
  initialTab: 'upload' | 'paste';
  onAddNote: (note: StudyNote) => void;
  onDeleteNote: (noteId: string) => void;
  onOpenSummary: (noteId: string) => void;
  onOpenFlashcards: (noteId: string) => void;
  onOpenQuiz: (noteId: string) => void;
  onShowToast: (msg: string) => void;
}

export const NotesLibraryView: React.FC<NotesLibraryViewProps> = ({
  language,
  courses,
  notes,
  searchQuery,
  initialTab,
  onAddNote,
  onDeleteNote,
  onOpenSummary,
  onOpenFlashcards,
  onOpenQuiz,
  onShowToast,
}) => {
  const copy = UI_COPY[language];
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeCourse, setActiveCourse] = useState<string>('All');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [uploadTab, setUploadTab] = useState<'upload' | 'paste'>(initialTab);
  const [dragActive, setDragActive] = useState(false);

  // Upload OCR state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [ocrCourse, setOcrCourse] = useState(courses[0]?.code ?? 'CSC248');
  const [ocrLang, setOcrLang] = useState<'EN' | 'BM' | 'Mixed'>('EN');
  const [isExtracting, setIsExtracting] = useState(false);

  // Paste Note state
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteCourse, setPasteCourse] = useState(courses[0]?.code ?? 'CSC248');
  const [pasteLang, setPasteLang] = useState<'EN' | 'BM' | 'Mixed'>('EN');
  const [pasteContent, setPasteContent] = useState('');

  // Note preview modal
  const [previewNote, setPreviewNote] = useState<StudyNote | null>(null);

  const availableTags = Array.from(new Set(notes.flatMap((n) => n.tags))).slice(0, 8);

  const filteredNotes = notes.filter((note) => {
    const matchesCourse = activeCourse === 'All' || note.courseCode === activeCourse;
    const matchesTag = !activeTag || note.tags.includes(activeTag);
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      note.title.toLowerCase().includes(q) ||
      note.courseCode.toLowerCase().includes(q) ||
      note.snippet.toLowerCase().includes(q) ||
      note.tags.some((t) => t.toLowerCase().includes(q));
    return matchesCourse && matchesTag && matchesSearch;
  });

  const handleFileSelected = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      onShowToast('File exceeds 25 MB limit.');
      return;
    }
    setSelectedFile(file);
    onShowToast(`Selected: ${file.name}`);
  };

  const handleExtractAndSave = async () => {
    if (!selectedFile) {
      onShowToast('Please choose a PDF, PNG, JPG, or TXT file first.');
      return;
    }

    setIsExtracting(true);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const res = String(reader.result || '');
          resolve(res.includes(',') ? res.split(',')[1] : res);
        };
        reader.onerror = reject;
        reader.readAsDataURL(selectedFile);
      });

      const resp = await fetch('/api/notes/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile.name,
          mimeType: selectedFile.type || 'text/plain',
          base64Data,
          courseCode: ocrCourse,
          language: ocrLang,
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Extraction failed');
      }

      const content = String(data.content || '').trim();
      const wordCount = content ? content.split(/\s+/).length : 0;
      const newNote: StudyNote = {
        id: `note-${Date.now()}`,
        courseCode: ocrCourse,
        language: ocrLang,
        title: data.title || selectedFile.name,
        snippet: data.summarySnippet || content.slice(0, 150),
        content,
        sourceFile: selectedFile.name,
        wordCount,
        updatedAt: new Date().toLocaleDateString('en-GB'),
        tags: Array.isArray(data.tags) && data.tags.length ? data.tags : [ocrCourse.toLowerCase()],
        flashcardCount: 0,
        chunks: chunkNoteText(content),
      };

      onAddNote(newNote);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      onShowToast(`Extracted & saved "${newNote.title}"`);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to extract note');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleSavePastedNote = () => {
    if (!pasteTitle.trim() || !pasteContent.trim()) {
      onShowToast('Please enter both a note title and lecture content.');
      return;
    }

    const content = pasteContent.trim();
    const words = content.split(/\s+/).length;
    const newNote: StudyNote = {
      id: `note-${Date.now()}`,
      courseCode: pasteCourse,
      language: pasteLang,
      title: pasteTitle.trim(),
      snippet: content.slice(0, 160),
      content,
      sourceFile: 'Pasted_Lecture_Note.txt',
      wordCount: words,
      updatedAt: new Date().toLocaleDateString('en-GB'),
      tags: [pasteCourse.toLowerCase()],
      flashcardCount: 0,
      chunks: chunkNoteText(content),
    };

    onAddNote(newNote);
    setPasteTitle('');
    setPasteContent('');
    onShowToast(`Saved "${newNote.title}" to library`);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-on-surface">{copy.libraryTitle}</h1>
          <p className="text-sm text-on-surface-variant mt-1">{copy.librarySub}</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-on-surface-variant tabular-nums">
          <span className="material-symbols-outlined text-[16px] text-secondary">folder_open</span>
          <span>
            {filteredNotes.length} {filteredNotes.length === 1 ? 'note' : 'notes'} • Semester 2
            (2025/2026)
          </span>
        </div>
      </div>

      {/* Top Filter Bar */}
      <section aria-label="Filter notes" className="glass-panel rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Course filters">
          <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider mr-1">
            Course:
          </span>
          {['All', ...courses.map((c) => c.code)].map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setActiveCourse(code)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                activeCourse === code
                  ? 'bg-primary-container text-on-primary-container font-semibold'
                  : 'bg-surface-container-high/70 text-on-surface-variant border border-border-luminous/10 hover:text-on-surface hover:bg-surface-bright/50'
              }`}
            >
              {code}
            </button>
          ))}
        </div>

        <div
          aria-label="Tag filters"
          role="group"
          className="flex flex-wrap items-center gap-2 pt-2 border-t border-outline-variant/30"
        >
          <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider mr-1">
            Tags:
          </span>
          {availableTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveTag(activeTag === tag ? null : tag)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                activeTag === tag
                  ? 'border border-secondary text-secondary bg-secondary-container/20'
                  : 'bg-surface-container/80 text-on-surface-variant border border-border-luminous/10 hover:border-secondary/50 hover:text-secondary'
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>
      </section>

      {/* Prominent Frosted-Glass Upload & Create Note Panel */}
      <section aria-label="Upload and Create Note" className="glass-panel rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-secondary-container/20 border border-secondary/30 flex items-center justify-center text-secondary shrink-0">
              <span className="material-symbols-outlined text-[22px]">note_add</span>
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-on-surface">
                {copy.uploadTitle}
              </h2>
              <p className="text-xs text-on-surface-variant">{copy.uploadSub}</p>
            </div>
          </div>

          <div className="inline-flex p-1 rounded-lg bg-surface-container-lowest/80 border border-border-luminous/10 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setUploadTab('upload')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                uploadTab === 'upload'
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {copy.tabUpload}
            </button>
            <button
              type="button"
              onClick={() => setUploadTab('paste')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                uploadTab === 'paste'
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {copy.tabPaste}
            </button>
          </div>
        </div>

        {uploadTab === 'upload' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleFileSelected(e.dataTransfer.files?.[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`lg:col-span-2 rounded-xl border-2 border-dashed p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                dragActive
                  ? 'border-secondary bg-secondary/10'
                  : 'border-outline-variant/60 hover:border-secondary/70 bg-surface-container-lowest/40'
              }`}
            >
              <div className="w-12 h-12 rounded-full bg-primary-container/15 border border-primary/25 flex items-center justify-center text-primary mb-3">
                <span className="material-symbols-outlined text-[26px]">cloud_upload</span>
              </div>
              <p className="font-display text-base font-semibold text-on-surface">
                {selectedFile
                  ? `Ready: ${selectedFile.name}`
                  : 'Drag & drop PDF, PNG, JPG, or TXT lecture notes'}
              </p>
              <p className="text-xs text-on-surface-variant mt-1">
                Supports handwritten whiteboard photos & bilingual EN/BM slides • Max 25 MB
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <span className="px-4 py-2 rounded-lg bg-primary-container text-on-primary-container text-xs font-semibold">
                  Browse Files
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md"
                  className="hidden"
                  onChange={(e) => handleFileSelected(e.target.files?.[0])}
                />
                <span className="px-3 py-1.5 rounded-full bg-surface-container/80 border border-border-luminous/10 text-[11px] font-semibold text-tertiary flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">document_scanner</span>
                  OCR Ready
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-surface-container/60 border border-border-luminous/10 p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-on-surface-variant mb-1">
                    Course Code
                  </label>
                  <select
                    value={ocrCourse}
                    onChange={(e) => setOcrCourse(e.target.value)}
                    className="w-full rounded-lg bg-surface-container-lowest/80 border border-border-luminous/15 text-on-surface text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-container"
                  >
                    {courses.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} — {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-on-surface-variant mb-1">
                    Note Language
                  </label>
                  <select
                    value={ocrLang}
                    onChange={(e) => setOcrLang(e.target.value as 'EN' | 'BM' | 'Mixed')}
                    className="w-full rounded-lg bg-surface-container-lowest/80 border border-border-luminous/15 text-on-surface text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-container"
                  >
                    <option value="EN">EN (English)</option>
                    <option value="BM">BM (Bahasa Malaysia)</option>
                    <option value="Mixed">Mixed (EN / BM)</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                disabled={isExtracting}
                onClick={handleExtractAndSave}
                className="w-full py-2.5 rounded-lg bg-secondary-container text-on-secondary-container text-xs font-semibold flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60 transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {isExtracting ? 'hourglass_top' : 'auto_awesome'}
                </span>
                <span>{isExtracting ? 'Extracting with AI...' : 'Extract & Save Note'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                type="text"
                value={pasteTitle}
                onChange={(e) => setPasteTitle(e.target.value)}
                placeholder="Note title (e.g., Week 6 — Binary Search Trees & Traversal)"
                className="w-full rounded-lg bg-surface-container-lowest/80 border border-border-luminous/15 text-on-surface placeholder:text-on-surface-variant/70 text-sm px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-primary-container"
              />
              <div className="flex gap-2">
                <select
                  value={pasteCourse}
                  onChange={(e) => setPasteCourse(e.target.value)}
                  className="flex-1 rounded-lg bg-surface-container-lowest/80 border border-border-luminous/15 text-on-surface text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-container"
                >
                  {courses.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
                <select
                  value={pasteLang}
                  onChange={(e) => setPasteLang(e.target.value as 'EN' | 'BM' | 'Mixed')}
                  className="flex-1 rounded-lg bg-surface-container-lowest/80 border border-border-luminous/15 text-on-surface text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-container"
                >
                  <option value="EN">EN</option>
                  <option value="BM">BM</option>
                  <option value="Mixed">Mixed</option>
                </select>
              </div>
            </div>
            <textarea
              rows={4}
              value={pasteContent}
              onChange={(e) => setPasteContent(e.target.value)}
              placeholder="Paste your lecture transcript, slides text, or rough study notes here..."
              className="w-full rounded-lg bg-surface-container-lowest/80 border border-border-luminous/15 text-on-surface placeholder:text-on-surface-variant/70 text-sm p-3.5 focus:outline-none focus:ring-2 focus:ring-primary-container"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSavePastedNote}
                className="px-5 py-2 rounded-lg bg-primary-container text-on-primary-container text-xs font-semibold flex items-center gap-2 hover:opacity-95 transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">save</span>
                <span>Save to Library</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Notes Grid */}
      <section aria-label="Notes collection">
        {filteredNotes.length === 0 ? (
          <div className="glass-panel rounded-xl p-10 text-center space-y-2">
            <span className="material-symbols-outlined text-3xl text-on-surface-variant">
              search_off
            </span>
            <p className="font-display text-base font-semibold text-on-surface">
              No matching notes found
            </p>
            <p className="text-xs text-on-surface-variant">
              Try clearing your search filter or upload a new lecture note above.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredNotes.map((note) => {
              const langBadgeClass =
                note.language === 'EN'
                  ? 'bg-secondary-container/20 border-secondary/30 text-secondary'
                  : note.language === 'BM'
                    ? 'bg-tertiary-container/25 border-tertiary/30 text-tertiary'
                    : 'bg-accent-amber/20 border-accent-amber/30 text-accent-amber';

              return (
                <article
                  key={note.id}
                  className="glass-panel rounded-xl p-4 flex flex-col justify-between transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="px-2.5 py-1 rounded-full bg-primary-container/20 border border-primary/30 text-primary text-[11px] font-semibold">
                        {note.courseCode}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold ${langBadgeClass}`}
                        >
                          {note.language}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPreviewNote(note)}
                          title="Read full note"
                          className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-bright/40 transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]">visibility</span>
                        </button>
                      </div>
                    </div>

                    <h3
                      onClick={() => setPreviewNote(note)}
                      className="font-display text-base font-semibold text-on-surface mb-1.5 cursor-pointer hover:text-primary transition-colors"
                    >
                      {note.title}
                    </h3>
                    <p className="text-[13px] text-on-surface-variant line-clamp-2 mb-4">
                      {note.snippet}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-on-surface-variant text-xs pb-3 mb-3 border-b border-outline-variant/30 tabular-nums">
                      <span className="flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px]">article</span>
                        {note.wordCount.toLocaleString()} words
                      </span>
                      <span>{note.updatedAt}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenSummary(note.id)}
                        className="py-1.5 px-2 rounded-lg bg-surface-container-high/70 hover:bg-primary-container/25 border border-border-luminous/10 text-on-surface text-xs font-medium flex items-center justify-center gap-1 transition-all cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[15px] text-primary">
                          auto_awesome
                        </span>
                        <span>{copy.summariseBtn}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenFlashcards(note.id)}
                        className="py-1.5 px-2 rounded-lg bg-surface-container-high/70 hover:bg-secondary-container/25 border border-border-luminous/10 text-on-surface text-xs font-medium flex items-center justify-center gap-1 transition-all cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[15px] text-secondary">
                          style
                        </span>
                        <span>{copy.flashcardsBtn}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenQuiz(note.id)}
                        className="py-1.5 px-2 rounded-lg bg-surface-container-high/70 hover:bg-tertiary-container/25 border border-border-luminous/10 text-on-surface text-xs font-medium flex items-center justify-center gap-1 transition-all cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[15px] text-tertiary">
                          quiz
                        </span>
                        <span>{copy.quizBtn}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Full Note Reader Modal */}
      {previewNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="max-w-2xl w-full rounded-xl glass-panel-elevated p-6 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-start justify-between gap-3 border-b border-outline-variant/30 pb-3">
              <div>
                <div className="flex items-center gap-2 text-xs text-secondary font-semibold mb-1">
                  <span>{previewNote.courseCode}</span>
                  <span>·</span>
                  <span>{previewNote.sourceFile}</span>
                  <span>·</span>
                  <span>{previewNote.chunks.length} Chunks</span>
                </div>
                <h3 className="font-display text-xl font-bold text-on-surface">
                  {previewNote.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewNote(null)}
                className="w-8 h-8 rounded-lg bg-surface-container/70 hover:bg-surface-bright/60 flex items-center justify-center text-on-surface-variant cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            <div className="overflow-y-auto space-y-3 pr-1 text-sm text-on-surface/90 whitespace-pre-wrap leading-relaxed bg-surface-container-lowest/60 p-4 rounded-lg border border-border-luminous/10">
              {previewNote.content}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  onDeleteNote(previewNote.id);
                  setPreviewNote(null);
                }}
                className="px-3 py-2 rounded-lg text-xs font-semibold text-accent-rose hover:bg-accent-rose/15 transition-colors cursor-pointer"
              >
                Delete Note
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const id = previewNote.id;
                    setPreviewNote(null);
                    onOpenSummary(id);
                  }}
                  className="px-4 py-2 rounded-lg bg-primary-container text-on-primary-container text-xs font-semibold cursor-pointer"
                >
                  Open AI Summary
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
