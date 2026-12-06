import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Course,
  Flashcard,
  Language,
  QuizAttempt,
  StudyNote,
  SummaryVersion,
  TutorMessage,
  UserProfile,
} from '../types';
import {
  DEFAULT_USER,
  SEED_COURSES,
  SEED_FLASHCARDS,
  SEED_NOTES,
  SEED_QUIZ_ATTEMPTS,
  SEED_TUTOR_MESSAGES,
  STUDENT_AVATAR_PATH,
} from '../data/seedData';
import { db, handleFirestoreError, OperationType } from './client';

export function sanitizeId(raw: string, fallback = 'item'): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '-');
  const trimmed = cleaned.slice(0, 128);
  return trimmed.length > 0 ? trimmed : fallback;
}

export function sanitizeCourseCode(raw: string): string {
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-')
    .replace(/[^A-Z0-9_-]/g, '');
  return (cleaned || 'COURSE').slice(0, 24);
}

function nonEmpty(val: string | undefined | null, fallback: string, maxLen: number): string {
  const trimmed = (val ?? '').trim();
  const safe = trimmed.length > 0 ? trimmed : fallback;
  return safe.slice(0, maxLen);
}

function bounded(val: string | undefined | null, maxLen: number): string {
  return (val ?? '').slice(0, maxLen);
}

export interface WorkspacePayload {
  user: UserProfile;
  language: Language;
  isDark: boolean;
  courses: Course[];
  notes: StudyNote[];
  flashcards: Flashcard[];
  quizAttempts: QuizAttempt[];
  tutorMessages: TutorMessage[];
}

function buildNotePayload(uid: string, note: StudyNote) {
  return {
    ownerId: uid,
    courseCode: sanitizeCourseCode(note.courseCode),
    language: (['EN', 'BM', 'Mixed'].includes(note.language) ? note.language : 'EN') as
      | 'EN'
      | 'BM'
      | 'Mixed',
    title: nonEmpty(note.title, 'Untitled Lecture Note', 200),
    snippet: bounded(note.snippet, 400),
    content: nonEmpty(note.content, 'Lecture content', 100000),
    sourceFile: nonEmpty(note.sourceFile, 'Note.txt', 200),
    wordCount: Math.max(0, Math.min(500000, Math.round(note.wordCount || 0))),
    updatedAtLabel: bounded(note.updatedAt, 32),
    tags: (note.tags || []).filter((t) => typeof t === 'string' && t.trim().length > 0).slice(0, 10),
    flashcardCount: Math.max(0, Math.min(500, Math.round(note.flashcardCount || 0))),
    chunks: (note.chunks || []).slice(0, 40).map((c, idx) => ({
      id: sanitizeId(c.id || `chunk-${idx + 1}`, `chunk-${idx + 1}`),
      label: bounded(c.label || `Chunk #${idx + 1}`, 80),
      text: bounded(c.text, 5000),
    })),
  };
}

function buildSummaryPayload(uid: string, noteId: string, version: SummaryVersion) {
  return {
    ownerId: uid,
    noteId: sanitizeId(noteId, 'note'),
    version: nonEmpty(version.version, 'v1', 16),
    date: bounded(version.date, 32),
    mode: (['tldr', 'detailed', 'bullets', 'exam'].includes(version.mode)
      ? version.mode
      : 'detailed') as SummaryVersion['mode'],
    en: version.en,
    bm: version.bm,
  };
}

