import {
  Course,
  Flashcard,
  QuizAttempt,
  QuizDefinition,
  StudyNote,
  SummaryVersion,
  TutorMessage,
  UserProfile,
} from '../types';
import { chunkNoteText } from '../utils/sm2';

export const STUDENT_AVATAR_PATH = '/src/assets/images/aina_sofea_avatar_1796524994158.jpg';

export const DEFAULT_USER: UserProfile = {
  name: 'Aina Sofea',
  email: 'aina.student@example.com',
  role: 'Student',
  program: 'Diploma in IT',
  university: 'Universiti Contoh Malaysia',
  semester: 'Semester 2 (2025/2026)',
  avatar: STUDENT_AVATAR_PATH,
  streakDays: 5,
};

export const DEMO_USERS: Record<string, UserProfile> = {
  'aina.student@example.com': DEFAULT_USER,
  'faizal.lecturer@example.com': {
    name: 'Dr. Faizal Hakim',
    email: 'faizal.lecturer@example.com',
    role: 'Lecturer',
    program: 'Faculty of Computing & Informatics',
    university: 'Universiti Contoh Malaysia',
    semester: 'Semester 2 (2025/2026)',
    avatar: STUDENT_AVATAR_PATH,
    streakDays: 14,
  },
  'admin@example.com': {
    name: 'Nurul Izzati (Admin)',
    email: 'admin@example.com',
    role: 'Admin',
    program: 'Academic Systems Operations',
    university: 'Universiti Contoh Malaysia',
    semester: 'Semester 2 (2025/2026)',
    avatar: STUDENT_AVATAR_PATH,
    streakDays: 9,
  },
};

export const SEED_COURSES: Course[] = [
  {
    code: 'CSC248',
    name: 'Data Structures',
    lecturer: 'Dr. Faizal Hakim',
    color: 'primary',
    mastery: 88,
  },
  {
    code: 'ICT200',
    name: 'Database Design',
    lecturer: 'Puan Siti Hajar',
    color: 'secondary',
    mastery: 82,
  },
  {
    code: 'LCC113',
    name: 'Academic Writing',
    lecturer: 'Madam Claire Lim',
    color: 'tertiary',
    mastery: 79,
  },
  {
    code: 'CSC207',
    name: 'Object-Oriented Programming',
    lecturer: 'Encik Hafizuddin',
    color: 'amber',
    mastery: 85,
  },
];

