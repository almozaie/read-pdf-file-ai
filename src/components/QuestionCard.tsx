'use client';

import { Question, QuizResult } from '@/types';
import { Lang, t } from '@/lib/i18n';

interface Props {
  question: Question;
  index: number;
  total: number;
  currentAnswer: string;
  result?: QuizResult;
  onAnswer: (answer: string) => void;
  submitted: boolean;
  lang: Lang;
}

export default function QuestionCard({ question, index, total, currentAnswer, result, onAnswer, submitted, lang }: Props) {
  const isRTL = lang === 'ar';
  const userAnswer = submitted ? (result?.userAnswer ?? '') : currentAnswer;
  const isCorrect = result?.isCorrect;

  return (
    <div className={`bg-white rounded-2xl border border-gray-200 p-6 shadow-sm`}
      style={{ direction: isRTL ? 'rtl' : 'ltr' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
          {question.type === 'multiple-choice' ? t(lang, 'multipleChoice')
            : question.type === 'short-answer' ? t(lang, 'shortAnswer')
            : t(lang, 'trueFalse')}
        </span>
        <span className="text-xs text-gray-400">{index + 1} / {total}</span>
      </div>

      {/* Question */}
      <p className="text-base font-medium text-gray-800 mb-5 leading-relaxed">
        {question.question}
      </p>

      {/* Answers */}
      {question.type === 'multiple-choice' && question.options && (
        <div className="space-y-2">
          {question.options.map((opt) => {
            let optClass = 'border-gray-200 hover:border-blue-400 hover:bg-blue-50 cursor-pointer';
            if (submitted) {
              if (opt === question.correctAnswer) optClass = 'border-green-400 bg-green-50 text-green-800';
              else if (opt === userAnswer && !isCorrect) optClass = 'border-red-300 bg-red-50 text-red-700';
              else optClass = 'border-gray-100 text-gray-400';
            } else if (opt === userAnswer) {
              optClass = 'border-blue-500 bg-blue-50 text-blue-700';
            }

            return (
              <button
                key={opt}
                onClick={() => !submitted && onAnswer(opt)}
                disabled={submitted}
                className={`w-full text-left px-4 py-3 rounded-xl border-2 text-sm transition-all ${optClass}`}
                style={{ textAlign: isRTL ? 'right' : 'left' }}
              >
                {opt}
              </button>
            );
          })}
        </div>
      )}

      {question.type === 'true-false' && (
        <div className="flex gap-3">
          {['True', 'False'].map((opt) => {
            const displayOpt = opt === 'True' ? t(lang, 'trueLabel') : t(lang, 'falseLabel');
            let optClass = 'border-gray-200 hover:border-blue-400 cursor-pointer flex-1';
            if (submitted) {
              if (opt === question.correctAnswer) optClass = 'border-green-400 bg-green-50 text-green-800 flex-1';
              else if (opt === userAnswer && !isCorrect) optClass = 'border-red-300 bg-red-50 text-red-700 flex-1';
              else optClass = 'border-gray-100 text-gray-400 flex-1';
            } else if (opt === userAnswer) {
              optClass = 'border-blue-500 bg-blue-50 text-blue-700 flex-1';
            }

            return (
              <button
                key={opt}
                onClick={() => !submitted && onAnswer(opt)}
                disabled={submitted}
                className={`px-4 py-3 rounded-xl border-2 text-sm font-medium text-center transition-all ${optClass}`}
              >
                {displayOpt}
              </button>
            );
          })}
        </div>
      )}

      {question.type === 'short-answer' && (
        <div>
          {submitted ? (
            <div className="space-y-2">
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                <p className="text-xs text-gray-500 mb-1">{t(lang, 'yourAnswer')}:</p>
                <p className="text-sm">{userAnswer || <em className="text-gray-400">—</em>}</p>
              </div>
              <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                <p className="text-xs text-green-600 mb-1">{t(lang, 'correctAnswer')}:</p>
                <p className="text-sm text-green-800">{question.correctAnswer}</p>
              </div>
            </div>
          ) : (
            <textarea
              value={userAnswer}
              onChange={(e) => onAnswer(e.target.value)}
              placeholder={t(lang, 'typeAnswer')}
              rows={3}
              className="w-full p-3 border-2 border-gray-200 rounded-xl text-sm resize-none focus:outline-none focus:border-blue-400 transition-colors"
              style={{ direction: isRTL ? 'rtl' : 'ltr' }}
            />
          )}
        </div>
      )}

      {/* Feedback after submission */}
      {submitted && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          <div className={`flex items-center gap-2 text-sm font-medium mb-2
            ${isCorrect ? 'text-green-600' : 'text-red-600'}`}>
            {isCorrect ? (
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            )}
            {isCorrect ? t(lang, 'correct') : t(lang, 'incorrect')}
          </div>
          {question.explanation && (
            <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">
              <span className="font-medium text-gray-700">{t(lang, 'explanation')}: </span>
              {question.explanation}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
