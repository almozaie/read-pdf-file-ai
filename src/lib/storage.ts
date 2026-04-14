import fs from 'fs';
import path from 'path';
import { Book } from '@/types';

const DATA_DIR = path.join(process.cwd(), 'data');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function bookPath(id: string): string {
  return path.join(DATA_DIR, `${id}.json`);
}

export function saveBook(book: Book): void {
  ensureDataDir();
  fs.writeFileSync(bookPath(book.id), JSON.stringify(book, null, 2), 'utf-8');
}

export function loadBook(id: string): Book | null {
  const p = bookPath(id);
  if (!fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, 'utf-8')) as Book;
  } catch {
    return null;
  }
}

export function listBooks(): Book[] {
  ensureDataDir();
  const files = fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.json'));
  return files
    .map((f) => {
      try {
        const raw = fs.readFileSync(path.join(DATA_DIR, f), 'utf-8');
        const book = JSON.parse(raw) as Book;
        // Return book without chapter text to keep list lightweight
        return {
          ...book,
          chapters: book.chapters.map(({ text: _text, ...rest }) => ({ ...rest, text: '' })),
        };
      } catch {
        return null;
      }
    })
    .filter(Boolean) as Book[];
}

export function deleteBook(id: string): void {
  const p = bookPath(id);
  if (fs.existsSync(p)) fs.unlinkSync(p);
}

export function updateChapter(
  bookId: string,
  chapterId: string,
  update: Partial<Book['chapters'][0]>
): Book | null {
  const book = loadBook(bookId);
  if (!book) return null;
  const idx = book.chapters.findIndex((c) => c.id === chapterId);
  if (idx === -1) return null;
  book.chapters[idx] = { ...book.chapters[idx], ...update };
  saveBook(book);
  return book;
}