const csc248SummaryV3: SummaryVersion = {
  version: 'v3',
  date: '14/05/2026',
  mode: 'detailed',
  en: {
    summaryHeading: 'Detailed Architectural & Complexity Summary',
    sections: [
      {
        heading: '1. Core Memory Architecture',
        paragraph:
          'Both ArrayList and LinkedList implement the java.util.List interface, but their underlying data structures dictate vastly different performance profiles. ArrayList uses a contiguous dynamic array that resizes by 50% when capacity is exceeded, whereas LinkedList uses a doubly-linked node chain where each node stores data plus prev and next object references.',
        bullets: [],
      },
      {
        heading: '2. When to Choose Which in CSC248',
        paragraph: '',
        bullets: [
          'Use ArrayList when your application performs frequent index-based lookups (get(i)) and iterates sequentially with minimal mid-list insertions.',
          'Use LinkedList when implementing a FIFO Queue (offer() / poll()) or LIFO Stack (push() / pop()) with frequent head/tail mutations.',
        ],
      },
    ],
    formulasTitle: 'Time & Space Complexity Formulas',
    formulasSubtitle: 'Big-O Notation',
    formulaCards: [
      {
        title: 'ArrayList',
        metrics: [
          { label: 'Random Access', value: 'T(n) = O(1)', tone: 'tertiary' },
          { label: 'Insert / Delete (Middle)', value: 'T(n) = O(n)', tone: 'amber' },
          { label: 'Memory', value: 'S(n) = n × ref_size', tone: 'neutral' },
        ],
      },
      {
        title: 'LinkedList',
        metrics: [
          { label: 'Random Access', value: 'T(n) = O(n)', tone: 'rose' },
          { label: 'Insert / Delete (Ends)', value: 'T(n) = O(1)', tone: 'tertiary' },
          { label: 'Memory', value: 'S(n) = n × (data + 2×ptr)', tone: 'neutral' },
        ],
      },
    ],
    keyTerms: [
      {
        term: 'ArrayList',
        badge: 'Dynamic Array',
        definition:
          'Resizable array implementation of the List interface offering fast random access and cache-friendly contiguous memory.',
      },
      {
        term: 'LinkedList',
        badge: 'Doubly-Linked',
        definition:
          'Node-based linear structure implementing List and Deque, enabling O(1) insertions and deletions at both ends.',
      },
      {
        term: 'O(1) Access',
        badge: 'Constant Time',
        definition:
          'Direct memory offset calculation (base + i × size) allowing ArrayList to retrieve any index in constant time.',
      },
      {
        term: 'FIFO Queue',
        badge: 'First-In First-Out',
        definition:
          'Queue discipline where elements are enqueued at the tail and dequeued from the head, ideal for LinkedList.',
      },
      {
        term: 'LIFO Stack',
        badge: 'Last-In First-Out',
        definition:
          "Stack discipline where the most recently pushed element is popped first; supported via LinkedList's Deque methods.",
      },
    ],
  },
  bm: {
    summaryHeading: 'Ringkasan Terperinci Seni Bina & Kerumitan',
    sections: [
      {
        heading: '1. Seni Bina Memori Teras',
        paragraph:
          'Kedua-dua ArrayList dan LinkedList melaksanakan antara muka java.util.List, tetapi struktur data asasnya menghasilkan profil prestasi yang berbeza. ArrayList menggunakan tatasusunan dinamik bersebelahan yang mengubah saiz sebanyak 50% apabila kapasiti penuh, manakala LinkedList menggunakan rantaian nod berpaut dua di mana setiap nod menyimpan data serta rujukan objek prev dan next.',
        bullets: [],
      },
      {
        heading: '2. Bila Perlu Memilih Setiap Satu dalam CSC248',
        paragraph: '',
        bullets: [
          'Gunakan ArrayList apabila aplikasi anda kerap melakukan carian berasaskan indeks (get(i)) dan melangkah secara berurutan dengan sisipan pertengahan yang minimum.',
          'Gunakan LinkedList apabila melaksanakan Baris Gilir FIFO (offer() / poll()) atau Tindanan LIFO (push() / pop()) dengan mutasi kepala/ekor yang kerap.',
        ],
      },
    ],
    formulasTitle: 'Formula Kerumitan Masa & Ruang',
    formulasSubtitle: 'Notasi Big-O',
    formulaCards: [
      {
        title: 'ArrayList',
        metrics: [
          { label: 'Capaian Rawak', value: 'T(n) = O(1)', tone: 'tertiary' },
          { label: 'Sisip / Padam (Tengah)', value: 'T(n) = O(n)', tone: 'amber' },
          { label: 'Memori', value: 'S(n) = n × saiz_rujukan', tone: 'neutral' },
        ],
      },
      {
        title: 'LinkedList',
        metrics: [
          { label: 'Capaian Rawak', value: 'T(n) = O(n)', tone: 'rose' },
          { label: 'Sisip / Padam (Hujung)', value: 'T(n) = O(1)', tone: 'tertiary' },
          { label: 'Memori', value: 'S(n) = n × (data + 2×ptr)', tone: 'neutral' },
        ],
      },
    ],
    keyTerms: [
      {
        term: 'ArrayList',
        badge: 'Tatasusunan Dinamik',
        definition:
          'Pelaksanaan tatasusunan boleh ubah saiz bagi antara muka List yang menawarkan capaian rawak pantas dalam memori bersebelahan.',
      },
      {
        term: 'LinkedList',
        badge: 'Berpaut Dua',
        definition:
          'Struktur linear berasaskan nod yang melaksanakan List dan Deque, membolehkan sisipan dan pemadaman O(1) di kedua-dua hujung.',
      },
      {
        term: 'Capaian O(1)',
        badge: 'Masa Malar',
        definition:
          'Pengiraan ofset memori langsung (asas + i × saiz) yang membolehkan ArrayList mendapatkan mana-mana indeks dalam masa malar.',
      },
      {
        term: 'Baris Gilir FIFO',
        badge: 'Masuk Dahulu Keluar Dahulu',
        definition:
          'Disiplin baris gilir di mana elemen dimasukkan di ekor dan dikeluarkan dari kepala, sesuai untuk LinkedList.',
      },
      {
        term: 'Tindanan LIFO',
        badge: 'Masuk Akhir Keluar Dahulu',
        definition:
          'Disiplin tindanan di mana elemen yang terakhir dimasukkan dikeluarkan dahulu melalui kaedah Deque LinkedList.',
      },
    ],
  },
};

