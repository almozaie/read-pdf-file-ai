export interface Book {
  id: string;
  title: string;
  fileName: string;
  totalPages: number;
  chapters: Chapter[];
  createdAt: string;
}

export interface Chapter {
  id: string;
  title: string;
  text: string;
  pageStart: number;
  pageEnd: number;
  summary?: string;
  summaryGeneratedAt?: string;
  quiz?: Quiz;
}

export interface Quiz {
  questions: Question[];
  generatedAt: string;
}

export interface Question {
  id: string;
  type: 'multiple-choice' | 'short-answer' | 'true-false';
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation?: string;
}

export interface QuizResult {
  questionId: string;
  userAnswer: string;
  isCorrect: boolean;
}

export interface Settings {
  model: string;
  ollamaUrl: string;
  chunkSize: number;
  language: 'ar' | 'en';
}

export interface OllamaModel {
  name: string;
  modified_at: string;
  size: number;
}

export interface OllamaTagsResponse {
  models: OllamaModel[];
}

export type Lang = 'ar' | 'en';
