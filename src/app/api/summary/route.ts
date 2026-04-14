import { NextRequest, NextResponse } from 'next/server';
import { loadBook, updateChapter } from '@/lib/storage';
import { buildSummaryPrompt, truncateText } from '@/lib/ollama';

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
    const prompt = buildSummaryPrompt(truncated, language || 'en');

    // Stream response back to client
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const ollamaResponse = await fetch(`${ollamaUrl}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model, prompt, stream: true }),
          });

          if (!ollamaResponse.ok) {
            const err = await ollamaResponse.text();
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: err })}\n\n`));
            controller.close();
            return;
          }

          const reader = ollamaResponse.body?.getReader();
          if (!reader) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: 'No response body' })}\n\n`));
            controller.close();
            return;
          }

          const decoder = new TextDecoder();
          let fullSummary = '';

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n').filter(Boolean);
            for (const line of lines) {
              try {
                const json = JSON.parse(line);
                if (json.response) {
                  fullSummary += json.response;
                  controller.enqueue(encoder.encode(`data: ${JSON.stringify({ chunk: json.response })}\n\n`));
                }
              } catch {
                // skip
              }
            }
          }

          // Save summary
          updateChapter(bookId, chapterId, {
            summary: fullSummary,
            summaryGeneratedAt: new Date().toISOString(),
          });

          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true, summary: fullSummary })}\n\n`));
          controller.close();
        } catch (err) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ error: err instanceof Error ? err.message : 'Unknown error' })}\n\n`)
          );
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (err) {
    console.error('Summary error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate summary' },
      { status: 500 }
    );
  }
}