const note1Content = `CSC248 Chapter 5: Linear Data Structures — Java Collections (LinkedList vs ArrayList)

Both ArrayList and LinkedList implement the java.util.List interface, but their underlying memory structures produce very different Big-O time and space trade-offs.

ArrayList Architecture & Random Access:
ArrayList stores elements in a contiguous dynamic array in heap memory. When the internal array reaches full capacity, Java allocates a new array roughly 50% larger and copies existing references. Because elements reside in contiguous memory, ArrayList implements RandomAccess; calling get(index) computes the exact memory offset (base + i * reference_size) in constant O(1) time. However, inserting or deleting in the middle requires shifting all (n - i) subsequent elements one position left or right, costing O(n) linear time.

LinkedList Architecture & Pointer Manipulation:
LinkedList uses doubly-linked nodes where each Node object stores three fields: item (data), prev reference, and next reference. Inserting or removing at the head or tail—or at an already-located ListIterator node—takes O(1) time because it only updates prev and next pointers with zero memory shifting. However, locating an arbitrary index get(i) requires traversing sequentially from the head or tail, resulting in O(n) access time. Furthermore, LinkedList incurs higher memory overhead: S(n) = n * (data + 2 * pointer_size).

Choosing in Practice (FIFO Queue & LIFO Stack):
Use ArrayList for read-heavy lists with frequent get(i) lookups and sequential iteration. Use LinkedList when implementing a FIFO Queue (offer() / poll()) or LIFO Stack / Deque (push() / pop()) with frequent insertions and deletions at either end.`;

const note2Content = `ICT200 Database Systems — Entity Relationship Diagram (ERD) & 3NF Normalisation

An Entity Relationship Diagram models real-world entities, attributes, and cardinality ratios before creating relational SQL tables.

Cardinality Ratios:
- 1:1 (One-to-One): Each entity instance links to at most one instance of another entity (e.g., Student to StudentCard).
- 1:M (One-to-Many): One parent entity relates to many child entities (e.g., Faculty has many Students). Place the Primary Key of the "1" side as a Foreign Key in the "M" side.
- M:N (Many-to-Many): Resolved in relational design using an associative (bridge/junction) entity containing composite foreign keys from both tables (e.g., Student_Enrollment linking Student and Course).

Weak Entities & Keys:
A weak entity depends on an identifying strong owner entity for existence and uses a partial key combined with the owner's primary key.

Normalisation up to 3NF:
- 1NF: Eliminate repeating groups; ensure every column holds atomic values and a primary key exists.
- 2NF: Must be in 1NF and have no partial dependencies (every non-key attribute depends on the entire composite primary key).
- 3NF: Must be in 2NF and have no transitive dependencies (non-key attributes must depend directly on the primary key, not on another non-key attribute).`;

const note3Content = `LCC113 Academic Writing — Thesis Statements, Paragraph Cohesion & APA 7th Citation

Strong academic essays begin with a focused, arguable thesis statement at the end of the introduction paragraph.

Deductive Paragraph Structure (PEEL):
1. Point (Topic Sentence): State the main claim of the paragraph clearly.
2. Evidence: Support the claim with peer-reviewed empirical studies or statistics.
3. Explanation: Analyse how the evidence validates your topic sentence using hedging language ("suggests", "indicates", "appears to").
4. Link: Connect the paragraph back to the overarching thesis.

APA 7th Edition In-Text Citations:
- Narrative citation: Ahmad (2024) demonstrated that spaced repetition improves retention.
- Parenthetical citation: Spaced repetition significantly improves recall (Ahmad & Lim, 2024, p. 112).
- Three or more authors: Use "et al." from the first citation onward (Tan et al., 2025).`;

