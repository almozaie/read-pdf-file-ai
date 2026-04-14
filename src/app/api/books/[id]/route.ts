import { NextRequest, NextResponse } from 'next/server';
import { loadBook, deleteBook } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  const book = loadBook(params.id);
  if (!book) {
    return NextResponse.json({ error: 'Book not found' }, { status: 404 });
  }
  return NextResponse.json(book);
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  deleteBook(params.id);
  return NextResponse.json({ success: true });
}
