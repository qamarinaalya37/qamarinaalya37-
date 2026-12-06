export type Language = 'EN' | 'BM';

export type AppView =
  | 'landing'
  | 'dashboard'
  | 'library'
  | 'summary'
  | 'flashcards'
  | 'quizzes'
  | 'ask'
  | 'courses'
  | 'settings';

export type UserRole = 'Student' | 'Lecturer' | 'Admin';

export interface UserProfile {
  name: string;
  email: string;
  role: UserRole;
  program: string;
  university: string;
  semester: string;
  avatar: string;
  streakDays: number;
}

export interface Course {
  code: string;
  name: string;
  lecturer: string;
  color: 'primary' | 'secondary' | 'tertiary' | 'amber';
  mastery: number;
}

export interface NoteChunk {
  id: string;
  label: string;
  text: string;
}

export type SummaryMode = 'tldr' | 'detailed' | 'bullets' | 'exam';

export interface SummaryFormulaMetric {
  label: string;
  value: string;
  tone: 'tertiary' | 'amber' | 'rose' | 'neutral';
}

export interface SummaryFormulaCard {
  title: string;
  metrics: SummaryFormulaMetric[];
}

export interface SummarySection {
  heading: string;
  paragraph: string;
  bullets: string[];
}

export interface KeyTerm {
  term: string;
  badge: string;
  definition: string;
}

export interface SummaryContent {
  summaryHeading: string;
  sections: SummarySection[];
  formulasTitle: string;
  formulasSubtitle: string;
  formulaCards: SummaryFormulaCard[];
  keyTerms: KeyTerm[];
}

export interface SummaryVersion {
  version: string;
  date: string;
  mode: SummaryMode;
  en: SummaryContent;
  bm: SummaryContent;
}

export interface StudyNote {
  id: string;
  courseCode: string;
  language: 'EN' | 'BM' | 'Mixed';
  title: string;
  snippet: string;
  content: string;
  sourceFile: string;
  wordCount: number;
  updatedAt: string;
  tags: string[];
  flashcardCount: number;
  chunks: NoteChunk[];
  summaryVersions?: SummaryVersion[];
}

export type Sm2Rating = 'again' | 'hard' | 'good' | 'easy';

export interface Flashcard {
  id: string;
  noteId: string;
  courseCode: string;
  deckTitle: string;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  questionEn: string;
  questionBm: string;
  answerEn: string;
  answerBm: string;
  explanationEn: string;
  explanationBm: string;
  // SM-2 state
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  dueAt: number; // epoch ms
  lastReviewedAt?: number;
}

export interface ObjectiveQuestion {
  id: string;
  type: 'MCQ' | 'True / False';
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface StructuredQuestion {
  question: string;
  totalMarks: number;
  rubricItems: string[];
  sampleAnswer: string;
}

export interface QuizDefinition {
  id: string;
  noteId: string;
  courseCode: string;
  courseName: string;
  title: string;
  partA: ObjectiveQuestion[];
  partB: StructuredQuestion;
}

export interface RubricResultItem {
  criterion: string;
  awarded: boolean;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  courseCode: string;
  courseName: string;
  quizTitle: string;
  completedOn: string;
  timeTakenSeconds: number;
  objectiveAnswers: Record<string, number>;
  structuredAnswer: string;
  rubricResults: RubricResultItem[];
  scoreEarned: number;
  scoreTotal: number;
  percentage: number;
  weakTopics: string[];
  partA: ObjectiveQuestion[];
  partB: StructuredQuestion;
}

export interface CitationRef {
  label: string;
  excerpt: string;
}

export interface TutorMessage {
  id: string;
  role: 'student' | 'tutor';
  timestamp: string;
  text: string;
  foundInNotes?: boolean;
  missingConcept?: string;
  citations?: CitationRef[];
  generalAnswer?: string;
  showGeneralAnswer?: boolean;
  activeStyle?: 'standard' | 'eli5' | 'example' | 'exam_tip';
  sourceQuestion?: string;
}