const note4Content = `CSC207 Object-Oriented Programming — Polymorphism, Interfaces & Exception Handling

Polymorphism allows a single parent reference type to invoke overridden methods on concrete subclass objects at runtime (dynamic binding).

Abstract Classes vs Interfaces:
- Abstract classes can hold instance fields, constructors, and both concrete and abstract methods. A subclass uses extends (single inheritance).
- Interfaces define a behavioural contract (methods are abstract by default, plus default/static methods). A class uses implements and can implement multiple interfaces.

Exception Handling (try-catch-finally):
Checked exceptions (e.g., IOException) must be caught or declared with throws. Unchecked exceptions (RuntimeException subclasses like NullPointerException) occur at runtime. The finally block executes regardless of whether an exception was thrown, making it ideal for closing file or database resources.`;

const note5Content = `ICT200 Pangkalan Data — SQL JOIN, Subkuiri & Fungsi Agregat

Arahan SQL JOIN menggabungkan baris daripada dua atau lebih jadual berdasarkan lajur berkaitan (kunci primer dan kunci asing).

Jenis JOIN Utama:
- INNER JOIN: Mengembalikan baris yang mempunyai nilai sepadan dalam kedua-dua jadual sahaja.
- LEFT JOIN: Mengembalikan semua baris daripada jadual kiri dan baris sepadan daripada jadual kanan (NULL jika tiada padanan).

Fungsi Agregat & Pengumpulan:
Gunakan COUNT(), SUM(), AVG(), MAX(), dan MIN() bersama klausa GROUP BY untuk meringkaskan data mengikut kumpulan. Klausa HAVING menapis kumpulan selepas pengagregatan, manakala WHERE menapis baris individu sebelum pengagregatan.

Subkuiri Bersarang:
Subkuiri ialah penyataan SELECT di dalam klausa WHERE atau FROM bagi mengira syarat dinamik seperti mencari pelajar dengan markah melebihi purata kelas.`;

const note6Content = `CSC248 — Binary Search Trees (BST) & Tree Traversal

A Binary Search Tree is a hierarchical node-based structure where for every node N, all values in its left subtree are strictly less than N, and all values in its right subtree are greater than or equal to N.

Depth-First Traversals:
- Preorder (Root, Left, Right): Useful for cloning or prefix expression trees.
- Inorder (Left, Root, Right): Visits BST nodes in ascending sorted order!
- Postorder (Left, Right, Root): Useful for deleting trees safely or evaluating postfix expressions.

Deletion Cases (Pemadaman Nod dalam BST):
1. Leaf node (0 children): Remove node directly.
2. 1 child: Replace node with its single child.
3. 2 children: Replace node's value with its Inorder Successor (minimum in right subtree) or Inorder Predecessor, then delete that successor node.`;

