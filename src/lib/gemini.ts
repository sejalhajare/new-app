// Gemini AI Configuration
// Get your API key from: https://aistudio.google.com

import { GoogleGenerativeAI } from '@google/generative-ai';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';

const genAI = new GoogleGenerativeAI(API_KEY);

export const geminiModel = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
export const geminiProModel = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });

// ===== Helper: Generic prompt =====
export async function askGemini(prompt: string): Promise<string> {
  try {
    const result = await geminiModel.generateContent(prompt);
    return result.response.text();
  } catch (err) {
    console.error('Gemini error:', err);
    throw new Error('AI service unavailable. Please check your API key.');
  }
}

// ===== Helper: Streaming chat =====
export async function streamGemini(
  history: { role: 'user' | 'model'; parts: { text: string }[] }[],
  newMessage: string,
  onChunk: (chunk: string) => void
): Promise<string> {
  const chat = geminiModel.startChat({ history });
  const result = await chat.sendMessageStream(newMessage);
  let fullText = '';
  for await (const chunk of result.stream) {
    const text = chunk.text();
    fullText += text;
    onChunk(text);
  }
  return fullText;
}

// ===== Note AI Actions =====
export async function summarizeNote(content: string): Promise<string> {
  return askGemini(
    `Summarize this study note concisely with key points as bullet points. Use emojis for visual appeal.\n\n${content}`
  );
}

export async function generateQuestions(content: string): Promise<string> {
  return askGemini(
    `Generate 5 important exam-style questions from this content. Format as numbered list.\n\n${content}`
  );
}

export async function generateMCQs(content: string): Promise<{
  question: string; options: string[]; correct: number; explanation: string;
}[]> {
  const raw = await askGemini(
    `Generate 5 multiple choice questions from this content. Return ONLY valid JSON array:
[{"question":"...","options":["A","B","C","D"],"correct":0,"explanation":"..."}]
Content:\n${content}`
  );
  try {
    const match = raw.match(/\[[\s\S]*\]/);
    return match ? JSON.parse(match[0]) : [];
  } catch { return []; }
}

export async function generateFlashcards(content: string): Promise<{ front: string; back: string }[]> {
  const raw = await askGemini(
    `Generate 8 flashcards from this content. Return ONLY valid JSON array:
[{"front":"term or question","back":"definition or answer"}]
Content:\n${content}`
  );
  try {
    const match = raw.match(/\[[\s\S]*\]/);
    return match ? JSON.parse(match[0]) : [];
  } catch { return []; }
}

export async function explainTopic(topic: string): Promise<string> {
  return askGemini(
    `Explain "${topic}" in simple terms a college student would understand. Use examples, analogies, and bullet points. Be engaging and clear.`
  );
}

export async function translateNote(content: string, language: string): Promise<string> {
  return askGemini(`Translate the following study note to ${language}:\n\n${content}`);
}

export async function generateRevisionSheet(notes: string[]): Promise<string> {
  const combined = notes.join('\n\n---\n\n');
  return askGemini(
    `Create a comprehensive revision sheet from these notes. Include:
- Key concepts (bullet points)
- Important formulas/rules
- Memory tricks
- Quick MCQs (3-4)
Use markdown formatting with headers and emojis.\n\n${combined}`
  );
}

export async function generateMotivationalQuote(): Promise<string> {
  return askGemini(
    `Generate one short, powerful motivational quote for a college student studying. Keep it under 20 words. Return only the quote.`
  );
}

export async function generateStudyRecommendation(
  subjects: string[],
  recentActivity: string
): Promise<string> {
  return askGemini(
    `Based on this student's subjects (${subjects.join(', ')}) and recent activity (${recentActivity}), 
give one specific, actionable study recommendation for today. Keep it under 50 words, friendly and encouraging.`
  );
}

export async function generateStudyPlan(
  subject: string,
  examDate: string,
  topics: string[]
): Promise<string> {
  return askGemini(
    `Create a study plan for ${subject} exam on ${examDate}. Topics: ${topics.join(', ')}.
Format as a day-by-day plan with time allocations. Be practical and motivating.`
  );
}

export async function getAssignmentHelp(assignment: string): Promise<string> {
  return askGemini(
    `Help me with this assignment: ${assignment}
Provide: outline, key points to include, tips for completing it well. Be helpful and educational.`
  );
}

export default genAI;
