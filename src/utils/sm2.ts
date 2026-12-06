import { Flashcard, NoteChunk, Sm2Rating, SummaryContent } from '../types';

/**
 * Standard SuperMemo-2 (SM-2) spaced repetition update.
 */
export function calculateSm2(card: Flashcard, rating: Sm2Rating, now = Date.now()): Flashcard {
  const qualityMap: Record<Sm2Rating, number> = {
    again: 1,
    hard: 3,
    good: 4,
    easy: 5,
  };
  const q = qualityMap[rating];

  let { repetitions, intervalDays, easeFactor } = card;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 0; // Due again within 1 minute in current session
  } else {
    if (repetitions === 0) {
      intervalDays = rating === 'hard' ? 0.5 : rating === 'easy' ? 4 : 1;
    } else if (repetitions === 1) {
      intervalDays = rating === 'hard' ? 2 : rating === 'easy' ? 6 : 3;
    } else {
      const mult = rating === 'hard' ? 0.8 : rating === 'easy' ? 1.3 : 1;
      intervalDays = Math.max(1, Math.round(intervalDays * easeFactor * mult));
    }
    repetitions += 1;
  }

  easeFactor = Math.max(
    1.3,
    Number((easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2))
  );

  const dueOffsetMs =
    rating === 'again'
      ? 60 * 1000
      : Math.round(intervalDays * 24 * 60 * 60 * 1000);

  return {
    ...card,
    repetitions,
    intervalDays,
    easeFactor,
    dueAt: now + dueOffsetMs,
    lastReviewedAt: now,
  };
}

export function previewSm2Interval(card: Flashcard, rating: Sm2Rating): string {
  if (rating === 'again') return '<1m';
  const next = calculateSm2(card, rating);
  if (next.intervalDays < 1) {
    return `${Math.round(next.intervalDays * 24)}h`;
  }
  return `${Math.round(next.intervalDays)}d`;
}

export function chunkNoteText(text: string): NoteChunk[] {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length === 0) {
    return [{ id: 'chunk-1', label: 'Chunk #1', text: text.trim() || 'Empty note' }];
  }

  const chunks: NoteChunk[] = [];
  let buffer = '';
  let idx = 1;

  for (const para of paragraphs) {
    if ((buffer + '\n\n' + para).length > 420 && buffer.length > 0) {
      chunks.push({
        id: `chunk-${idx}`,
        label: `Chunk #${idx}`,
        text: buffer.trim(),
      });
      idx++;
      buffer = para;
    } else {
      buffer = buffer ? `${buffer}\n\n${para}` : para;
    }
  }

  if (buffer.trim()) {
    chunks.push({
      id: `chunk-${idx}`,
      label: `Chunk #${idx}`,
      text: buffer.trim(),
    });
  }

  return chunks;
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

export function summaryToMarkdown(
  courseCode: string,
  title: string,
  lang: string,
  content: SummaryContent
): string {
  const lines: string[] = [
    `# ${title} (${courseCode})`,
    `> StudyBuddy MY AI Summary (${lang}) — AI-generated, verify with your lecturer`,
    '',
    `## ${content.summaryHeading}`,
    '',
  ];

  for (const sec of content.sections) {
    lines.push(`### ${sec.heading}`);
    if (sec.paragraph) {
      lines.push(sec.paragraph);
      lines.push('');
    }
    if (sec.bullets?.length) {
      for (const b of sec.bullets) {
        lines.push(`- ${b}`);
      }
      lines.push('');
    }
  }

  if (content.formulaCards?.length) {
    lines.push(`## ${content.formulasTitle} (${content.formulasSubtitle})`);
    for (const fc of content.formulaCards) {
      lines.push(`### ${fc.title}`);
      for (const m of fc.metrics) {
        lines.push(`- **${m.label}**: \`${m.value}\``);
      }
      lines.push('');
    }
  }

  if (content.keyTerms?.length) {
    lines.push('## Key Terms & Definitions');
    for (const kt of content.keyTerms) {
      lines.push(`- **${kt.term}** _(${kt.badge})_: ${kt.definition}`);
    }
  }

  return lines.join('\n');
}

export function downloadTextFile(filename: string, text: string) {
  const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