export const SEED_NOTES: StudyNote[] = [
  {
    id: 'note-csc248-ll',
    courseCode: 'CSC248',
    language: 'EN',
    title: 'Java: Linked List vs ArrayList',
    snippet:
      'Singly vs doubly linked list node pointers, push/pop time complexity O(1), and random access trade-offs in Java Collections.',
    content: note1Content,
    sourceFile: 'Lecture_06_Linear_Structures.pdf',
    wordCount: 1420,
    updatedAt: '14/05/2026',
    tags: ['java'],
    flashcardCount: 8,
    chunks: chunkNoteText(note1Content),
    summaryVersions: [
      csc248SummaryV3,
      {
        ...csc248SummaryV3,
        version: 'v2',
        date: '12/05/2026',
        mode: 'exam',
      },
      {
        ...csc248SummaryV3,
        version: 'v1',
        date: '10/05/2026',
        mode: 'tldr',
      },
    ],
  },
  {
    id: 'note-ict200-erd',
    courseCode: 'ICT200',
    language: 'Mixed',
    title: 'ERD Cardinality & 3NF Normalisation',
    snippet:
      'Nota kuliah Entity Relationship Diagram: 1:M, M:N associative entities, primary/foreign keys, and removing transitive dependencies.',
    content: note2Content,
    sourceFile: 'Week_04_ERD_Normalisation.pdf',
    wordCount: 1890,
    updatedAt: '12/05/2026',
    tags: ['database', 'erd'],
    flashcardCount: 12,
    chunks: chunkNoteText(note2Content),
  },
  {
    id: 'note-lcc113-essay',
    courseCode: 'LCC113',
    language: 'EN',
    title: 'Academic Essay Thesis & APA 7th Citation',
    snippet:
      'Structuring argumentative topic sentences, hedging language, paraphrasing techniques, and in-text citation formatting.',
    content: note3Content,
    sourceFile: 'LCC113_APA7_Guide.pdf',
    wordCount: 960,
    updatedAt: '10/05/2026',
    tags: ['writing'],
    flashcardCount: 5,
    chunks: chunkNoteText(note3Content),
  },
  {
    id: 'note-csc207-oop',
    courseCode: 'CSC207',
    language: 'EN',
    title: 'Java Polymorphism, Interfaces & Exception Handling',
    snippet:
      'Abstract classes vs interfaces, method overriding, dynamic binding, and try-catch-finally custom exception blocks.',
    content: note4Content,
    sourceFile: 'CSC207_Polymorphism_Exceptions.pdf',
    wordCount: 2150,
    updatedAt: '08/05/2026',
    tags: ['java'],
    flashcardCount: 6,
    chunks: chunkNoteText(note4Content),
  },
  {
    id: 'note-ict200-sql',
    courseCode: 'ICT200',
    language: 'BM',
    title: 'SQL Joins, Subqueries & Aggregate Functions',
    snippet:
      'Panduan lengkap INNER JOIN, LEFT JOIN, GROUP BY, HAVING, dan subkuiri bersarang untuk ujian amali pangkalan data.',
    content: note5Content,
    sourceFile: 'ICT200_SQL_Amali_BM.pdf',
    wordCount: 1310,
    updatedAt: '05/05/2026',
    tags: ['database'],
    flashcardCount: 6,
    chunks: chunkNoteText(note5Content),
  },
  {
    id: 'note-csc248-bst',
    courseCode: 'CSC248',
    language: 'Mixed',
    title: 'Binary Search Trees & Inorder Traversal',
    snippet:
      'Recursive insertion, deletion cases (0, 1, 2 children), dan perbezaan Preorder, Inorder, Postorder traversal.',
    content: note6Content,
    sourceFile: 'CSC248_Topic7_BST.pdf',
    wordCount: 1640,
    updatedAt: '02/05/2026',
    tags: ['java'],
    flashcardCount: 6,
    chunks: chunkNoteText(note6Content),
  },
];

const now = Date.now();

