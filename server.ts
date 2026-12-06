import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MODEL_TEXT = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleAiError(res: Response, err: unknown, fallbackMessage: string) {
  console.error('Gemini API error:', err);
  const message = err instanceof Error ? err.message : fallbackMessage;
  if (message.includes('GEMINI_API_KEY')) {
    return res.status(503).json({
      error: 'AI service key is missing. Please check Settings > Secrets in AI Studio.',
    });
  }
  if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
    return res.status(429).json({
      error: 'AI rate limit reached. Please wait a moment and try again.',
    });
  }
  return res.status(500).json({ error: message || fallbackMessage });
}

const app = express();
app.use(express.json({ limit: '30mb' }));

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// 1. Extract text (OCR / PDF / Text) from uploaded lecture material
app.post('/api/notes/extract', async (req: Request, res: Response) => {
  try {
    const { fileName, mimeType, base64Data, courseCode, language } = req.body ?? {};
    if (!fileName || !mimeType || !base64Data) {
      return res.status(400).json({ error: 'fileName, mimeType, and base64Data are required.' });
    }

    const allowedMime = [
      'application/pdf',
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
      'text/plain',
      'text/markdown',
    ];
    if (!allowedMime.includes(mimeType)) {
      return res.status(400).json({ error: `Unsupported file type: ${mimeType}` });
    }

    if (mimeType === 'text/plain' || mimeType === 'text/markdown') {
      const rawText = Buffer.from(base64Data, 'base64').toString('utf-8').trim();
      const titleFromFile = String(fileName).replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      return res.json({
        title: titleFromFile || 'Imported Lecture Note',
        content: rawText,
        summarySnippet: rawText.slice(0, 160),
        tags: [String(courseCode || 'study').toLowerCase()],
      });
    }

    const ai = getAiClient();
    const prompt = `You are an academic OCR and lecture note extraction assistant for Malaysian university students (${courseCode || 'General Course'}, language preference: ${language || 'EN/BM'}).
Extract all readable text, headings, definitions, code snippets, and formulas accurately from this lecture slide, handwritten note photo, or PDF document.
Also produce a concise title, a 1-2 sentence preview snippet, and 2-3 lowercase single-word tags.`;

    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64Data,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: 'Concise academic title for the extracted note.' },
            content: { type: Type.STRING, description: 'Complete extracted text with clear paragraph breaks.' },
            summarySnippet: { type: Type.STRING, description: '1-2 sentence overview of the note.' },
            tags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2-3 short lowercase tags without #.',
            },
          },
          required: ['title', 'content', 'summarySnippet', 'tags'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return res.json(parsed);
  } catch (err) {
    return handleAiError(res, err, 'Failed to extract text from uploaded file.');
  }
});

// 2. Generate Bilingual AI Summary
app.post('/api/gemini/summary', async (req: Request, res: Response) => {
  try {
    const { title, courseCode, content, mode = 'detailed', language = 'EN' } = req.body ?? {};
    if (!content || !title) {
      return res.status(400).json({ error: 'title and content are required.' });
    }

    const modeInstructions: Record<string, string> = {
      tldr: 'Produce a crisp, high-signal Short TL;DR summary (2 concise sections, 1-2 sentences each) highlighting only the core takeaway.',
      detailed: 'Produce a comprehensive Detailed Architectural & Conceptual summary (2-3 structured sections with deep technical clarity).',
      bullets: 'Produce a structured Bullet Points summary focused on scannable study takeaways and actionable distinctions.',
      exam: 'Produce an Exam-Focused summary tailored to Malaysian university test patterns (common exam traps, comparison points, marking scheme keywords).',
    };

    const langInstruction =
      language === 'BM'
        ? 'Write ALL headings, body paragraphs, bullet points, formula labels, and key term definitions in clear, academic Bahasa Malaysia (keeping standard technical terms like ArrayList, Big-O, SQL, ERD intact).'
        : 'Write ALL headings, body paragraphs, bullet points, formula labels, and key term definitions in clear, academic English.';

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: `Course: ${courseCode || 'General'}\nNote Title: ${title}\n\nLecture Material:\n${content}`,
      config: {
        systemInstruction: `You are StudyBuddy MY, an academic AI study assistant for Malaysian university students. Synthesize ONLY from the provided lecture material. ${modeInstructions[mode] || modeInstructions.detailed} ${langInstruction}`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summaryHeading: { type: Type.STRING },
            sections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  heading: { type: Type.STRING },
                  paragraph: { type: Type.STRING },
                  bullets: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['heading', 'paragraph', 'bullets'],
              },
            },
            formulasTitle: { type: Type.STRING },
            formulasSubtitle: { type: Type.STRING },
            formulaCards: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  metrics: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        label: { type: Type.STRING },
                        value: { type: Type.STRING },
                        tone: { type: Type.STRING, description: 'One of: tertiary, amber, rose, neutral' },
                      },
                      required: ['label', 'value', 'tone'],
                    },
                  },
                },
                required: ['title', 'metrics'],
              },
            },
            keyTerms: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  term: { type: Type.STRING },
                  badge: { type: Type.STRING },
                  definition: { type: Type.STRING },
                },
                required: ['term', 'badge', 'definition'],
              },
            },
          },
          required: ['summaryHeading', 'sections', 'formulasTitle', 'formulasSubtitle', 'formulaCards', 'keyTerms'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return res.json(parsed);
  } catch (err) {
    return handleAiError(res, err, 'Failed to generate AI summary.');
  }
});

