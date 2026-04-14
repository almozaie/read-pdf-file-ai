'use client';

import { useState } from 'react';
import { Chapter, Settings, Quiz as QuizType, QuizResult } from '@/types';
import { t } from '@/lib/i18n';
import QuestionCard from './QuestionCard';

interface Props {
  chapter: Chapter;
  settings: Settings;
  bookId: string;
  onQuizGenerated: (chapterId: string, quiz: QuizType) => void;
}

export default function Quiz({ chapter, settings, bookId, onQuizGenerated }: Props) {
  const lang = settings.language;
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [results, setResults] = useState<QuizResult[]>([]);

  const quiz = chapter.quiz;

  const generate = async () => {
    setIsGenerating(true);
    setError(null);
    setSubmitted(false);
    setAnswers({});
    setResults([]);
    setCurrentIndex(0);

    try {
      const res = await fetch('/api/quiz', {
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

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate quiz');

      onQuizGenerated(chapter.id, data);
    } catch (err) {
      setError(err instanceof Error ? err.message : t(lang, 'errorGenerating'));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAnswer = (questionId: string, answer: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: answer }));
  };

  const handleSubmit = () => {
    if (!quiz) return;
    const newResults: QuizResult[] = quiz.questions.map((q) => {
      const userAnswer = answers[q.id] || '';
      let isCorrect = false;
      if (q.type === 'multiple-choice' || q.type === 'true-false') {
        isCorrect = userAnswer.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
      } else {
        // Short answer: mark as correct if non-empty (user self-evaluates)
        isCorrect = userAnswer.trim().length > 0;
      }
      return { questionId: q.id, userAnswer, isCorrect };
    });
    setResults(newResults);
    setSubmitted(true);
    setCurrentIndex(0);
  };

  const score = results.filter((r) => r.isCorrect).length;

  if (!quiz) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-800">{t(lang, 'quiz')}</h3>
          <button
            onClick={generate}
            disabled={isGenerating}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium
              hover:bg-purple-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
          >
            {isGenerating ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                {t(lang, 'generatingQuiz')}
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {t(lang, 'generateQuiz')}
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

        {!isGenerating && (
          <div className="p-8 bg-gray-50 rounded-xl border border-dashed border-gray-200 text-center text-gray-400">
            Click &quot;{t(lang, 'generateQuiz')}&quot; to create interactive questions for this chapter.
          </div>
        )}

        {isGenerating && (
          <div className="p-8 bg-purple-50 rounded-xl border border-purple-100 text-center">
            <div className="w-10 h-10 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-purple-700 font-medium">{t(lang, 'generatingQuiz')}</p>
            <p className="text-sm text-purple-400 mt-1">Analyzing chapter content...</p>
          </div>
        )}
      </div>
    );
  }

  const currentQuestion = quiz.questions[currentIndex];
  const currentResult = results.find((r) => r.questionId === currentQuestion?.id);

  return (
    <div className="space-y-4" style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800">{t(lang, 'quiz')}</h3>
        <button
          onClick={generate}
          disabled={isGenerating}
          className="flex items-center gap-2 px-3 py-1.5 text-purple-600 border border-purple-200 rounded-lg text-sm
            hover:bg-purple-50 disabled:opacity-50 transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          {t(lang, 'generateQuiz')}
        </button>
      </div>

      {/* Score after submission */}
      {submitted && (
        <div className="p-4 bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-xl">
          <div className="text-center">
            <p className="text-2xl font-bold text-purple-700">{score} / {quiz.questions.length}</p>
            <p className="text-sm text-gray-600 mt-1">{t(lang, 'score')}</p>
            <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-purple-500 rounded-full transition-all"
                style={{ width: `${(score / quiz.questions.length) * 100}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Current question */}
      {currentQuestion && (
        <QuestionCard
          question={currentQuestion}
          index={currentIndex}
          total={quiz.questions.length}
          currentAnswer={answers[currentQuestion.id] ?? ''}
          result={currentResult}
          onAnswer={(answer) => handleAnswer(currentQuestion.id, answer)}
          submitted={submitted}
          lang={lang}
        />
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          disabled={currentIndex === 0}
          className="flex items-center gap-1.5 px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600
            hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <svg className={`w-4 h-4 ${lang === 'ar' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          {t(lang, 'prevQuestion')}
        </button>

        <div className="flex gap-1.5">
          {quiz.questions.map((q, i) => (
            <button
              key={q.id}
              onClick={() => setCurrentIndex(i)}
              className={`w-7 h-7 rounded-full text-xs font-medium transition-colors
                ${i === currentIndex ? 'bg-purple-600 text-white' : ''}
                ${submitted && results.find((r) => r.questionId === q.id)?.isCorrect ? 'bg-green-100 text-green-700 border border-green-300' : ''}
                ${submitted && results.find((r) => r.questionId === q.id) && !results.find((r) => r.questionId === q.id)?.isCorrect ? 'bg-red-100 text-red-700 border border-red-300' : ''}
                ${!submitted && i !== currentIndex ? 'bg-gray-100 text-gray-500 hover:bg-gray-200' : ''}
                ${answers[q.id] && !submitted && i !== currentIndex ? 'bg-blue-100 text-blue-600 border border-blue-300' : ''}
              `}
            >
              {i + 1}
            </button>
          ))}
        </div>

        {currentIndex < quiz.questions.length - 1 ? (
          <button
            onClick={() => setCurrentIndex((i) => Math.min(quiz.questions.length - 1, i + 1))}
            className="flex items-center gap-1.5 px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600
              hover:bg-gray-50 transition-colors"
          >
            {t(lang, 'nextQuestion')}
            <svg className={`w-4 h-4 ${lang === 'ar' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        ) : !submitted ? (
          <button
            onClick={handleSubmit}
            className="px-5 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
          >
            {t(lang, 'submitAnswer')}
          </button>
        ) : (
          <button
            onClick={() => { setSubmitted(false); setAnswers({}); setResults([]); setCurrentIndex(0); }}
            className="px-4 py-2 bg-purple-100 text-purple-700 rounded-lg text-sm font-medium hover:bg-purple-200 transition-colors"
          >
            {t(lang, 'retakeQuiz')}
          </button>
        )}
      </div>
    </div>
  );
}
