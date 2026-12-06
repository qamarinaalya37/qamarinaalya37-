import { Language } from '../types';

export const UI_COPY: Record<Language, Record<string, string>> = {
  EN: {
    // Landing
    tagline: 'MY University AI Companion',
    heroBadge: 'Built for Malaysian University Students',
    heroTitle: 'Master Your Lecture Notes in English & Bahasa Malaysia.',
    heroSubtitle:
      'Turn dense PDFs, slides, and past-year papers into bilingual summaries, SM-2 spaced repetition flashcards, and exam-pattern quizzes—grounded strictly in your course materials.',
    feat1Title: 'Bilingual EN/BM Summaries',
    feat1Desc:
      'Instant side-by-side English and Bahasa Malaysia breakdowns of complex lecture slides and research papers.',
    feat2Title: 'SM-2 Flashcards',
    feat2Desc:
      'Scientifically timed spaced repetition decks that adapt to your memory curve before finals week.',
    feat3Title: 'Exam-Pattern Quizzes',
    feat3Desc:
      'Practice with structured MCQs and short-answer questions modeled after Malaysian university exam formats.',
    feat4Title: 'Grounded AI Tutor',
    feat4Desc:
      'Ask questions and get cited answers directly from your uploaded notes—never hallucinated web trivia.',
    loginTab: 'Log In',
    signupTab: 'Sign Up',
    loginHeading: 'Welcome back',
    loginSubheading: 'Sign in to continue your study streak.',
    signupHeading: 'Create your account',
    signupSubheading: 'Start studying smarter with StudyBuddy MY.',
    fullNameLabel: 'Full Name',
    emailLabel: 'University Email',
    passwordLabel: 'Password',
    forgotPassword: 'Forgot password?',
    loginButton: 'Log In',
    signupButton: 'Create Account',
    orDivider: 'OR',
    googleButton: 'Continue with Google',
    demoTitle: 'Demo Accounts (Dev Mode)',
    aiDisclaimer: 'AI-generated, verify with your lecturer',

    // Nav & Shell
    navDashboard: 'Dashboard',
    navNotes: 'Notes Library',
    navFlashcards: 'Flashcards',
    navQuizzes: 'Quizzes',
    navAsk: 'Ask My Notes',
    navCourses: 'My Courses',
    navSettings: 'Settings',
    searchPlaceholder: 'Search notes, CSC248, ICT200...',

    // Dashboard
    welcomeTitle: 'Welcome back',
    welcomeSub: 'Ready to review your lecture notes? Keep your semester momentum strong.',
    streakSub: 'Keep it going!',
    statCourses: 'Active Courses',
    statNotes: 'Notes Summarised',
    statUpdated: 'Last Synced',
    flashcardsTag: 'Spaced Repetition',
    flashcardsTitle: 'Due Flashcards Today',
    flashcardsCta: 'Start Review Session',
    quickActions: 'Quick Actions',
    qaUpload: 'Upload PDF/Image',
    qaUploadSub: 'Lecture slides & scans',
    qaPaste: 'Paste Note',
    qaPasteSub: 'Quick text import',
    qaSummarise: 'Summarise',
    qaSummariseSub: 'AI key takeaways',
    qaQuiz: 'Take Quiz',
    qaQuizSub: 'Test your mastery',
    recentNotes: 'Recent Notes',
    viewAll: 'View all',
    masteryTitle: 'Quiz Score & Mastery',

    // Notes Library
    libraryTitle: 'Notes Library',
    librarySub:
      'Organise lecture notes, extract handwritten slides with OCR, and generate study aids in one tap.',
    uploadTitle: 'Upload & Create Note',
    uploadSub: 'Extract text from PDFs & handwritten photos (OCR) or paste lecture notes directly.',
    tabUpload: 'PDF / Image OCR',
    tabPaste: 'Paste Lecture Text',
    summariseBtn: 'Summarise',
    flashcardsBtn: 'Flashcards',
    quizBtn: 'Quiz',

    // Summary
    summaryExportMd: 'Export Markdown',
    summaryExportPdf: 'Export PDF',
    summaryOutputLang: 'Output Language:',
    keyTermsTitle: 'Key Terms & Definitions',

    // Flashcards
    fcPromptHint: 'Click card or press Space to flip',
    fcShowAnswer: 'Show Answer',
    fcFlipQuestion: 'Flip to Question',
    fcRatePrompt: 'How well did you recall this?',
    fcAgain: 'Again',
    fcHard: 'Hard',
    fcGood: 'Good',
    fcEasy: 'Easy',

    // Quizzes
    retakeQuiz: 'Retake Quiz',
    newAiQuiz: 'Generate AI Quiz',
    askNotesBtn: 'Ask My Notes',
    finalScore: 'Final Score',
    timeTaken: 'Time Taken',
    completedOn: 'Completed On',
    weakTopics: 'Weak Topics to Review',
    partAHeading: 'Objective: MCQ & True/False',
    partBHeading: 'Structured [5 marks]',
    markingScheme: 'Marking Scheme Checklist',

    // Ask My Notes
    activeScope: 'Active Grounding Scope',
    selectedNote: 'Selected Note',
    switchContext: 'Switch Context',
    strictGrounding: 'Strict Note Grounding',
    askPlaceholder: 'Ask a question grounded in your selected note...',
    askBtn: 'Ask',
  },
  BM: {
    // Landing
    tagline: 'Rakan Belajar AI Universiti MY',
    heroBadge: 'Dibina untuk Pelajar Universiti Malaysia',
    heroTitle: 'Kuasai Nota Kuliah Anda dalam Bahasa Inggeris & Bahasa Malaysia.',
    heroSubtitle:
      'Tukar PDF padat, slaid, dan kertas soalan tahun lepas kepada ringkasan dwibahasa, kad imbas ulangan berjarak SM-2, dan kuiz berpola peperiksaan—berdasarkan bahan kursus anda.',
    feat1Title: 'Ringkasan Dwibahasa EN/BM',
    feat1Desc:
      'Pecahan segera Bahasa Inggeris dan Bahasa Malaysia secara bersebelahan untuk slaid kuliah dan kertas penyelidikan.',
    feat2Title: 'Kad Imbas SM-2',
    feat2Desc:
      'Dek ulangan berjarak saintifik yang menyesuaikan diri dengan lengkung ingatan anda sebelum minggu peperiksaan.',
    feat3Title: 'Kuiz Pola Peperiksaan',
    feat3Desc:
      'Berlatih dengan soalan aneka pilihan dan jawapan pendek mengikut format peperiksaan universiti Malaysia.',
    feat4Title: 'Tutor AI Berasaskan Nota',
    feat4Desc:
      'Tanya soalan dan dapatkan jawapan bersumberkan nota yang dimuat naik—tiada maklumat rekaan.',
    loginTab: 'Log Masuk',
    signupTab: 'Daftar',
    loginHeading: 'Selamat kembali',
    loginSubheading: 'Log masuk untuk meneruskan sesi belajar anda.',
    signupHeading: 'Cipta akaun anda',
    signupSubheading: 'Mula belajar dengan lebih bijak bersama StudyBuddy MY.',
    fullNameLabel: 'Nama Penuh',
    emailLabel: 'E-mel Universiti',
    passwordLabel: 'Kata Laluan',
    forgotPassword: 'Lupa kata laluan?',
    loginButton: 'Log Masuk',
    signupButton: 'Cipta Akaun',
    orDivider: 'ATAU',
    googleButton: 'Teruskan dengan Google',
    demoTitle: 'Akaun Demo (Mod Pembangun)',
    aiDisclaimer: 'Dijana oleh AI, sahkan dengan pensyarah anda',

    // Nav & Shell
    navDashboard: 'Papan Pemuka',
    navNotes: 'Perpustakaan Nota',
    navFlashcards: 'Kad Imbas',
    navQuizzes: 'Kuiz',
    navAsk: 'Tanya Nota Saya',
    navCourses: 'Kursus Saya',
    navSettings: 'Tetapan',
    searchPlaceholder: 'Cari nota, CSC248, ICT200...',

    // Dashboard
    welcomeTitle: 'Selamat kembali',
    welcomeSub: 'Bersedia untuk mengulang kaji nota kuliah anda? Teruskan momentum semester ini.',
    streakSub: 'Teruskan usaha!',
    statCourses: 'Kursus Aktif',
    statNotes: 'Nota Diringkaskan',
    statUpdated: 'Segerak Terakhir',
    flashcardsTag: 'Ulangan Berjarak',
    flashcardsTitle: 'Kad Imbasan Hari Ini',
    flashcardsCta: 'Mula Sesi Ulang Kaji',
    quickActions: 'Tindakan Pantas',
    qaUpload: 'Muat Naik PDF/Imej',
    qaUploadSub: 'Slaid kuliah & imbasan',
    qaPaste: 'Tampal Nota',
    qaPasteSub: 'Import teks pantas',
    qaSummarise: 'Ringkaskan',
    qaSummariseSub: 'Isi penting AI',
    qaQuiz: 'Jawab Kuiz',
    qaQuizSub: 'Uji penguasaan anda',
    recentNotes: 'Nota Terkini',
    viewAll: 'Lihat semua',
    masteryTitle: 'Skor Kuiz & Penguasaan',

    // Notes Library
    libraryTitle: 'Perpustakaan Nota',
    librarySub:
      'Susun nota kuliah, ekstrak teks slaid tulisan tangan dengan OCR, dan jana bahan belajar serta-merta.',
    uploadTitle: 'Muat Naik & Cipta Nota',
    uploadSub: 'Ekstrak teks daripada PDF & foto tulisan tangan (OCR) atau tampal nota kuliah terus.',
    tabUpload: 'OCR PDF / Imej',
    tabPaste: 'Tampal Teks Kuliah',
    summariseBtn: 'Ringkas',
    flashcardsBtn: 'Kad Imbas',
    quizBtn: 'Kuiz',

    // Summary
    summaryExportMd: 'Eksport Markdown',
    summaryExportPdf: 'Eksport PDF',
    summaryOutputLang: 'Bahasa Output:',
    keyTermsTitle: 'Istilah & Definisi Utama',

    // Flashcards
    fcPromptHint: 'Klik kad atau tekan Space untuk pusing',
    fcShowAnswer: 'Tunjuk Jawapan',
    fcFlipQuestion: 'Kembali ke Soalan',
    fcRatePrompt: 'Sejauh mana anda mengingati ini?',
    fcAgain: 'Ulang',
    fcHard: 'Sukar',
    fcGood: 'Baik',
    fcEasy: 'Mudah',

    // Quizzes
    retakeQuiz: 'Ulang Kuiz',
    newAiQuiz: 'Jana Kuiz AI',
    askNotesBtn: 'Tanya Nota Saya',
    finalScore: 'Skor Akhir',
    timeTaken: 'Masa Diambil',
    completedOn: 'Disiapkan Pada',
    weakTopics: 'Topik Lemah untuk Ulang Kaji',
    partAHeading: 'Objektif: Aneka Pilihan & Betul/Salah',
    partBHeading: 'Berstruktur [5 markah]',
    markingScheme: 'Senarai Semak Skema Pemarkahan',

    // Ask My Notes
    activeScope: 'Skop Rujukan Aktif',
    selectedNote: 'Nota Dipilih',
    switchContext: 'Tukar Konteks',
    strictGrounding: 'Rujukan Nota Ketat',
    askPlaceholder: 'Tanya soalan berdasarkan nota yang dipilih...',
    askBtn: 'Tanya',
  },
};
