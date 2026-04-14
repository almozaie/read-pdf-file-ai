'use client';

import { useState } from 'react';
import { Chapter, Settings } from '@/types';
import { t } from '@/lib/i18n';

interface Props {
  chapter: Chapter;
  settings: Settings;
  bookId: string;
  onSummaryGenerated: (chapterId: string, summary: string) => void;
}

export default function Summary({ chapter, settings, bookId, onSummaryGenerated }: Props) {
  const lang = settings.language;
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamedText, setStreamedText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const existingSummary = chapter.summary;
  const displayText = isGenerating ? streamedText : (existingSummary || '');

  const generate = async () => {
    setIsGenerating(true);
    setStreamedText('');
    setError(null);

    try {
      const res = await fetch('/api/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId,
          chapterId: chapter.id,
          ollamaUrl: settings.ollamaUrl,
          model: settings.model,
          language: settings.language,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to generate summary');
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error('No stream');

      const decoder = new TextDecoder();
      let fullText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const raw = decoder.decode(value, { stream: true });
        const lines = raw.split('\n').filter((l) => l.startsWith('data: '));
        for (const line of lines) {
          try {
            const json = JSON.parse(line.slice(6));
            if (json.error) throw new Error(json.error);
            if (json.chunk) {
              fullText += json.chunk;
              setStreamedText(fullText);
            }
            if (json.done) {
              onSummaryGenerated(chapter.id, json.summary);
            }
          } catch (parseErr) {
            if (parseErr instanceof Error && parseErr.message !== 'Unexpected end of JSON input') {
              throw parseErr;
            }
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t(lang, 'errorGenerating'));
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800">{t(lang, 'summary')}</h3>
        <button
          onClick={generate}
          disabled={isGenerating}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium
            hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
        >
          {isGenerating ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              {t(lang, 'generatingSummary')}
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              {t(lang, 'generateSummary')}
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
          <strong>Error:</strong> {error}
          <p className="mt-1 text-xs">{t(lang, 'ollamaNotRunning')}</p>
        </div>
      )}

      {displayText ? (
        <div className={`prose prose-sm max-w-none bg-white rounded-xl border border-gray-200 p-6
          ${lang === 'ar' ? 'text-right prose-headings:text-right' : ''}`}
          style={{ direction: lang === 'ar' ? 'rtl' : 'ltr', fontFamily: lang === 'ar' ? 'system-ui, sans-serif' : undefined }}
        >
          {displayText.split('\n').map((line, i) => {
            if (!line.trim()) return <br key={i} />;
            if (line.startsWith('## ')) return <h2 key={i} className="text-lg font-bold mt-4 mb-2">{line.slice(3)}</h2>;
            if (line.startsWith('# ')) return <h1 key={i} className="text-xl font-bold mt-4 mb-2">{line.slice(2)}</h1>;
            if (line.startsWith('- ') || line.startsWith('• ')) {
              return <li key={i} className="ml-4 list-disc">{line.slice(2)}</li>;
            }
            if (line.startsWith('**') && line.endsWith('**')) {
              return <p key={i} className="font-semibold">{line.slice(2, -2)}</p>;
            }
            return <p key={i}>{line}</p>;
          })}
          {isGenerating && (
            <span className="inline-block w-2 h-4 bg-blue-500 animate-pulse ml-1 rounded-sm" />
          )}
        </div>
      ) : !isGenerating && (
        <div className="p-8 bg-gray-50 rounded-xl border border-dashed border-gray-200 text-center text-gray-400">
          {t(lang, 'noSummaryYet')}
        </div>
      )}
    </div>
  );
}
