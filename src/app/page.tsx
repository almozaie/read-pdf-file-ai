'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Book } from '@/types';
import { useSettings } from '@/lib/useSettings';
import { t } from '@/lib/i18n';
import PDFUploader from '@/components/PDFUploader';
import Navbar from '@/components/Navbar';

export default function Home() {
  const [settings] = useSettings();
  const lang = settings.language;
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/books')
      .then((r) => r.json())
      .then((data) => {
        setBooks(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const deleteBook = async (id: string) => {
    if (!window.confirm(t(lang, 'confirmDelete'))) return;
    await fetch(`/api/books/${id}`, { method: 'DELETE' });
    setBooks((prev) => prev.filter((b) => b.id !== id));
  };

  return (
    <div className="min-h-screen bg-gray-50" style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}>
      <Navbar lang={lang} />

      <main className="max-w-4xl mx-auto px-4 py-10">
        {/* Upload section */}
        <section className="mb-12 text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{t(lang, 'uploadTitle')}</h1>
          <p className="text-gray-500 mb-8">{t(lang, 'uploadHint')}</p>
          <PDFUploader settings={settings} />
        </section>

        {/* Books list */}
        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-4">{t(lang, 'myBooks')}</h2>

          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-20 bg-white rounded-2xl border border-gray-200 animate-pulse" />
              ))}
            </div>
          ) : books.length === 0 ? (
            <div className="py-16 text-center text-gray-400 bg-white rounded-2xl border border-dashed border-gray-200">
              <svg className="w-12 h-12 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <p>{t(lang, 'noBooks')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {books.map((book) => (
                <div key={book.id}
                  className="bg-white rounded-2xl border border-gray-200 p-4 flex items-center justify-between gap-4 hover:border-blue-200 hover:shadow-sm transition-all group">
                  <Link href={`/book/${book.id}`} className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="w-12 h-14 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0 border border-blue-100 group-hover:bg-blue-100 transition-colors">
                      <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900 truncate">{book.title}</p>
                      <p className="text-sm text-gray-400 mt-0.5">
                        {book.totalPages} {t(lang, 'pages')} · {book.chapters?.length ?? 0} {t(lang, 'chapters')}
                      </p>
                    </div>
                  </Link>
                  <button
                    onClick={() => deleteBook(book.id)}
                    className="opacity-0 group-hover:opacity-100 p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                    title={t(lang, 'deleteBook')}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
