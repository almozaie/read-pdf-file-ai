'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Book, Chapter, Quiz as QuizType } from '@/types';
import { useSettings } from '@/lib/useSettings';
import { t } from '@/lib/i18n';
import Navbar from '@/components/Navbar';
import ChapterList from '@/components/ChapterList';
import Summary from '@/components/Summary';
import Quiz from '@/components/Quiz';
import Chat from '@/components/Chat';

type Tab = 'summary' | 'quiz' | 'chat';

export default function BookPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [settings] = useSettings();
  const lang = settings.language;

  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('summary');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    fetch(`/api/books/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) { router.push('/'); return; }
        setBook(data);
        if (data.chapters?.length > 0) setSelectedChapter(data.chapters[0]);
        setLoading(false);
      })
      .catch(() => { router.push('/'); });
  }, [id, router]);

  const handleSummaryGenerated = (chapterId: string, summary: string) => {
    setBook((prev) => {
      if (!prev) return prev;
      const chapters = prev.chapters.map((c) =>
        c.id === chapterId ? { ...c, summary, summaryGeneratedAt: new Date().toISOString() } : c
      );
      if (selectedChapter?.id === chapterId)
        setSelectedChapter((sc) => sc ? { ...sc, summary } : sc);
      return { ...prev, chapters };
    });
  };

  const handleQuizGenerated = (chapterId: string, quiz: QuizType) => {
    setBook((prev) => {
      if (!prev) return prev;
      const chapters = prev.chapters.map((c) =>
        c.id === chapterId ? { ...c, quiz } : c
      );
      if (selectedChapter?.id === chapterId)
        setSelectedChapter((sc) => sc ? { ...sc, quiz } : sc);
      return { ...prev, chapters };
    });
  };

  const handleChapterSelect = (chapter: Chapter) => {
    const latest = book?.chapters.find((c) => c.id === chapter.id) || chapter;
    setSelectedChapter(latest);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar lang={lang} />
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (!book) return null;

  const currentChapter = book.chapters.find((c) => c.id === selectedChapter?.id) || selectedChapter;

  const tabs: { key: Tab; label: string; dot?: string }[] = [
    { key: 'summary', label: t(lang, 'summary'), dot: currentChapter?.summary ? 'bg-green-400' : undefined },
    { key: 'quiz',    label: t(lang, 'quiz'),    dot: currentChapter?.quiz    ? 'bg-purple-400' : undefined },
    { key: 'chat',    label: t(lang, 'chat') },
  ];

  return (
    <div className="min-h-screen bg-gray-50" style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}>
      <Navbar lang={lang} />

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Book header */}
        <div className="flex items-center gap-3 mb-6">
          <Link href="/" className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors">
            <svg className={`w-5 h-5 ${lang === 'ar' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900 leading-tight">{book.title}</h1>
            <p className="text-sm text-gray-400">{book.totalPages} {t(lang, 'pages')} · {book.chapters.length} {t(lang, 'chapters')}</p>
          </div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="ml-auto p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors md:hidden"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>

        <div className="flex gap-6">
          {/* Sidebar */}
          <aside className={`w-72 flex-shrink-0 ${sidebarOpen ? 'block' : 'hidden md:block'}`}>
            <div className="bg-white rounded-2xl border border-gray-200 p-4 sticky top-20 max-h-[calc(100vh-7rem)] overflow-y-auto">
              <ChapterList
                chapters={book.chapters}
                selectedId={currentChapter?.id ?? null}
                onSelect={handleChapterSelect}
                lang={lang}
              />
            </div>
          </aside>

          {/* Main content */}
          <main className="flex-1 min-w-0">
            {currentChapter ? (
              <div className="bg-white rounded-2xl border border-gray-200 p-6">
                {/* Chapter header */}
                <div className="mb-6">
                  <h2 className="text-xl font-bold text-gray-900">{currentChapter.title}</h2>
                  <p className="text-sm text-gray-400 mt-1">
                    {lang === 'ar'
                      ? `الصفحات ${currentChapter.pageStart}–${currentChapter.pageEnd}`
                      : `Pages ${currentChapter.pageStart}–${currentChapter.pageEnd}`}
                  </p>
                </div>

                {/* Tabs */}
                <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-xl w-fit">
                  {tabs.map(({ key, label, dot }) => (
                    <button
                      key={key}
                      onClick={() => setActiveTab(key)}
                      className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-colors
                        ${activeTab === key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                      {label}
                      {dot && <span className={`w-1.5 h-1.5 ${dot} rounded-full`} />}
                    </button>
                  ))}
                </div>

                {/* Tab content */}
                {activeTab === 'summary' && (
                  <Summary
                    chapter={currentChapter}
                    settings={settings}
                    bookId={book.id}
                    onSummaryGenerated={handleSummaryGenerated}
                  />
                )}
                {activeTab === 'quiz' && (
                  <Quiz
                    chapter={currentChapter}
                    settings={settings}
                    bookId={book.id}
                    onQuizGenerated={handleQuizGenerated}
                  />
                )}
                {activeTab === 'chat' && (
                  <Chat
                    chapter={currentChapter}
                    settings={settings}
                    bookId={book.id}
                  />
                )}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center text-gray-400">
                Select a chapter to get started.
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
