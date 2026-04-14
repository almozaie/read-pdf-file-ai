import { NextRequest, NextResponse } from 'next/server';
import { loadBook } from '@/lib/storage';
import { truncateText } from '@/lib/ollama';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function POST(request: NextRequest) {
  try {
    const { bookId, chapterId, message, history, ollamaUrl, model, language } =
      await request.json();

    if (!bookId || !chapterId || !message || !ollamaUrl || !model) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const book = loadBook(bookId);
    if (!book) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

    const chapter = book.chapters.find((c) => c.id === chapterId);
    if (!chapter) return NextResponse.json({ error: 'Chapter not found' }, { status: 404 });

    const chapterText = truncateText(chapter.text, 3000);
    const lang = language === 'ar' ? 'Arabic' : 'English';

    // Build conversation history string
    const historyStr = (history as ChatMessage[] || [])
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
      .join('\n');

    const prompt = `You are a helpful reading assistant. Answer questions about the following chapter in ${lang}.
Base your answers ONLY on the chapter text provided. If the answer is not in the text, say so clearly.

CHAPTER: "${chapter.title}"

CHAPTER TEXT:
${chapterText}

${historyStr ? `CONVERSATION HISTORY:\n${historyStr}\n` : ''}
User: ${message}
Assistant:`;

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

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value, { stream: true });
            for (const line of chunk.split('\n').filter(Boolean)) {
              try {
                const json = JSON.parse(line);
                if (json.response) {
                  controller.enqueue(encoder.encode(`data: ${JSON.stringify({ chunk: json.response })}\n\n`));
                }
                if (json.done) {
                  controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`));
                }
              } catch {
                // skip
              }
            }
          }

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
    console.error('Chat error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to process chat' },
      { status: 500 }
    );
  }
}
