import { NextResponse } from 'next/server';
import { listBooks } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const books = listBooks();
    return NextResponse.json(books);
  } catch (err) {
    console.error('List books error:', err);
    return NextResponse.json({ error: 'Failed to list books' }, { status: 500 });
  }
}
