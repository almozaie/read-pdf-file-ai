import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { parsePDF } from '@/lib/pdf';
import { detectChapters } from '@/lib/chapters';
import { saveBook } from '@/lib/storage';
import { Book } from '@/types';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const chunkSizeStr = formData.get('chunkSize') as string | null;
    const chunkSize = chunkSizeStr ? parseInt(chunkSizeStr) : 20;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      return NextResponse.json({ error: 'Only PDF files are supported' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = await parsePDF(buffer);
    const chapters = detectChapters(parsed.pages, chunkSize);

    const book: Book = {
      id: uuidv4(),
      title: parsed.title || file.name.replace('.pdf', ''),
      fileName: file.name,
      totalPages: parsed.totalPages,
      chapters,
      createdAt: new Date().toISOString(),
    };

    saveBook(book);

    // Return book without chapter text (too large)
    const response = {
      ...book,
      chapters: book.chapters.map(({ text: _text, ...rest }) => ({ ...rest, text: '' })),
    };

    return NextResponse.json(response);
  } catch (err) {
    console.error('Upload error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to process PDF' },
      { status: 500 }
    );
  }
}