function buildFlashcardPayload(uid: string, card: Flashcard) {
  const payload: Record<string, unknown> = {
    ownerId: uid,
    noteId: sanitizeId(card.noteId, 'note'),
    courseCode: sanitizeCourseCode(card.courseCode),
    deckTitle: nonEmpty(card.deckTitle, 'Study Deck', 200),
    topic: nonEmpty(card.topic, 'Core Topic', 120),
    difficulty: (['Easy', 'Medium', 'Hard'].includes(card.difficulty)
      ? card.difficulty
      : 'Medium') as Flashcard['difficulty'],
    questionEn: nonEmpty(card.questionEn, 'Question', 1000),
    questionBm: nonEmpty(card.questionBm, card.questionEn || 'Soalan', 1000),
    answerEn: nonEmpty(card.answerEn, 'Answer', 1000),
    answerBm: nonEmpty(card.answerBm, card.answerEn || 'Jawapan', 1000),
    explanationEn: bounded(card.explanationEn, 2000),
    explanationBm: bounded(card.explanationBm, 2000),
    repetitions: Math.max(0, Math.min(1000, Math.round(card.repetitions || 0))),
    intervalDays: Math.max(0, Number(card.intervalDays || 0)),
    easeFactor: Math.max(1.3, Math.min(5.0, Number(card.easeFactor || 2.5))),
    dueAt: Math.round(card.dueAt || Date.now()),
  };
  if (typeof card.lastReviewedAt === 'number' && Number.isFinite(card.lastReviewedAt)) {
    payload.lastReviewedAt = Math.round(card.lastReviewedAt);
  }
  return payload;
}

function buildTutorMessagePayload(uid: string, noteId: string, msg: TutorMessage) {
  const payload: Record<string, unknown> = {
    ownerId: uid,
    noteId: sanitizeId(noteId, 'note-csc248-ll'),
    role: msg.role === 'student' ? 'student' : 'tutor',
    timestamp: bounded(msg.timestamp, 32),
    text: nonEmpty(msg.text, '...', 12000),
  };
  if (typeof msg.foundInNotes === 'boolean') {
    payload.foundInNotes = msg.foundInNotes;
  }
  if (typeof msg.missingConcept === 'string') {
    payload.missingConcept = bounded(msg.missingConcept, 200);
  }
  if (Array.isArray(msg.citations)) {
    payload.citations = msg.citations.slice(0, 10).map((c) => ({
      label: bounded(c.label, 200),
      excerpt: bounded(c.excerpt, 2000),
    }));
  }
  if (typeof msg.generalAnswer === 'string') {
    payload.generalAnswer = bounded(msg.generalAnswer, 12000);
  }
  if (typeof msg.showGeneralAnswer === 'boolean') {
    payload.showGeneralAnswer = msg.showGeneralAnswer;
  }
  if (msg.activeStyle && ['standard', 'eli5', 'example', 'exam_tip'].includes(msg.activeStyle)) {
    payload.activeStyle = msg.activeStyle;
  }
  if (typeof msg.sourceQuestion === 'string') {
    payload.sourceQuestion = bounded(msg.sourceQuestion, 2000);
  }
  return payload;
}