export const SEED_FLASHCARDS: Flashcard[] = [
  {
    id: 'fc-1',
    noteId: 'note-csc248-ll',
    courseCode: 'CSC248',
    deckTitle: 'CSC248 Chapter 5: Data Structures',
    topic: 'ArrayList',
    difficulty: 'Easy',
    questionEn: 'What is the time complexity of get(index) in a Java ArrayList, and why?',
    questionBm: 'Apakah kerumitan masa bagi get(index) dalam Java ArrayList, dan mengapa?',
    answerEn: 'O(1) constant time via direct memory offset calculation.',
    answerBm: 'Masa malar O(1) melalui pengiraan ofset memori langsung.',
    explanationEn:
      'ArrayList is backed by a contiguous array implementing RandomAccess, so base + (index * ref_size) resolves any element immediately.',
    explanationBm:
      'ArrayList menggunakan tatasusunan bersebelahan yang melaksanakan RandomAccess, membolehkan pengiraan terus alamat memori.',
    repetitions: 1,
    intervalDays: 1,
    easeFactor: 2.5,
    dueAt: now - 3600000,
  },
  {
    id: 'fc-2',
    noteId: 'note-csc248-ll',
    courseCode: 'CSC248',
    deckTitle: 'CSC248 Chapter 5: Data Structures',
    topic: 'ArrayList',
    difficulty: 'Medium',
    questionEn: 'Why is inserting in the middle of an ArrayList O(n)?',
    questionBm: 'Mengapakah sisipan di bahagian tengah ArrayList mengambil masa O(n)?',
    answerEn: 'Elements after the insertion point must be shifted.',
    answerBm: 'Elemen selepas titik sisipan perlu dianjakkan.',
    explanationEn:
      'Because an ArrayList is backed by a contiguous array, inserting at index i requires shifting all n - i subsequent elements one position to the right.',
    explanationBm:
      'Oleh kerana ArrayList berasaskan tatasusunan bersebelahan, sisipan pada indeks i memerlukan anjakan semua elemen n - i ke kanan.',
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    dueAt: now - 1800000,
  },
  {
    id: 'fc-3',
    noteId: 'note-csc248-ll',
    courseCode: 'CSC248',
    deckTitle: 'CSC248 Chapter 5: Data Structures',
    topic: 'LinkedList',
    difficulty: 'Medium',
    questionEn: 'What three fields does each node in Java’s doubly-linked LinkedList store?',
    questionBm: 'Apakah tiga medan yang disimpan dalam setiap nod LinkedList berpaut dua Java?',
    answerEn: 'The data item, a prev pointer, and a next pointer.',
    answerBm: 'Item data, penunjuk prev, dan penunjuk next.',
    explanationEn:
      'Maintaining both prev and next references enables O(1) insertion and deletion at both head and tail ends, supporting Deque operations.',
    explanationBm:
      'Penunjuk prev dan next membolehkan sisipan dan pemadaman O(1) di kepala dan ekor senarai.',
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    dueAt: now - 900000,
  },
  {
    id: 'fc-4',
    noteId: 'note-csc248-ll',
    courseCode: 'CSC248',
    deckTitle: 'CSC248 Chapter 5: Data Structures',
    topic: 'Memory Overhead',
    difficulty: 'Hard',
    questionEn: 'How does ArrayList resize when full, and how does its memory compare to LinkedList?',
    questionBm: 'Bagaimanakah ArrayList mengubah saiz apabila penuh, dan bagaimana memorinya berbanding LinkedList?',
    answerEn: 'ArrayList grows by ~50% and uses less per-element memory than LinkedList.',
    answerBm: 'ArrayList membesar ~50% dan menggunakan memori per-elemen yang lebih rendah berbanding LinkedList.',
    explanationEn:
      'LinkedList stores two extra object pointers (prev and next) per node, making S(n) = n × (data + 2×ptr) significantly larger than ArrayList.',
    explanationBm:
      'LinkedList menyimpan dua penunjuk tambahan (prev dan next) bagi setiap nod, meningkatkan penggunaan memori.',
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    dueAt: now - 600000,
  },
  {
    id: 'fc-5',
    noteId: 'note-csc248-ll',
    courseCode: 'CSC248',
    deckTitle: 'CSC248 Chapter 5: Data Structures',
    topic: 'Queue & Stack',
    difficulty: 'Easy',
    questionEn: 'Which Java List implementation is preferred for a FIFO Queue with frequent poll() calls?',
    questionBm: 'Pelaksanaan List Java manakah lebih sesuai untuk Baris Gilir FIFO dengan panggilan poll() yang kerap?',
    answerEn: 'LinkedList (implements Queue and Deque with O(1) head removal).',
    answerBm: 'LinkedList (melaksanakan Queue dan Deque dengan penyingkiran kepala O(1)).',
    explanationEn:
      'Calling remove(0) on an ArrayList shifts every remaining element O(n), whereas LinkedList poll() simply updates the head reference in O(1).',
    explanationBm:
      'Memanggil remove(0) pada ArrayList menganjak semua elemen O(n), manakala poll() pada LinkedList hanya mengubah rujukan kepala O(1).',
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    dueAt: now - 300000,
  },
  {
    id: 'fc-6',
    noteId: 'note-ict200-erd',
    courseCode: 'ICT200',
    deckTitle: 'ICT200 Database Normalisation & ERD',
    topic: '3NF Normalisation',
    difficulty: 'Medium',
    questionEn: 'What dependency must be eliminated to convert a 2NF table into 3NF?',
    questionBm: 'Kebergantungan apakah yang mesti dihapuskan untuk menukar jadual 2NF kepada 3NF?',
    answerEn: 'Transitive dependencies between non-key attributes.',
    answerBm: 'Kebergantungan transitif antara atribut bukan kunci.',
    explanationEn:
      'In 3NF, every non-key attribute must depend solely on the primary key—not on another non-key attribute.',
    explanationBm:
      'Dalam 3NF, setiap atribut bukan kunci hanya boleh bergantung secara langsung kepada kunci primer.',
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    dueAt: now - 200000,
  },
  {
    id: 'fc-7',
    noteId: 'note-ict200-erd',
    courseCode: 'ICT200',
    deckTitle: 'ICT200 Database Normalisation & ERD',
    topic: 'M:N Relationship',
    difficulty: 'Easy',
    questionEn: 'How do you resolve a Many-to-Many (M:N) relationship in a relational schema?',
    questionBm: 'Bagaimanakah hubungan Banyak-ke-Banyak (M:N) diselesaikan dalam skema hubungan?',
    answerEn: 'Create an associative (junction) entity with foreign keys from both tables.',
    answerBm: 'Cipta entiti bersekutu (junction table) yang mengandungi kunci asing daripada kedua-dua jadual.',
    explanationEn:
      'For example, Student and Course link via Enrollment(student_id, course_code), forming two 1:M relationships.',
    explanationBm:
      'Contohnya, Student dan Course dihubungkan melalui jadual Enrollment yang menjadi dua hubungan 1:M.',
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    dueAt: now - 100000,
  },
];

