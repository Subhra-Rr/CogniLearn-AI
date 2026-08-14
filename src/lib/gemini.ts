import {
  AIGeneratedQuizPayload,
  AIOpenEndedEvaluationResult,
  Difficulty,
  Flashcard,
  RemediationPlan,
} from '../types';

export interface GenerateQuizParams {
  sourceText?: string;
  topic?: string;
  difficulty?: Difficulty;
  questionCount?: number;
  questionTypes?: string[];
}

/**
 * Generates structured assessments using Gemini API
 */
export async function generateQuizFromText(params: GenerateQuizParams): Promise<AIGeneratedQuizPayload> {
  const res = await fetch('/api/quiz/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to generate quiz');
  }

  return res.json();
}

/**
 * Evaluates an open-ended student response against rubric criteria
 */
export async function evaluateOpenEndedAnswer(
  questionPrompt: string,
  studentAnswer: string,
  rubricCriteria?: string,
  sampleAnswer?: string,
  maxPoints: number = 10
): Promise<AIOpenEndedEvaluationResult> {
  const res = await fetch('/api/quiz/grade', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      questionPrompt,
      studentAnswer,
      rubricCriteria,
      sampleAnswer,
      maxPoints,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to evaluate answer');
  }

  return res.json();
}

/**
 * Sends a message to the Contextual AI Lesson Tutor grounded strictly in the lesson
 */
export async function askTutor(
  lessonTitle: string,
  lessonContent: string,
  chatHistory: Array<{ role: string; message: string }>,
  userQuery: string
): Promise<{ reply: string; suggestedFollowUps: string[] }> {
  const res = await fetch('/api/tutor/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      lessonTitle,
      lessonContent,
      chatHistory,
      userQuery,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to communicate with AI Tutor');
  }

  return res.json();
}

/**
 * Generates an adaptive remediation plan if score < 70%
 */
export async function generateRemediationPlan(
  quizTitle: string,
  scorePercentage: number,
  failedQuestions: any[],
  lessonContext: string
): Promise<RemediationPlan> {
  const res = await fetch('/api/remediation', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      quizTitle,
      scorePercentage,
      failedQuestions,
      lessonContext,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to generate remediation plan');
  }

  return res.json();
}

/**
 * Generates interactive flashcards with mnemonics
 */
export async function generateFlashcardsFromLesson(
  sourceText: string,
  topic: string,
  count: number = 6
): Promise<{ flashcards: Flashcard[] }> {
  const res = await fetch('/api/flashcards/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sourceText, topic, count }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to generate flashcards');
  }

  return res.json();
}

/**
 * Summarizes the active lesson using Gemini AI
 */
export async function summarizeLesson(
  lessonTitle: string,
  lessonContent: string
): Promise<{ summaryMarkdown: string; keyTakeaways: string[]; estimatedReadSeconds: number }> {
  const res = await fetch('/api/lesson/summarize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lessonTitle, lessonContent }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to summarize lesson');
  }

  return res.json();
}