async function seedStarterDocsForUser(firebaseUser: User): Promise<void> {
  const uid = firebaseUser.uid;
  const email = nonEmpty(firebaseUser.email, 'student@example.com', 254);
  const displayName = nonEmpty(
    firebaseUser.displayName || email.split('@')[0],
    DEFAULT_USER.name,
    120
  );

  // Batch 1 (10 docs total: private/info, public/profile, 3 courses, 2 notes, 3 flashcards)
  const batchPath = `users/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'private', 'info'), {
      uid,
      email,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', uid, 'public', 'profile'), {
      uid,
      displayName,
      program: DEFAULT_USER.program,
      university: DEFAULT_USER.university,
      semester: DEFAULT_USER.semester,
      streakDays: DEFAULT_USER.streakDays,
      language: 'EN',
      isDark: true,
      seededDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const course of SEED_COURSES.slice(0, 3)) {
      const courseId = sanitizeCourseCode(course.code);
      batch.set(doc(db, 'users', uid, 'courses', courseId), {
        ownerId: uid,
        code: courseId,
        name: nonEmpty(course.name, 'Course', 160),
        lecturer: nonEmpty(course.lecturer, 'Lecturer', 120),
        color: course.color,
        mastery: course.mastery,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const note of SEED_NOTES.slice(0, 2)) {
      const noteId = sanitizeId(note.id, 'note');
      batch.set(doc(db, 'users', uid, 'notes', noteId), {
        ...buildNotePayload(uid, note),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const card of [SEED_FLASHCARDS[0], SEED_FLASHCARDS[1], SEED_FLASHCARDS[5]]) {
      const cardId = sanitizeId(card.id, 'card');
      batch.set(doc(db, 'users', uid, 'flashcards', cardId), {
        ...buildFlashcardPayload(uid, card),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, batchPath);
  }

  // Write starter summary after parent note exists (Master Gate requires parent note doc)
  const starterNote = SEED_NOTES[0];
  const starterSummary = starterNote.summaryVersions?.[0];
  if (starterSummary) {
    const summaryPath = `users/${uid}/notes/${starterNote.id}/summaries/${starterSummary.version}`;
    try {
      await setDoc(doc(db, 'users', uid, 'notes', starterNote.id, 'summaries', starterSummary.version), {
        ...buildSummaryPayload(uid, starterNote.id, starterSummary),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, summaryPath);
    }
  }

  // Write 1 starter quiz attempt & 2 starter tutor messages so Results and Ask My Notes have initial context
  const attempt = SEED_QUIZ_ATTEMPTS[0];
  if (attempt) {
    await recordQuizAttemptInFirestore(uid, attempt);
  }
  for (const msg of SEED_TUTOR_MESSAGES.slice(0, 2)) {
    await createTutorMessageInFirestore(uid, starterNote.id, msg);
  }
}

export async function loadOrBootstrapWorkspace(firebaseUser: User): Promise<WorkspacePayload> {
  const uid = firebaseUser.uid;
  const profilePath = `users/${uid}/public/profile`;

  let profileSnap;
  try {
    profileSnap = await getDoc(doc(db, 'users', uid, 'public', 'profile'));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  if (!profileSnap.exists()) {
    await seedStarterDocsForUser(firebaseUser);
    try {
      profileSnap = await getDoc(doc(db, 'users', uid, 'public', 'profile'));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, profilePath);
    }
  }

  const profileData = profileSnap.data() ?? {};
  const userProfile: UserProfile = {
    name: String(profileData.displayName || firebaseUser.displayName || DEFAULT_USER.name),
    email: String(firebaseUser.email || DEFAULT_USER.email),
    role: 'Student',
    program: String(profileData.program || DEFAULT_USER.program),
    university: String(profileData.university || DEFAULT_USER.university),
    semester: String(profileData.semester || DEFAULT_USER.semester),
    avatar: firebaseUser.photoURL || STUDENT_AVATAR_PATH,
    streakDays: typeof profileData.streakDays === 'number' ? profileData.streakDays : DEFAULT_USER.streakDays,
  };
  const language: Language = profileData.language === 'BM' ? 'BM' : 'EN';
  const isDark: boolean = typeof profileData.isDark === 'boolean' ? profileData.isDark : true;

  // Bounded scoped reads across collections
  const coursesPath = `users/${uid}/courses`;
  const notesPath = `users/${uid}/notes`;
  const flashcardsPath = `users/${uid}/flashcards`;
  const attemptsPath = `users/${uid}/quizAttempts`;
  const tutorPath = `users/${uid}/tutorMessages`;

  let coursesSnap;
  let notesSnap;
  let flashcardsSnap;
  let attemptsSnap;
  let tutorSnap;

  try {
    [coursesSnap, notesSnap, flashcardsSnap, attemptsSnap, tutorSnap] = await Promise.all([
      getDocs(query(collection(db, coursesPath), where('ownerId', '==', uid), limit(50))),
      getDocs(query(collection(db, notesPath), where('ownerId', '==', uid), limit(50))),
      getDocs(query(collection(db, flashcardsPath), where('ownerId', '==', uid), limit(100))),
      getDocs(query(collection(db, attemptsPath), where('ownerId', '==', uid), limit(30))),
      getDocs(query(collection(db, tutorPath), where('ownerId', '==', uid), limit(60))),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}`);
  }

  const courses: Course[] = coursesSnap.docs.map((d) => {
    const data = d.data();
    return {
      code: String(data.code || d.id),
      name: String(data.name || ''),
      lecturer: String(data.lecturer || ''),
      color: (data.color || 'primary') as Course['color'],
      mastery: Number(data.mastery ?? 0),
    };
  });

  const notes: StudyNote[] = await Promise.all(
    notesSnap.docs.map(async (d) => {
      const data = d.data();
      const summariesPath = `users/${uid}/notes/${d.id}/summaries`;
      let summaries: SummaryVersion[] = [];
      try {
        const sumSnap = await getDocs(
          query(collection(db, summariesPath), where('ownerId', '==', uid), limit(10))
        );
        summaries = sumSnap.docs
          .map((sd) => {
            const sdata = sd.data();
            return {
              version: String(sdata.version || sd.id),
              date: String(sdata.date || ''),
              mode: sdata.mode as SummaryVersion['mode'],
              en: sdata.en,
              bm: sdata.bm,
            };
          })
          .sort((a, b) => b.version.localeCompare(a.version));
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, summariesPath);
      }

      return {
        id: d.id,
        courseCode: String(data.courseCode || 'CSC248'),
        language: (data.language || 'EN') as StudyNote['language'],
        title: String(data.title || 'Untitled Note'),
        snippet: String(data.snippet || ''),
        content: String(data.content || ''),
        sourceFile: String(data.sourceFile || ''),
        wordCount: Number(data.wordCount ?? 0),
        updatedAt: String(data.updatedAtLabel || ''),
        tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
        flashcardCount: Number(data.flashcardCount ?? 0),
        chunks: Array.isArray(data.chunks) ? data.chunks : [],
        summaryVersions: summaries.length > 0 ? summaries : undefined,
      };
    })
  );

  const flashcards: Flashcard[] = flashcardsSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      noteId: String(data.noteId || ''),
      courseCode: String(data.courseCode || ''),
      deckTitle: String(data.deckTitle || ''),
      topic: String(data.topic || ''),
      difficulty: (data.difficulty || 'Medium') as Flashcard['difficulty'],
      questionEn: String(data.questionEn || ''),
      questionBm: String(data.questionBm || ''),
      answerEn: String(data.answerEn || ''),
      answerBm: String(data.answerBm || ''),
      explanationEn: String(data.explanationEn || ''),
      explanationBm: String(data.explanationBm || ''),
      repetitions: Number(data.repetitions ?? 0),
      intervalDays: Number(data.intervalDays ?? 0),
      easeFactor: Number(data.easeFactor ?? 2.5),
      dueAt: Number(data.dueAt ?? Date.now()),
      ...(typeof data.lastReviewedAt === 'number' ? { lastReviewedAt: data.lastReviewedAt } : {}),
    };
  });

  const quizAttempts: QuizAttempt[] = attemptsSnap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        quizId: String(data.quizId || ''),
        courseCode: String(data.courseCode || ''),
        courseName: String(data.courseName || ''),
        quizTitle: String(data.quizTitle || ''),
        completedOn: String(data.completedOn || ''),
        timeTakenSeconds: Number(data.timeTakenSeconds ?? 0),
        objectiveAnswers: (data.objectiveAnswers || {}) as Record<string, number>,
        structuredAnswer: String(data.structuredAnswer || ''),
        rubricResults: Array.isArray(data.rubricResults) ? data.rubricResults : [],
        scoreEarned: Number(data.scoreEarned ?? 0),
        scoreTotal: Number(data.scoreTotal ?? 1),
        percentage: Number(data.percentage ?? 0),
        weakTopics: Array.isArray(data.weakTopics) ? data.weakTopics : [],
        partA: Array.isArray(data.partA) ? data.partA : [],
        partB: data.partB,
        _sortTime: d.id.startsWith('attempt-seed') ? 0 : Number(d.id.replace(/\D/g, '')) || 1,
      };
    })
    .sort((a, b) => b._sortTime - a._sortTime)
    .map(({ _sortTime: _ignored, ...rest }) => rest);

  const tutorMessages: TutorMessage[] = tutorSnap.docs
    .map((d) => {
      const data = d.data();
      const createdSec =
        data.createdAt && typeof data.createdAt.toMillis === 'function'
          ? data.createdAt.toMillis()
          : 0;
      return {
        id: d.id,
        role: (data.role === 'student' ? 'student' : 'tutor') as TutorMessage['role'],
        timestamp: String(data.timestamp || ''),
        text: String(data.text || ''),
        ...(typeof data.foundInNotes === 'boolean' ? { foundInNotes: data.foundInNotes } : {}),
        ...(typeof data.missingConcept === 'string'
          ? { missingConcept: data.missingConcept }
          : {}),
        ...(Array.isArray(data.citations) ? { citations: data.citations } : {}),
        ...(typeof data.generalAnswer === 'string' ? { generalAnswer: data.generalAnswer } : {}),
        ...(typeof data.showGeneralAnswer === 'boolean'
          ? { showGeneralAnswer: data.showGeneralAnswer }
          : {}),
        ...(data.activeStyle ? { activeStyle: data.activeStyle } : {}),
        ...(typeof data.sourceQuestion === 'string'
          ? { sourceQuestion: data.sourceQuestion }
          : {}),
        _sortTime: createdSec,
      };
    })
    .sort((a, b) => a._sortTime - b._sortTime)
    .map(({ _sortTime: _ignored, ...rest }) => rest);

  return {
    user: userProfile,
    language,
    isDark,
    courses,
    notes,
    flashcards,
    quizAttempts,
    tutorMessages,
  };
}