export const SEED_QUIZ: QuizDefinition = {
  id: 'quiz-csc248-ch5',
  noteId: 'note-csc248-ll',
  courseCode: 'CSC248',
  courseName: 'CSC248 Data Structures',
  title: 'CSC248 Chapter 5 Practice Test',
  partA: [
    {
      id: 'q1',
      type: 'MCQ',
      topic: 'ArrayList Access Complexity',
      question:
        'Which of the following best describes the time complexity of accessing an element by index in an ArrayList?',
      options: ['O(n) — Linear time', 'O(1) — Constant time', 'O(log n) — Logarithmic time'],
      correctIndex: 1,
      explanation:
        'ArrayList is backed by a contiguous array in memory, allowing direct index calculation in constant O(1) time.',
    },
    {
      id: 'q2',
      type: 'True / False',
      topic: 'Singly LinkedList Node Removal',
      question:
        'Removing an element from the middle of a Singly LinkedList requires shifting all subsequent elements in memory.',
      options: ['True', 'False'],
      correctIndex: 1,
      explanation:
        "In a Singly LinkedList, nodes are linked via pointers. Removal only updates the previous node's next reference—no memory shifting occurs.",
    },
  ],
  partB: {
    question: 'Compare ArrayList and LinkedList in terms of access time and insertion time.',
    totalMarks: 5,
    rubricItems: [
      'ArrayList random access time is O(1) via contiguous indexing',
      'LinkedList sequential access time is O(n) due to traversal',
      'ArrayList insertion time is O(n) due to element shifting',
      'LinkedList insertion time is O(1) at a known node reference',
      'Mention O(n) traversal cost to locate insertion position in LinkedList',
    ],
    sampleAnswer:
      'ArrayList has faster access time of O(1) because elements are stored in contiguous memory and can be accessed directly by index. LinkedList has slower access time of O(n) since it must traverse nodes sequentially from the head.\n\nFor insertion time, ArrayList takes O(n) in the worst case because elements need to be shifted. LinkedList takes O(1) when inserting at a known node by updating pointers, though locating an arbitrary position requires O(n) traversal.',
  },
};