// 3. Generate Bilingual SM-2 Flashcards from Note
app.post('/api/gemini/flashcards', async (req: Request, res: Response) => {
  try {
    const { title, courseCode, content } = req.body ?? {};
    if (!content || !title) {
      return res.status(400).json({ error: 'title and content are required.' });
    }

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: `Course: ${courseCode || 'General'}\nTitle: ${title}\n\nNotes:\n${content}`,
      config: {
        systemInstruction:
          'Generate 6 high-yield university study flashcards grounded strictly in the provided lecture notes. Provide both English (en) and Bahasa Malaysia (bm) versions of each question, concise answer, and explanation.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              topic: { type: Type.STRING },
              difficulty: { type: Type.STRING, description: 'Easy, Medium, or Hard' },
              questionEn: { type: Type.STRING },
              questionBm: { type: Type.STRING },
              answerEn: { type: Type.STRING },
              answerBm: { type: Type.STRING },
              explanationEn: { type: Type.STRING },
              explanationBm: { type: Type.STRING },
            },
            required: [
              'topic',
              'difficulty',
              'questionEn',
              'questionBm',
              'answerEn',
              'answerBm',
              'explanationEn',
              'explanationBm',
            ],
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '[]').trim());
    return res.json({ cards: parsed });
  } catch (err) {
    return handleAiError(res, err, 'Failed to generate flashcards.');
  }
});

// 4. Generate Exam-Pattern Quiz (Part A Objective + Part B Structured 5 marks)
app.post('/api/gemini/quiz', async (req: Request, res: Response) => {
  try {
    const { title, courseCode, content, language = 'EN' } = req.body ?? {};
    if (!content || !title) {
      return res.status(400).json({ error: 'title and content are required.' });
    }

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: `Course: ${courseCode || 'General'}\nTitle: ${title}\nLanguage: ${language}\n\nNotes:\n${content}`,
      config: {
        systemInstruction: `Create a Malaysian university Exam-Pattern Practice Test strictly from the provided notes in ${language === 'BM' ? 'Bahasa Malaysia' : 'English'}. Include:
- 4 Part A objective questions (3 MCQs with 3-4 options + 1 True/False question with options ["True", "False"]), each worth 1 mark with a clear explanation and topic tag.
- 1 Part B structured question worth 5 marks, with an itemized 5-point marking scheme checklist (1 mark each).`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            quizTitle: { type: Type.STRING },
            partA: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  type: { type: Type.STRING, description: 'MCQ or True / False' },
                  topic: { type: Type.STRING },
                  question: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING },
                },
                required: ['id', 'type', 'topic', 'question', 'options', 'correctIndex', 'explanation'],
              },
            },
            partB: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                totalMarks: { type: Type.INTEGER },
                rubricItems: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                sampleAnswer: { type: Type.STRING },
              },
              required: ['question', 'totalMarks', 'rubricItems', 'sampleAnswer'],
            },
          },
          required: ['quizTitle', 'partA', 'partB'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return res.json(parsed);
  } catch (err) {
    return handleAiError(res, err, 'Failed to generate exam-pattern quiz.');
  }
});