export async function updatePublicProfileInFirestore(
  uid: string,
  updates: Partial<{
    displayName: string;
    program: string;
    university: string;
    semester: string;
    streakDays: number;
    language: Language;
    isDark: boolean;
  }>
): Promise<void> {
  const path = `users/${uid}/public/profile`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.displayName !== undefined) {
      clean.displayName = nonEmpty(updates.displayName, DEFAULT_USER.name, 120);
    }
    if (updates.program !== undefined) {
      clean.program = nonEmpty(updates.program, DEFAULT_USER.program, 160);
    }
    if (updates.university !== undefined) {
      clean.university = nonEmpty(updates.university, DEFAULT_USER.university, 160);
    }
    if (updates.semester !== undefined) {
      clean.semester = nonEmpty(updates.semester, DEFAULT_USER.semester, 80);
    }
    if (updates.streakDays !== undefined) {
      clean.streakDays = Math.max(0, Math.min(3650, Math.round(updates.streakDays)));
    }
    if (updates.language !== undefined) {
      clean.language = updates.language === 'BM' ? 'BM' : 'EN';
    }
    if (updates.isDark !== undefined) {
      clean.isDark = Boolean(updates.isDark);
    }
    await updateDoc(doc(db, 'users', uid, 'public', 'profile'), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCourseInFirestore(uid: string, course: Course): Promise<void> {
  const courseId = sanitizeCourseCode(course.code);
  const path = `users/${uid}/courses/${courseId}`;
  const ref = doc(db, 'users', uid, 'courses', courseId);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        name: nonEmpty(course.name, courseId, 160),
        lecturer: nonEmpty(course.lecturer, 'Faculty Lecturer', 120),
        color: (['primary', 'secondary', 'tertiary', 'amber'].includes(course.color)
          ? course.color
          : 'primary') as Course['color'],
        mastery: Math.max(0, Math.min(100, Number(course.mastery || 0))),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        code: courseId,
        name: nonEmpty(course.name, courseId, 160),
        lecturer: nonEmpty(course.lecturer, 'Faculty Lecturer', 120),
        color: (['primary', 'secondary', 'tertiary', 'amber'].includes(course.color)
          ? course.color
          : 'primary') as Course['color'],
        mastery: Math.max(0, Math.min(100, Number(course.mastery || 0))),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCourseMasteryInFirestore(
  uid: string,
  courseCode: string,
  mastery: number
): Promise<void> {
  const courseId = sanitizeCourseCode(courseCode);
  const path = `users/${uid}/courses/${courseId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'courses', courseId), {
      mastery: Math.max(0, Math.min(100, Math.round(mastery))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createNoteInFirestore(uid: string, note: StudyNote): Promise<void> {
  const noteId = sanitizeId(note.id, `note-${Date.now()}`);
  const path = `users/${uid}/notes/${noteId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'notes', noteId), {
      ...buildNotePayload(uid, note),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteNoteInFirestore(uid: string, noteId: string): Promise<void> {
  const cleanId = sanitizeId(noteId, noteId);
  const path = `users/${uid}/notes/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notes', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateNoteFlashcardCountInFirestore(
  uid: string,
  noteId: string,
  flashcardCount: number
): Promise<void> {
  const cleanId = sanitizeId(noteId, noteId);
  const path = `users/${uid}/notes/${cleanId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'notes', cleanId), {
      flashcardCount: Math.max(0, Math.min(500, Math.round(flashcardCount))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveSummaryVersionInFirestore(
  uid: string,
  noteId: string,
  version: SummaryVersion
): Promise<void> {
  const cleanNoteId = sanitizeId(noteId, noteId);
  let cleanVersionId = sanitizeId(version.version, 'v1');
  let path = `users/${uid}/notes/${cleanNoteId}/summaries/${cleanVersionId}`;
  try {
    const existingSnap = await getDoc(
      doc(db, 'users', uid, 'notes', cleanNoteId, 'summaries', cleanVersionId)
    );
    if (existingSnap.exists()) {
      cleanVersionId = sanitizeId(`${cleanVersionId}-${Date.now()}`, cleanVersionId);
      path = `users/${uid}/notes/${cleanNoteId}/summaries/${cleanVersionId}`;
    }
    await setDoc(doc(db, 'users', uid, 'notes', cleanNoteId, 'summaries', cleanVersionId), {
      ...buildSummaryPayload(uid, cleanNoteId, { ...version, version: cleanVersionId }),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createFlashcardsInFirestore(uid: string, cards: Flashcard[]): Promise<void> {
  const path = `users/${uid}/flashcards`;
  try {
    const batch = writeBatch(db);
    for (const card of cards.slice(0, 30)) {
      const cardId = sanitizeId(card.id, `fc-${Date.now()}`);
      batch.set(doc(db, 'users', uid, 'flashcards', cardId), {
        ...buildFlashcardPayload(uid, card),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateFlashcardSm2InFirestore(uid: string, card: Flashcard): Promise<void> {
  const cardId = sanitizeId(card.id, card.id);
  const path = `users/${uid}/flashcards/${cardId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'flashcards', cardId), {
      repetitions: Math.max(0, Math.min(1000, Math.round(card.repetitions))),
      intervalDays: Math.max(0, Number(card.intervalDays)),
      easeFactor: Math.max(1.3, Math.min(5.0, Number(card.easeFactor))),
      dueAt: Math.round(card.dueAt),
      lastReviewedAt: Math.round(card.lastReviewedAt ?? Date.now()),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordQuizAttemptInFirestore(
  uid: string,
  attempt: QuizAttempt
): Promise<void> {
  const attemptId = sanitizeId(attempt.id, `attempt-${Date.now()}`);
  const path = `users/${uid}/quizAttempts/${attemptId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'quizAttempts', attemptId), {
      ownerId: uid,
      quizId: nonEmpty(attempt.quizId, 'quiz', 128),
      courseCode: sanitizeCourseCode(attempt.courseCode),
      courseName: nonEmpty(attempt.courseName, 'Course', 200),
      quizTitle: nonEmpty(attempt.quizTitle, 'Practice Quiz', 200),
      completedOn: bounded(attempt.completedOn, 32),
      timeTakenSeconds: Math.max(0, Math.min(86400, Math.round(attempt.timeTakenSeconds || 0))),
      scoreEarned: Math.max(0, Math.min(200, Math.round(attempt.scoreEarned || 0))),
      scoreTotal: Math.max(1, Math.min(200, Math.round(attempt.scoreTotal || 1))),
      percentage: Math.max(0, Math.min(100, Math.round(attempt.percentage || 0))),
      weakTopics: (attempt.weakTopics || []).filter(Boolean).slice(0, 10),
      structuredAnswer: bounded(attempt.structuredAnswer, 10000),
      objectiveAnswers: attempt.objectiveAnswers || {},
      rubricResults: (attempt.rubricResults || []).slice(0, 20),
      partA: (attempt.partA || []).slice(0, 30),
      partB: attempt.partB,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createTutorMessageInFirestore(
  uid: string,
  noteId: string,
  msg: TutorMessage
): Promise<void> {
  const msgId = sanitizeId(msg.id, `msg-${Date.now()}`);
  const path = `users/${uid}/tutorMessages/${msgId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'tutorMessages', msgId), {
      ...buildTutorMessagePayload(uid, noteId, msg),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTutorMessageInFirestore(
  uid: string,
  msg: TutorMessage
): Promise<void> {
  const msgId = sanitizeId(msg.id, msg.id);
  const path = `users/${uid}/tutorMessages/${msgId}`;
  try {
    const clean: Record<string, unknown> = {
      text: nonEmpty(msg.text, '...', 12000),
      updatedAt: serverTimestamp(),
    };
    if (msg.activeStyle && ['standard', 'eli5', 'example', 'exam_tip'].includes(msg.activeStyle)) {
      clean.activeStyle = msg.activeStyle;
    }
    if (typeof msg.showGeneralAnswer === 'boolean') {
      clean.showGeneralAnswer = msg.showGeneralAnswer;
    }
    await updateDoc(doc(db, 'users', uid, 'tutorMessages', msgId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function restoreFullSampleDataInFirestore(firebaseUser: User): Promise<void> {
  const uid = firebaseUser.uid;
  const path = `users/${uid}`;
  try {
    const [coursesSnap, notesSnap, flashcardsSnap, attemptsSnap, tutorSnap] = await Promise.all([
      getDocs(query(collection(db, `users/${uid}/courses`), where('ownerId', '==', uid), limit(50))),
      getDocs(query(collection(db, `users/${uid}/notes`), where('ownerId', '==', uid), limit(50))),
      getDocs(
        query(collection(db, `users/${uid}/flashcards`), where('ownerId', '==', uid), limit(100))
      ),
      getDocs(
        query(collection(db, `users/${uid}/quizAttempts`), where('ownerId', '==', uid), limit(30))
      ),
      getDocs(
        query(collection(db, `users/${uid}/tutorMessages`), where('ownerId', '==', uid), limit(60))
      ),
    ]);

    const existingCourses = new Set(coursesSnap.docs.map((d) => d.id));
    const existingNotes = new Set(notesSnap.docs.map((d) => d.id));
    const existingCards = new Set(flashcardsSnap.docs.map((d) => d.id));
    const existingAttempts = new Set(attemptsSnap.docs.map((d) => d.id));
    const existingTutor = new Set(tutorSnap.docs.map((d) => d.id));

    const batch = writeBatch(db);
    let hasBatchOps = false;

    for (const course of SEED_COURSES) {
      const courseId = sanitizeCourseCode(course.code);
      if (!existingCourses.has(courseId)) {
        hasBatchOps = true;
        batch.set(doc(db, 'users', uid, 'courses', courseId), {
          ownerId: uid,
          code: courseId,
          name: nonEmpty(course.name, 'Course', 160),
          lecturer: nonEmpty(course.lecturer, 'Lecturer', 120),
          color: course.color,
          mastery: course.mastery,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    for (const note of SEED_NOTES) {
      const noteId = sanitizeId(note.id, 'note');
      if (!existingNotes.has(noteId)) {
        hasBatchOps = true;
        batch.set(doc(db, 'users', uid, 'notes', noteId), {
          ...buildNotePayload(uid, note),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    for (const card of SEED_FLASHCARDS) {
      const cardId = sanitizeId(card.id, 'card');
      if (!existingCards.has(cardId)) {
        hasBatchOps = true;
        batch.set(doc(db, 'users', uid, 'flashcards', cardId), {
          ...buildFlashcardPayload(uid, card),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    if (hasBatchOps) {
      await batch.commit();
    }

    const sumSnap = await getDocs(
      query(
        collection(db, `users/${uid}/notes/${SEED_NOTES[0].id}/summaries`),
        where('ownerId', '==', uid),
        limit(10)
      )
    );
    const existingSummaries = new Set(sumSnap.docs.map((d) => d.id));
    for (const version of SEED_NOTES[0].summaryVersions ?? []) {
      const vid = sanitizeId(version.version, 'v1');
      if (!existingSummaries.has(vid)) {
        await setDoc(doc(db, 'users', uid, 'notes', SEED_NOTES[0].id, 'summaries', vid), {
          ...buildSummaryPayload(uid, SEED_NOTES[0].id, version),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    for (const attempt of SEED_QUIZ_ATTEMPTS) {
      if (!existingAttempts.has(attempt.id)) {
        await recordQuizAttemptInFirestore(uid, attempt);
      }
    }
    for (const msg of SEED_TUTOR_MESSAGES) {
      if (!existingTutor.has(msg.id)) {
        await createTutorMessageInFirestore(uid, SEED_NOTES[0].id, msg);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