export const SEED_QUIZ_ATTEMPTS: QuizAttempt[] = [
  {
    id: 'attempt-seed-1',
    quizId: SEED_QUIZ.id,
    courseCode: 'CSC248',
    courseName: 'CSC248 Data Structures',
    quizTitle: 'CSC248 Chapter 5 Practice Test',
    completedOn: '14/05/2026',
    timeTakenSeconds: 872, // 14m 32s
    objectiveAnswers: {
      q1: 1,
      q2: 0, // Student answered True (incorrect) to mirror Stitch Results screen
    },
    structuredAnswer:
      'ArrayList has faster access time of O(1) because elements are stored in contiguous memory and can be accessed directly by index. LinkedList has slower access time of O(n) since it must traverse nodes sequentially from the head.\n\nFor insertion time, ArrayList takes O(n) in the worst case because elements need to be shifted. LinkedList takes O(1) when inserting at a known node by updating pointers.',
    rubricResults: [
      { criterion: 'ArrayList random access time is O(1) via contiguous indexing', awarded: true },
      { criterion: 'LinkedList sequential access time is O(n) due to traversal', awarded: true },
      { criterion: 'ArrayList insertion time is O(n) due to element shifting', awarded: true },
      { criterion: 'LinkedList insertion time is O(1) at a known node reference', awarded: true },
      { criterion: 'Mention O(n) traversal cost to locate insertion position in LinkedList', awarded: false },
    ],
    scoreEarned: 5,
    scoreTotal: 7,
    percentage: 86, // Matches Stitch showcase summary card (6/7 = 86% style; let's compute accurately for new attempts)
    weakTopics: ['LinkedList Insertion O(1) vs O(n)', 'Singly LinkedList Node Removal'],
    partA: SEED_QUIZ.partA,
    partB: SEED_QUIZ.partB,
  },
];

// Adjust seed attempt to exact 6/7 (or keep exact Stitch numbers on initial load!)
SEED_QUIZ_ATTEMPTS[0].scoreEarned = 6;
SEED_QUIZ_ATTEMPTS[0].percentage = 86;

export const SEED_TUTOR_MESSAGES: TutorMessage[] = [
  {
    id: 'msg-1',
    role: 'student',
    timestamp: '10:42 PM',
    text: 'When should I use LinkedList instead of ArrayList in Java?',
  },
  {
    id: 'msg-2',
    role: 'tutor',
    timestamp: '10:42 PM',
    foundInNotes: true,
    activeStyle: 'exam_tip',
    sourceQuestion: 'When should I use LinkedList instead of ArrayList in Java?',
    text: `Based on your CSC248 lecture notes, choose **LinkedList** when your program performs frequent insertions or deletions at the beginning or middle of the list, because it only updates node pointers (O(1) once positioned) without shifting elements.\n\nUse **ArrayList** when you need fast random access by index (get(i) in O(1)), since it stores elements in a contiguous array.`,
    citations: [
      {
        label: 'Source: Java: Linked List vs ArrayList • Chunk #2',
        excerpt:
          'ArrayList stores elements in a contiguous dynamic array in heap memory... calling get(index) computes the exact memory offset in constant O(1) time. Inserting or deleting in the middle requires shifting subsequent elements, costing O(n).',
      },
      {
        label: 'Chunk #3',
        excerpt:
          'LinkedList uses doubly-linked nodes (item, prev, next). Inserting or removing at head/tail or an already-located iterator node takes O(1) time because it only updates pointers with zero memory shifting.',
      },
    ],
  },
  {
    id: 'msg-3',
    role: 'student',
    timestamp: '10:44 PM',
    text: "How does Java's ConcurrentHashMap handle thread-safe bucket locking?",
  },
  {
    id: 'msg-4',
    role: 'tutor',
    timestamp: '10:44 PM',
    foundInNotes: false,
    missingConcept: 'ConcurrentHashMap',
    text: 'ConcurrentHashMap is not covered in CSC248 — Java: Linked List vs ArrayList.',
    generalAnswer:
      'In Java 8+, ConcurrentHashMap uses CAS (Compare-And-Swap) operations for empty buckets and synchronized blocks on the first node of a bucket when collisions occur, allowing high concurrency without locking the entire map.',
    showGeneralAnswer: false,
  },
];