// 5. Grade Part B Structured Question against Rubric
app.post('/api/gemini/grade-quiz', async (req: Request, res: Response) => {
  try {
    const { question, rubricItems, studentAnswer } = req.body ?? {};
    if (!question || !Array.isArray(rubricItems)) {
      return res.status(400).json({ error: 'question and rubricItems are required.' });
    }
    if (!studentAnswer || !String(studentAnswer).trim()) {
      return res.json({
        results: rubricItems.map((criterion: string) => ({ criterion, awarded: false })),
      });
    }

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: `Question: ${question}\n\nMarking Scheme Criteria:\n${rubricItems
        .map((r: string, i: number) => `${i + 1}. ${r}`)
        .join('\n')}\n\nStudent Answer:\n${studentAnswer}`,
      config: {
        systemInstruction:
          'You are a fair Malaysian university lecturer grading a structured exam answer strictly against the provided marking scheme criteria. Return whether each criterion was clearly addressed (true/false).',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            results: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  criterion: { type: Type.STRING },
                  awarded: { type: Type.BOOLEAN },
                },
                required: ['criterion', 'awarded'],
              },
            },
          },
          required: ['results'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return res.json(parsed);
  } catch (err) {
    return handleAiError(res, err, 'Failed to grade structured response.');
  }
});

// 6. Ask My Notes — Grounded RAG Tutor
app.post('/api/gemini/ask', async (req: Request, res: Response) => {
  try {
    const {
      question,
      noteTitle,
      courseCode,
      chunks,
      language = 'EN',
      style = 'standard',
    } = req.body ?? {};

    if (!question || !Array.isArray(chunks)) {
      return res.status(400).json({ error: 'question and chunks array are required.' });
    }

    const formattedChunks = chunks
      .map((chunk: { id: string; label: string; text: string }) => `[${chunk.label}]: ${chunk.text}`)
      .join('\n\n');

    const styleInstructions: Record<string, string> = {
      standard: 'Provide a clear, concise, university-level explanation.',
      eli5: 'Explain like I am 5 (ELI5) using a simple everyday analogy alongside the note concepts.',
      example: 'Include a concrete code or practical real-world example derived from the note concepts.',
      exam_tip: 'Highlight how lecturers typically test this in Malaysian university exams and key marking-scheme keywords to include.',
    };

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: `Course: ${courseCode || 'General'}\nNote: ${noteTitle || 'Lecture Note'}\n\nNote Chunks:\n${formattedChunks}\n\nStudent Question:\n${question}`,
      config: {
        systemInstruction: `You are StudyBuddy MY's Grounded AI Tutor.
CRITICAL GROUNDING RULE:
1. Check whether the Student Question can be answered directly from the provided Note Chunks above.
2. If YES: set "foundInNotes" to true, synthesize the answer strictly from those chunks in ${language === 'BM' ? 'Bahasa Malaysia' : 'English'} (${styleInstructions[style] || styleInstructions.standard}), list the exact cited chunk labels (e.g. "Chunk #1"), and leave "generalAnswer" as empty string.
3. If NO (the topic or concept is NOT covered in the Note Chunks): set "foundInNotes" to false, set "answer" to a brief note explaining which concept is missing from the selected note, set "citations" to [], and provide a helpful "generalAnswer" using general academic knowledge (clearly separated so the student can opt in to view it).`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            foundInNotes: { type: Type.BOOLEAN },
            missingConcept: { type: Type.STRING },
            answer: { type: Type.STRING },
            citedChunkLabels: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            generalAnswer: { type: Type.STRING },
          },
          required: ['foundInNotes', 'missingConcept', 'answer', 'citedChunkLabels', 'generalAnswer'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return res.json(parsed);
  } catch (err) {
    return handleAiError(res, err, 'Failed to process Ask My Notes query.');
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StudyBuddy MY server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
