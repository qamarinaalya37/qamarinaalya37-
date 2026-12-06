import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  AppView,
  Course,
  Flashcard,
  Language,
  QuizAttempt,
  QuizDefinition,
  Sm2Rating,
  StudyNote,
  SummaryVersion,
  TutorMessage,
  UserProfile,
} from './types';
import {
  DEFAULT_USER,
  DEMO_USERS,
  SEED_COURSES,
  SEED_FLASHCARDS,
  SEED_NOTES,
  SEED_QUIZ,
  SEED_QUIZ_ATTEMPTS,
  SEED_TUTOR_MESSAGES,
} from './data/seedData';
import { calculateSm2 } from './utils/sm2';
import { auth, signOutFirebase } from './firebase/client';
import {
  createCourseInFirestore,
  createFlashcardsInFirestore,
  createNoteInFirestore,
  createTutorMessageInFirestore,
  deleteNoteInFirestore,
  loadOrBootstrapWorkspace,
  recordQuizAttemptInFirestore,
  restoreFullSampleDataInFirestore,
  saveSummaryVersionInFirestore,
  updateCourseMasteryInFirestore,
  updateFlashcardSm2InFirestore,
  updateNoteFlashcardCountInFirestore,
  updatePublicProfileInFirestore,
  updateTutorMessageInFirestore,
} from './firebase/firestoreService';
import { AppShell } from './components/AppShell';
import { LandingAuthView } from './components/LandingAuthView';
import { DashboardView } from './components/DashboardView';
import { NotesLibraryView } from './components/NotesLibraryView';
import { AiSummaryView } from './components/AiSummaryView';
import { FlashcardsView } from './components/FlashcardsView';
import { QuizView } from './components/QuizView';
import { AskMyNotesView } from './components/AskMyNotesView';
import { CoursesView, SettingsView } from './components/CoursesAndSettingsViews';

const STORAGE_KEY = 'studybuddy_my_state_v1';

interface PersistedState {
  isAuthenticated: boolean;
  user: UserProfile;
  language: Language;
  isDark: boolean;
  courses: Course[];
  notes: StudyNote[];
  flashcards: Flashcard[];
  quizAttempts: QuizAttempt[];
  tutorMessages: TutorMessage[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        isAuthenticated: parsed.isAuthenticated ?? false,
        user: parsed.user ?? DEFAULT_USER,
        language: parsed.language ?? 'EN',
        isDark: parsed.isDark ?? true,
        courses: parsed.courses?.length ? parsed.courses : SEED_COURSES,
        notes: parsed.notes?.length ? parsed.notes : SEED_NOTES,
        flashcards: parsed.flashcards?.length ? parsed.flashcards : SEED_FLASHCARDS,
        quizAttempts: parsed.quizAttempts?.length ? parsed.quizAttempts : SEED_QUIZ_ATTEMPTS,
        tutorMessages: parsed.tutorMessages?.length
          ? parsed.tutorMessages
          : SEED_TUTOR_MESSAGES,
      };
    }
  } catch {
    // ignore storage corruption
  }
  return {
    isAuthenticated: false,
    user: DEFAULT_USER,
    language: 'EN',
    isDark: true,
    courses: SEED_COURSES,
    notes: SEED_NOTES,
    flashcards: SEED_FLASHCARDS,
    quizAttempts: SEED_QUIZ_ATTEMPTS,
    tutorMessages: SEED_TUTOR_MESSAGES,
  };
}

