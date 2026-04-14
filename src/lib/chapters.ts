import { Chapter } from '@/types';
import { v4 as uuidv4 } from 'uuid';

// Patterns that indicate chapter headings
const CHAPTER_PATTERNS = [
  // English
  /^(chapter\s+\d+[\s:.-]?.*)$/im,
  /^(part\s+\d+[\s:.-]?.*)$/im,
  /^(section\s+\d+[\s:.-]?.*)$/im,
  // Arabic
  /^(الفصل\s+(الأول|الثاني|الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع|العاشر|\d+).*)$/im,
  /^(الباب\s+(الأول|الثاني|الثالث|الرابع|الخامس|\d+).*)$/im,
  /^(القسم\s+(الأول|الثاني|الثالث|\d+).*)$/im,
  /^(الجزء\s+(الأول|الثاني|الثالث|\d+).*)$/im,
  // Numbered headings
  /^(\d+[\.\)]\s+[A-ZА-ЯА-Яا-ي].{5,})$/m,
];

export interface PageData {
  text: string;
  pageNumber: number;
}

export function detectChapters(pages: PageData[], chunkSize: number = 20): Chapter[] {
  // Build full text with page markers
  const fullText = pages.map((p) => `\n[PAGE:${p.pageNumber}]\n${p.text}`).join('');

  const chapterPositions: { title: string; startIndex: number; pageNumber: number }[] = [];

  for (const pattern of CHAPTER_PATTERNS) {
    const globalPattern = new RegExp(pattern.source, 'gim');
    let match: RegExpExecArray | null;
    while ((match = globalPattern.exec(fullText)) !== null) {
      const matchText = match[0].trim();
      const currentMatch = match;
      const isDuplicate = chapterPositions.some(
        (cp) => Math.abs(cp.startIndex - currentMatch.index) < 100
      );
      if (!isDuplicate && matchText.length > 3 && matchText.length < 200) {
        // Find the page number for this position
        const textBefore = fullText.substring(0, currentMatch.index);
        const pageMatches = Array.from(textBefore.matchAll(/\[PAGE:(\d+)\]/g));
        const pageNum = pageMatches.length > 0
          ? parseInt(pageMatches[pageMatches.length - 1][1])
          : 1;
        chapterPositions.push({ title: matchText, startIndex: currentMatch.index, pageNumber: pageNum });
      }
    }
  }

  chapterPositions.sort((a, b) => a.startIndex - b.startIndex);

  if (chapterPositions.length < 2) {
    // Fall back to page-based chunking
    return chunkByPages(pages, chunkSize);
  }

  // Build chapters from positions
  const chapters: Chapter[] = [];
  for (let i = 0; i < chapterPositions.length; i++) {
    const start = chapterPositions[i].startIndex;
    const end = i < chapterPositions.length - 1 ? chapterPositions[i + 1].startIndex : fullText.length;
    const rawText = fullText.substring(start, end);
    // Strip page markers
    const cleanText = rawText.replace(/\[PAGE:\d+\]/g, '').trim();

    const nextPage = i < chapterPositions.length - 1 ? chapterPositions[i + 1].pageNumber : pages[pages.length - 1]?.pageNumber ?? 1;

    chapters.push({
      id: uuidv4(),
      title: chapterPositions[i].title,
      text: cleanText,
      pageStart: chapterPositions[i].pageNumber,
      pageEnd: nextPage,
    });
  }

  return chapters;
}

function chunkByPages(pages: PageData[], chunkSize: number): Chapter[] {
  const chapters: Chapter[] = [];
  for (let i = 0; i < pages.length; i += chunkSize) {
    const chunk = pages.slice(i, i + chunkSize);
    const text = chunk.map((p) => p.text).join('\n\n');
    const pageStart = chunk[0].pageNumber;
    const pageEnd = chunk[chunk.length - 1].pageNumber;
    const sectionNum = Math.floor(i / chunkSize) + 1;
    chapters.push({
      id: uuidv4(),
      title: `Section ${sectionNum} (Pages ${pageStart}–${pageEnd})`,
      text,
      pageStart,
      pageEnd,
    });
  }
  return chapters;
}
