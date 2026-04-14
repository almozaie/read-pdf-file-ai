import { OllamaTagsResponse } from '@/types';

export async function streamOllama(
  prompt: string,
  ollamaUrl: string,
  model: string,
  onChunk: (text: string) => void
): Promise<string> {
  const response = await fetch(`${ollamaUrl}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, prompt, stream: true }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Ollama error: ${response.status} ${err}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error('No response body');

  const decoder = new TextDecoder();
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    const lines = chunk.split('\n').filter(Boolean);
    for (const line of lines) {
      try {
        const json = JSON.parse(line);
        if (json.response) {
          fullText += json.response;
          onChunk(json.response);
        }
      } catch {
        // skip malformed lines
      }
    }
  }

  return fullText;
}

export async function callOllama(
  prompt: string,
  ollamaUrl: string,
  model: string
): Promise<string> {
  const response = await fetch(`${ollamaUrl}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, prompt, stream: false }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Ollama error: ${response.status} ${err}`);
  }

  const data = await response.json();
  return data.response as string;
}

export async function fetchOllamaModels(ollamaUrl: string): Promise<OllamaTagsResponse> {
  const response = await fetch(`${ollamaUrl}/api/tags`);
  if (!response.ok) throw new Error('Failed to fetch Ollama models');
  return response.json();
}

export async function checkOllamaConnection(ollamaUrl: string): Promise<boolean> {
  try {
    const response = await fetch(`${ollamaUrl}/api/tags`, { signal: AbortSignal.timeout(5000) });
    return response.ok;
  } catch {
    return false;
  }
}

export function buildSummaryPrompt(text: string, language: 'ar' | 'en'): string {
  const lang = language === 'ar' ? 'Arabic' : 'English';
  return `You are a helpful assistant. Please provide a clear, structured summary of the following text in ${lang}.
Use bullet points and headers to organize the key points. Be comprehensive but concise.

Text to summarize:
${text}

Summary:`;
}

export function buildQuizPrompt(text: string, language: 'ar' | 'en'): string {
  const lang = language === 'ar' ? 'Arabic' : 'English';
  return `You are a quiz generator. Based on the following text, generate a quiz in ${lang} with EXACTLY this format:

Generate:
- 5 multiple-choice questions (4 options each, label them A, B, C, D)
- 3 short-answer questions
- 2 true/false questions

Use this EXACT JSON format (no markdown, no extra text, just valid JSON):
{
  "questions": [
    {
      "id": "1",
      "type": "multiple-choice",
      "question": "Question text here?",
      "options": ["A. Option 1", "B. Option 2", "C. Option 3", "D. Option 4"],
      "correctAnswer": "A. Option 1",
      "explanation": "Brief explanation"
    },
    {
      "id": "6",
      "type": "short-answer",
      "question": "Question text here?",
      "correctAnswer": "Expected answer",
      "explanation": "Brief explanation"
    },
    {
      "id": "9",
      "type": "true-false",
      "question": "Statement here.",
      "options": ["True", "False"],
      "correctAnswer": "True",
      "explanation": "Brief explanation"
    }
  ]
}

Text to generate quiz from:
${text}

JSON:`;
}

export function truncateText(text: string, maxTokens: number = 4000): string {
  // Rough estimate: 1 token ≈ 4 characters
  const maxChars = maxTokens * 4;
  if (text.length <= maxChars) return text;
  return text.substring(0, maxChars) + '\n[Text truncated for processing...]';
}