export default function App() {
  const initial = loadInitialState();

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [fatalSyncError, setFatalSyncError] = useState<Error | null>(null);
  const hadFirebaseSessionRef = useRef(false);

  const [isAuthenticated, setIsAuthenticated] = useState(initial.isAuthenticated);
  const [user, setUser] = useState<UserProfile>(initial.user);
  const [activeView, setActiveView] = useState<AppView>(
    initial.isAuthenticated ? 'dashboard' : 'landing'
  );
  const [language, setLanguage] = useState<Language>(initial.language);
  const [isDark, setIsDark] = useState<boolean>(initial.isDark);
  const [searchQuery, setSearchQuery] = useState('');
  const [libraryTab, setLibraryTab] = useState<'upload' | 'paste'>('upload');

  const [courses, setCourses] = useState<Course[]>(initial.courses);
  const [notes, setNotes] = useState<StudyNote[]>(initial.notes);
  const [selectedNoteId, setSelectedNoteId] = useState<string>(
    initial.notes[0]?.id ?? SEED_NOTES[0].id
  );
  const [flashcards, setFlashcards] = useState<Flashcard[]>(initial.flashcards);
  const [activeQuiz, setActiveQuiz] = useState<QuizDefinition>(SEED_QUIZ);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>(initial.quizAttempts);
  const [tutorMessages, setTutorMessages] = useState<TutorMessage[]>(initial.tutorMessages);

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  if (fatalSyncError) {
    throw fatalSyncError;
  }

  const runCloudTask = (task: () => Promise<void>) => {
    void task().catch((err) => {
      setFatalSyncError(err instanceof Error ? err : new Error(String(err)));
    });
  };

  // Subscribe to Firebase Auth state and hydrate Firestore workspace
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        if (!fbUser.emailVerified) {
          setToastMsg('Please sign in with a verified Google email address.');
          await signOutFirebase();
          setFirebaseUser(null);
          setAuthReady(true);
          return;
        }

        hadFirebaseSessionRef.current = true;
        setFirebaseUser(fbUser);
        setIsSyncingCloud(true);
        try {
          const workspace = await loadOrBootstrapWorkspace(fbUser);
          setUser(workspace.user);
          setLanguage(workspace.language);
          setIsDark(workspace.isDark);
          setCourses(workspace.courses);
          setNotes(workspace.notes);
          setFlashcards(workspace.flashcards);
          setQuizAttempts(
            workspace.quizAttempts.length ? workspace.quizAttempts : SEED_QUIZ_ATTEMPTS
          );
          setTutorMessages(workspace.tutorMessages);
          if (workspace.notes[0]) {
            setSelectedNoteId(workspace.notes[0].id);
          }
          setIsAuthenticated(true);
          setActiveView((curr) => (curr === 'landing' ? 'dashboard' : curr));
        } catch (err) {
          setFatalSyncError(err instanceof Error ? err : new Error(String(err)));
        } finally {
          setIsSyncingCloud(false);
          setAuthReady(true);
        }
      } else {
        setFirebaseUser(null);
        if (hadFirebaseSessionRef.current) {
          hadFirebaseSessionRef.current = false;
          setIsAuthenticated(false);
          setActiveView('landing');
        }
        setAuthReady(true);
      }
    });
    return () => unsubscribe();
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  // Persist local preview state when not using Firebase Cloud Sync
  useEffect(() => {
    if (firebaseUser) return;
    try {
      const payload: PersistedState = {
        isAuthenticated,
        user,
        language,
        isDark,
        courses,
        notes,
        flashcards,
        quizAttempts,
        tutorMessages,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota error
    }
  }, [
    firebaseUser,
    isAuthenticated,
    user,
    language,
    isDark,
    courses,
    notes,
    flashcards,
    quizAttempts,
    tutorMessages,
  ]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  const handleAuthenticate = (email: string, name?: string) => {
    const matched = DEMO_USERS[email.toLowerCase()];
    if (matched) {
      setUser(matched);
    } else {
      setUser({
        ...DEFAULT_USER,
        name: name || email.split('@')[0],
        email,
      });
    }
    setIsAuthenticated(true);
    setActiveView('dashboard');
    showToast(`Signed in locally as ${email}`);
  };

  const handleLanguageChange = (nextLang: Language) => {
    setLanguage(nextLang);
    if (firebaseUser) {
      runCloudTask(() => updatePublicProfileInFirestore(firebaseUser.uid, { language: nextLang }));
    }
  };

  const handleToggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      if (firebaseUser) {
        runCloudTask(() => updatePublicProfileInFirestore(firebaseUser.uid, { isDark: next }));
      }
      return next;
    });
  };

  const handleUpdateUser = (nextUser: UserProfile) => {
    setUser(nextUser);
    if (firebaseUser) {
      runCloudTask(() =>
        updatePublicProfileInFirestore(firebaseUser.uid, {
          displayName: nextUser.name,
          program: nextUser.program,
          university: nextUser.university,
          semester: nextUser.semester,
          streakDays: nextUser.streakDays,
        })
      );
    }
  };

  const handleAddCourse = (course: Course) => {
    setCourses((prev) => {
      const exists = prev.some((c) => c.code === course.code);
      return exists ? prev.map((c) => (c.code === course.code ? course : c)) : [...prev, course];
    });
    if (firebaseUser) {
      runCloudTask(() => createCourseInFirestore(firebaseUser.uid, course));
    }
  };

  const handleAddNote = (newNote: StudyNote) => {
    setNotes((prev) => [newNote, ...prev]);
    if (firebaseUser) {
      runCloudTask(() => createNoteInFirestore(firebaseUser.uid, newNote));
    }
  };

  const handleDeleteNote = (noteId: string) => {
    setNotes((prev) => {
      const next = prev.filter((n) => n.id !== noteId);
      if (selectedNoteId === noteId && next[0]) {
        setSelectedNoteId(next[0].id);
      }
      return next;
    });
    if (firebaseUser) {
      runCloudTask(() => deleteNoteInFirestore(firebaseUser.uid, noteId));
    }
    showToast('Note removed from library');
  };

  const handleSaveSummaryVersion = (noteId: string, version: SummaryVersion) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId
          ? { ...n, summaryVersions: [version, ...(n.summaryVersions ?? [])] }
          : n
      )
    );
    if (firebaseUser) {
      runCloudTask(() => saveSummaryVersionInFirestore(firebaseUser.uid, noteId, version));
    }
  };

  const handleRateFlashcard = (cardId: string, rating: Sm2Rating) => {
    let updatedCard: Flashcard | null = null;
    setFlashcards((prev) =>
      prev.map((c) => {
        if (c.id === cardId) {
          updatedCard = calculateSm2(c, rating);
          return updatedCard;
        }
        return c;
      })
    );
    if (firebaseUser && updatedCard) {
      const cardToSync = updatedCard;
      runCloudTask(() => updateFlashcardSm2InFirestore(firebaseUser.uid, cardToSync));
    }
  };

  const handleAddFlashcards = (newCards: Flashcard[]) => {
    setFlashcards((prev) => [...newCards, ...prev]);
    if (newCards[0]) {
      const targetNoteId = newCards[0].noteId;
      const targetNote = notes.find((n) => n.id === targetNoteId);
      const nextCount = (targetNote?.flashcardCount ?? 0) + newCards.length;
      setNotes((prev) =>
        prev.map((n) => (n.id === targetNoteId ? { ...n, flashcardCount: nextCount } : n))
      );
      if (firebaseUser) {
        runCloudTask(async () => {
          await createFlashcardsInFirestore(firebaseUser.uid, newCards);
          if (targetNote) {
            await updateNoteFlashcardCountInFirestore(firebaseUser.uid, targetNoteId, nextCount);
          }
        });
      }
    }
  };

  const handleRecordAttempt = (attempt: QuizAttempt) => {
    setQuizAttempts((prev) => [attempt, ...prev]);
    let updatedMastery: number | null = null;
    setCourses((prev) =>
      prev.map((c) => {
        if (c.code === attempt.courseCode) {
          updatedMastery = Math.round((c.mastery + attempt.percentage) / 2);
          return { ...c, mastery: updatedMastery };
        }
        return c;
      })
    );
    if (firebaseUser) {
      runCloudTask(async () => {
        await recordQuizAttemptInFirestore(firebaseUser.uid, attempt);
        if (updatedMastery !== null) {
          await updateCourseMasteryInFirestore(
            firebaseUser.uid,
            attempt.courseCode,
            updatedMastery
          );
        }
      });
    }
  };

  const handleAddTutorMessages = (newMsgs: TutorMessage[]) => {
    setTutorMessages((prev) => [...prev, ...newMsgs]);
    if (firebaseUser) {
      const contextNoteId = selectedNoteId || notes[0]?.id || 'note-csc248-ll';
      runCloudTask(async () => {
        for (const msg of newMsgs) {
          await createTutorMessageInFirestore(firebaseUser.uid, contextNoteId, msg);
        }
      });
    }
  };

  const handleUpdateTutorMessage = (
    msgId: string,
    updater: (prev: TutorMessage) => TutorMessage
  ) => {
    let nextMsg: TutorMessage | null = null;
    setTutorMessages((prev) =>
      prev.map((m) => {
        if (m.id === msgId) {
          nextMsg = updater(m);
          return nextMsg;
        }
        return m;
      })
    );
    if (firebaseUser && nextMsg) {
      const msgToSync = nextMsg;
      runCloudTask(() => updateTutorMessageInFirestore(firebaseUser.uid, msgToSync));
    }
  };

  const handleResetDemoData = () => {
    if (firebaseUser) {
      setIsSyncingCloud(true);
      runCloudTask(async () => {
        try {
          await restoreFullSampleDataInFirestore(firebaseUser);
          const workspace = await loadOrBootstrapWorkspace(firebaseUser);
          setCourses(workspace.courses);
          setNotes(workspace.notes);
          setFlashcards(workspace.flashcards);
          setQuizAttempts(
            workspace.quizAttempts.length ? workspace.quizAttempts : SEED_QUIZ_ATTEMPTS
          );
          setTutorMessages(workspace.tutorMessages);
          if (workspace.notes[0]) setSelectedNoteId(workspace.notes[0].id);
          showToast('Sample Malaysian university study data synced to Firestore');
        } finally {
          setIsSyncingCloud(false);
        }
      });
      return;
    }

    setCourses(SEED_COURSES);
    setNotes(SEED_NOTES);
    setFlashcards(SEED_FLASHCARDS);
    setQuizAttempts(SEED_QUIZ_ATTEMPTS);
    setTutorMessages(SEED_TUTOR_MESSAGES);
    setSelectedNoteId(SEED_NOTES[0].id);
    showToast('Sample Malaysian university study data restored');
  };

  const handleSignOut = async () => {
    if (firebaseUser) {
      try {
        await signOutFirebase();
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Sign out failed');
        return;
      }
    }
    setIsAuthenticated(false);
    setActiveView('landing');
    showToast('Signed out');
  };

  const activeNote = notes.find((n) => n.id === selectedNoteId) ?? notes[0];

  if (!authReady || isSyncingCloud) {
    return (
      <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-6">
        <div className="glass-panel-elevated rounded-xl px-6 py-5 flex items-center gap-3 shadow-xl">
          <span className="material-symbols-outlined text-primary animate-spin text-2xl">
            progress_activity
          </span>
          <div>
            <p className="font-display text-sm font-semibold text-on-surface">
              StudyBuddy MY
            </p>
            <p className="text-xs text-on-surface-variant">
              {isSyncingCloud ? 'Syncing your study workspace...' : 'Connecting...'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {!isAuthenticated || activeView === 'landing' ? (
        <LandingAuthView
          language={language}
          onLanguageChange={handleLanguageChange}
          onAuthenticate={handleAuthenticate}
          onShowToast={showToast}
        />
      ) : (
        <AppShell
          activeView={activeView}
          onNavigate={setActiveView}
          language={language}
          onLanguageChange={handleLanguageChange}
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          user={user}
        >
          {activeView === 'dashboard' && (
            <DashboardView
              user={user}
              language={language}
              courses={courses}
              notes={notes}
              flashcards={flashcards}
              quizAttempts={quizAttempts}
              searchQuery={searchQuery}
              onNavigate={setActiveView}
              onOpenLibraryTab={(tab) => {
                setLibraryTab(tab);
                setActiveView('library');
              }}
              onOpenNoteSummary={(noteId) => {
                setSelectedNoteId(noteId);
                setActiveView('summary');
              }}
            />
          )}

          {activeView === 'library' && (
            <NotesLibraryView
              language={language}
              courses={courses}
              notes={notes}
              searchQuery={searchQuery}
              initialTab={libraryTab}
              onAddNote={handleAddNote}
              onDeleteNote={handleDeleteNote}
              onOpenSummary={(noteId) => {
                setSelectedNoteId(noteId);
                setActiveView('summary');
              }}
              onOpenFlashcards={(noteId) => {
                setSelectedNoteId(noteId);
                setActiveView('flashcards');
              }}
              onOpenQuiz={(noteId) => {
                setSelectedNoteId(noteId);
                setActiveView('quizzes');
              }}
              onShowToast={showToast}
            />
          )}

          {activeView === 'summary' && activeNote && (
            <AiSummaryView
              note={activeNote}
              allNotes={notes}
              language={language}
              onLanguageChange={handleLanguageChange}
              onSelectNote={setSelectedNoteId}
              onSaveSummaryVersion={handleSaveSummaryVersion}
              onBackToLibrary={() => setActiveView('library')}
              onShowToast={showToast}
            />
          )}

          {activeView === 'flashcards' && (
            <FlashcardsView
              language={language}
              flashcards={flashcards}
              notes={notes}
              selectedNoteId={selectedNoteId}
              onRateCard={handleRateFlashcard}
              onAddFlashcards={handleAddFlashcards}
              onSelectNoteId={setSelectedNoteId}
              onBackToNotes={() => setActiveView('library')}
              onShowToast={showToast}
            />
          )}

          {activeView === 'quizzes' && (
            <QuizView
              language={language}
              notes={notes}
              selectedNoteId={selectedNoteId}
              activeQuiz={activeQuiz}
              latestAttempt={quizAttempts[0] ?? SEED_QUIZ_ATTEMPTS[0]}
              onSetActiveQuiz={setActiveQuiz}
              onRecordAttempt={handleRecordAttempt}
              onAskMyNotes={(noteId) => {
                setSelectedNoteId(noteId);
                setActiveView('ask');
              }}
              onShowToast={showToast}
            />
          )}

          {activeView === 'ask' && (
            <AskMyNotesView
              language={language}
              notes={notes}
              selectedNoteId={selectedNoteId}
              messages={tutorMessages}
              onSelectNoteId={setSelectedNoteId}
              onAddMessages={handleAddTutorMessages}
              onUpdateMessage={handleUpdateTutorMessage}
              onShowToast={showToast}
            />
          )}

          {activeView === 'courses' && (
            <CoursesView
              courses={courses}
              notes={notes}
              flashcards={flashcards}
              onAddCourse={handleAddCourse}
              onNavigate={setActiveView}
              onSelectNoteForSummary={(noteId) => {
                setSelectedNoteId(noteId);
                setActiveView('summary');
              }}
              onShowToast={showToast}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              user={user}
              language={language}
              isDark={isDark}
              onUpdateUser={handleUpdateUser}
              onLanguageChange={handleLanguageChange}
              onToggleTheme={handleToggleTheme}
              onResetDemoData={handleResetDemoData}
              onSignOut={() => void handleSignOut()}
              onShowToast={showToast}
            />
          )}
        </AppShell>
      )}

      {/* Global Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl glass-panel-elevated text-on-surface text-[13px] flex items-center gap-2.5 shadow-xl no-print">
          <span className="material-symbols-outlined text-tertiary text-[18px]">check_circle</span>
          <span>{toastMsg}</span>
        </div>
      )}
    </>
  );
}
