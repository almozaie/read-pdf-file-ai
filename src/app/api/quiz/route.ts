import { NextRequest, NextResponse } from 'next/server';
import { loadBook, updateChapter } from '@/lib/storage';
import { buildQuizPrompt, truncateText } from '@/lib/ollama';
import { Quiz, Question } from '@/types';
import { v4 as uuidv4 } from 'uuid';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  try {
    const { bookId, chapterId, ollamaUrl, model, language } = await request.json();

    if (!bookId || !chapterId || !ollamaUrl || !model) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const book = loadBook(bookId);
    if (!book) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

    const chapter = book.chapters.find((c) => c.id === chapterId);
    if (!chapter) return NextResponse.json({ error: 'Chapter not found' }, { status: 404 });

    const truncated = truncateText(chapter.text, 4000);
    const prompt = buildQuizPrompt(truncated, language || 'en');

    const ollamaResponse = await fetch(`${ollamaUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt, stream: false }),
    });

    if (!ollamaResponse.ok) {
      const err = await ollamaResponse.text();
      return NextResponse.json({ error: `Ollama error: ${err}` }, { status: 500 });
    }

    const data = await ollamaResponse.json();
    const rawText: string = data.response || '';

    // Extract JSON from response
    let quiz: Quiz | null = null;
    try {
      // Try direct parse first
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.questions && Array.isArray(parsed.questions)) {
          const questions: Question[] = parsed.questions.map((q: Partial<Question>, i: number) => ({
            id: q.id || uuidv4(),
            type: q.type || 'multiple-choice',
            question: q.question || `Question ${i + 1}`,
            options: q.options,
            correctAnswer: q.correctAnswer || '',
            explanation: q.explanation,
          }));
          quiz = { questions, generatedAt: new Date().toISOString() };
        }
      }
    } catch {
      console.error('Failed to parse quiz JSON:', rawText);
    }

    if (!quiz) {
      return NextResponse.json({ error: 'Failed to parse quiz from model response' }, { status: 500 });
    }

    updateChapter(bookId, chapterId, { quiz });

    return NextResponse.json(quiz);
  } catch (err) {
    console.error('Quiz error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate quiz' },
      { status: 500 }
    );
  }
}
