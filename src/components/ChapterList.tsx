'use client';

import { Chapter } from '@/types';
import { Lang, t } from '@/lib/i18n';

interface Props {
  chapters: Chapter[];
  selectedId: string | null;
  onSelect: (chapter: Chapter) => void;
  lang: Lang;
}

export default function ChapterList({ chapters, selectedId, onSelect, lang }: Props) {
  return (
    <nav className="flex flex-col gap-1">
      <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-3 mb-2">
        {t(lang, 'chapters')} ({chapters.length})
      </h2>
      {chapters.map((chapter) => (
        <button
          key={chapter.id}
          onClick={() => onSelect(chapter)}
          className={`text-left px-3 py-2.5 rounded-lg transition-colors text-sm group
            ${selectedId === chapter.id
              ? 'bg-blue-50 text-blue-700 font-medium'
              : 'text-gray-700 hover:bg-gray-100'
            }`}
        >
          <div className="flex items-start gap-2">
            <span className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded text-xs flex items-center justify-center font-medium
              ${selectedId === chapter.id ? 'bg-blue-200 text-blue-700' : 'bg-gray-100 text-gray-500 group-hover:bg-gray-200'}`}>
              {chapters.indexOf(chapter) + 1}
            </span>
            <div className="min-w-0">
              <p className="truncate leading-snug">{chapter.title}</p>
              <p className="text-xs text-gray-400 mt-0.5">
                {lang === 'ar'
                  ? `ص ${chapter.pageStart}–${chapter.pageEnd}`
                  : `p. ${chapter.pageStart}–${chapter.pageEnd}`}
                {chapter.summary && (
                  <span className="ml-2 inline-flex items-center gap-0.5 text-green-600">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    {t(lang, 'summary')}
                  </span>
                )}
                {chapter.quiz && (
                  <span className="ml-2 inline-flex items-center gap-0.5 text-purple-600">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    {t(lang, 'quiz')}
                  </span>
                )}
              </p>
            </div>
          </div>
        </button>
      ))}
    </nav>
  );
}
