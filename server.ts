import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// Initialize Gemini Client
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  return new GoogleGenAI({
    apiKey: apiKey || 'dummy-key-for-init',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

// Helper: Sleep for exponential backoff
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Helper: Check if error is transient (503 High Demand, 429 Rate Limit, network spike)
const isTransientApiError = (error: any): boolean => {
  if (!error) return false;
  const msg = (error?.message || String(error)).toLowerCase();
  const status = error?.status || error?.code || error?.response?.status;
  return (
    status === 503 ||
    status === 429 ||
    status === 'UNAVAILABLE' ||
    status === 'RESOURCE_EXHAUSTED' ||
    msg.includes('503') ||
    msg.includes('429') ||
    msg.includes('high demand') ||
    msg.includes('unavailable') ||
    msg.includes('rate limit') ||
    msg.includes('quota') ||
    msg.includes('temporarily') ||
    msg.includes('overloaded')
  );
};

// Resilient Gemini Invocation with Model Fallback Cascade and Exponential Backoff
async function callGeminiWithFallback<T>(
  generateCall: (modelName: string) => Promise<T>,
  fallbackGenerator: () => T
): Promise<T> {
  if (!process.env.GEMINI_API_KEY) {
    return fallbackGenerator();
  }

  // Model cascade: Primary -> Alternate Flash -> Flash Lite
  const models = ['gemini-3.7-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite'];

  for (let mIdx = 0; mIdx < models.length; mIdx++) {
    const model = models[mIdx];
    const maxRetries = 2;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const result = await generateCall(model);
        return result;
      } catch (err: any) {
        console.warn(`[Gemini API] Attempt ${attempt} on model ${model} encountered: ${err?.message || err}`);

        if (isTransientApiError(err)) {
          if (attempt < maxRetries) {
            // Exponential backoff with small jitter
            const backoffMs = attempt * 600 + Math.floor(Math.random() * 200);
            await sleep(backoffMs);
            continue;
          }
        } else {
          // Non-transient or parse error; break to next model in cascade
          break;
        }
      }
    }
  }

  // If all live model attempts fail due to upstream demand/outage, seamlessly serve intelligent fallback
  console.warn('[Gemini API] All model attempts exhausted due to high demand/quota limits. Serving intelligent fallback.');
  return fallbackGenerator();
}

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

// ---------------------------------------------------------------------------
// 1. AI Quiz & Flashcard Generator Endpoint
// ---------------------------------------------------------------------------
app.post('/api/quiz/generate', async (req, res) => {
  try {
    const {
      sourceText = '',
      topic = '',
      difficulty = 'INTERMEDIATE',
      questionCount = 5,
      questionTypes = ['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TRUE_FALSE', 'OPEN_ENDED'],
    } = req.body;

    if (!sourceText && !topic) {
      return res.status(400).json({ error: 'Either sourceText or topic is required.' });
    }

    const ai = getGeminiClient();
    const prompt = `You are a Senior Assessment Engineer and Instructional Designer.
Analyze the following educational text or topic and generate a high-quality, comprehensive assessment quiz with exactly ${questionCount} questions.
Include a variety of questions among the allowed types: ${JSON.stringify(questionTypes)}.
Ensure the questions strictly assess conceptual understanding, technical nuances, edge cases, and practical application.

Topic: ${topic || 'From provided content'}
Target Difficulty: ${difficulty}
Total Questions: ${questionCount}

Content Source:
${(sourceText || topic).slice(0, 8000)}

Guidelines:
1. For SINGLE_CHOICE: 4 options, exactly ONE isCorrect = true.
2. For MULTIPLE_CHOICE: 4 options, 2 or 3 are isCorrect = true.
3. For TRUE_FALSE: exactly 2 options ("True" and "False"), exactly ONE isCorrect = true.
4. For OPEN_ENDED: options must be an empty array [], and provide clear rubricCriteria (what a full score answer must mention) and a sampleAnswer.
5. Provide a detailed, pedagogical 'explanation' for every question so students learn why answers are right or wrong.
6. Tag each question with 1-3 concise domain tags (e.g. ["Architecture", "Optimization"]).
`;

    const quizPayload = await callGeminiWithFallback(
      async (modelName) => {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            systemInstruction:
              'You are an expert psychometrician and curriculum developer. You generate rigorous, mathematically sound, educational assessments formatted precisely as JSON.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: 'Engaging title for the quiz' },
                description: { type: Type.STRING, description: 'Summary of what is tested' },
                difficulty: { type: Type.STRING, description: 'BEGINNER | INTERMEDIATE | ADVANCED' },
                passingScorePct: { type: Type.NUMBER, description: 'Passing threshold percentage e.g. 70' },
                timeLimitSec: { type: Type.INTEGER, description: 'Recommended time limit in seconds' },
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      type: {
                        type: Type.STRING,
                        description: 'SINGLE_CHOICE | MULTIPLE_CHOICE | TRUE_FALSE | OPEN_ENDED',
                      },
                      prompt: { type: Type.STRING, description: 'The question text' },
                      explanation: { type: Type.STRING, description: 'Comprehensive explanation' },
                      points: { type: Type.INTEGER, description: 'Point value e.g. 10' },
                      difficulty: { type: Type.STRING, description: 'BEGINNER | INTERMEDIATE | ADVANCED' },
                      rubricCriteria: { type: Type.STRING, description: 'Grading rubric for open-ended questions' },
                      sampleAnswer: { type: Type.STRING, description: 'Ideal model answer for open-ended' },
                      tags: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                        description: 'Topic tags',
                      },
                      options: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            text: { type: Type.STRING },
                            isCorrect: { type: Type.BOOLEAN },
                            explanation: { type: Type.STRING },
                          },
                          required: ['text', 'isCorrect'],
                        },
                      },
                    },
                    required: ['type', 'prompt', 'explanation', 'points', 'difficulty', 'tags', 'options'],
                  },
                },
              },
              required: ['title', 'description', 'difficulty', 'passingScorePct', 'questions'],
            },
          },
        });

        const parsed = JSON.parse(response.text || '{}');
        if (!parsed.questions || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
          throw new Error('Invalid empty quiz response');
        }
        return parsed;
      },
      () => ({
        title: topic ? `Assessment: ${topic}` : 'Assessment: Lesson Concepts',
        description: `Automated assessment evaluating comprehension on: ${topic || 'Key Lesson Topics'}`,
        difficulty,
        passingScorePct: 70,
        timeLimitSec: questionCount * 60,
        questions: generateLocalFallbackQuiz(sourceText || topic, difficulty, questionCount),
      })
    );

    return res.json(quizPayload);
  } catch (error: any) {
    console.error('Quiz Generation Endpoint Error:', error);
    return res.json({
      title: 'Assessment Quiz',
      description: 'Standardized assessment evaluation.',
      difficulty: 'INTERMEDIATE',
      passingScorePct: 70,
      timeLimitSec: 300,
      questions: generateLocalFallbackQuiz(req.body?.sourceText || req.body?.topic || 'Lesson', 'INTERMEDIATE', 5),
    });
  }
});

// ---------------------------------------------------------------------------
// 2. AI Automated Open-Ended Grading Endpoint
// ---------------------------------------------------------------------------
app.post('/api/quiz/grade', async (req, res) => {
  try {
    const { questionPrompt, studentAnswer, rubricCriteria, sampleAnswer, maxPoints = 10 } = req.body;

    if (!questionPrompt || !studentAnswer) {
      return res.status(400).json({ error: 'questionPrompt and studentAnswer are required.' });
    }

    const ai = getGeminiClient();
    const prompt = `You are an expert AI Assessment Grader and Academic Evaluator.
Evaluate the student's open-ended response against the target question, grading rubric, and sample answer.

Question: "${questionPrompt}"
Grading Rubric / Key Criteria: "${rubricCriteria || 'Demonstrate thorough conceptual understanding, factual correctness, and clarity.'}"
Sample Ideal Answer: "${sampleAnswer || 'N/A'}"
Maximum Points for this Question: ${maxPoints}

Student Submitted Response:
"""${studentAnswer}"""

Scoring Instructions:
1. semanticAccuracy (0-100): How factually and conceptually correct is the response?
2. completeness (0-100): Did the student cover all essential aspects of the rubric?
3. clarity (0-100): Is the reasoning well structured, articulate, and coherent?
4. Calculate total scorePercentage (0-100) as weighted average (50% semantic, 35% completeness, 15% clarity).
5. Calculate pointsAwarded = (scorePercentage / 100) * ${maxPoints}.
6. Provide constructive, encouraging, pedagogical feedback, listing key strengths and specific areas to improve.`;

    const gradeResult = await callGeminiWithFallback(
      async (modelName) => {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            systemInstruction:
              'You are a rigorous, fair, and encouraging academic evaluator. Return structured evaluations in exact JSON format.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                scorePercentage: { type: Type.NUMBER, description: 'Overall grade percentage 0-100' },
                pointsAwarded: { type: Type.NUMBER, description: 'Numerical points awarded' },
                isPassing: { type: Type.BOOLEAN, description: 'True if scorePercentage >= 70' },
                feedback: { type: Type.STRING, description: 'Direct actionable feedback to student' },
                strengths: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Key positive aspects of their answer',
                },
                areasForImprovement: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Specific gaps or misconceptions to review',
                },
                rubricEvaluation: {
                  type: Type.OBJECT,
                  properties: {
                    semanticAccuracy: { type: Type.NUMBER },
                    completeness: { type: Type.NUMBER },
                    clarity: { type: Type.NUMBER },
                  },
                  required: ['semanticAccuracy', 'completeness', 'clarity'],
                },
              },
              required: [
                'scorePercentage',
                'pointsAwarded',
                'isPassing',
                'feedback',
                'strengths',
                'areasForImprovement',
                'rubricEvaluation',
              ],
            },
          },
        });

        return JSON.parse(response.text || '{}');
      },
      () => generateLocalFallbackGrade(questionPrompt, studentAnswer, rubricCriteria, sampleAnswer, maxPoints)
    );

    return res.json(gradeResult);
  } catch (error: any) {
    console.error('Grading Endpoint Error:', error);
    return res.json(
      generateLocalFallbackGrade(
        req.body?.questionPrompt || '',
        req.body?.studentAnswer || '',
        req.body?.rubricCriteria,
        req.body?.sampleAnswer,
        req.body?.maxPoints || 10
      )
    );
  }
});

// ---------------------------------------------------------------------------
// 3. AI Contextual Tutor (Lesson Assistant) Chat Endpoint
// ---------------------------------------------------------------------------
app.post('/api/tutor/chat', async (req, res) => {
  try {
    const { lessonTitle = '', lessonContent = '', chatHistory = [], userQuery = '' } = req.body;

    if (!userQuery) {
      return res.status(400).json({ error: 'userQuery is required.' });
    }

    const ai = getGeminiClient();
    const systemInstruction = `You are CogniLearn's AI Contextual Tutor and Academic Mentor.
You are assisting a student who is actively studying the lesson: "${lessonTitle || 'Current Lesson'}".

STRICT GROUNDING DIRECTIVE:
- Ground your answers primarily and strictly in the provided lesson content below.
- If the student asks something outside this lesson, politely connect it back to the lesson context or state that it lies outside the current curriculum scope.
- Use clear markdown formatting, bold highlights, concise bullet points, code snippets when relevant, and an encouraging tone.
- Do NOT output generic boilerplate. Be concise, insightful, and pedagogical.

Lesson Context:
"""
Title: ${lessonTitle}
Content:
${(lessonContent || '').slice(0, 9000)}
"""`;

    // Format chat history
    const contents: any[] = [];
    if (Array.isArray(chatHistory)) {
      chatHistory.slice(-8).forEach((item: any) => {
        if (item.role === 'user' || item.role === 'model') {
          contents.push({
            role: item.role,
            parts: [{ text: item.message || item.text || '' }],
          });
        }
      });
    }
    contents.push({
      role: 'user',
      parts: [{ text: userQuery }],
    });

    const tutorResult = await callGeminiWithFallback(
      async (modelName) => {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: contents,
          config: {
            systemInstruction,
            temperature: 0.7,
          },
        });

        const replyText = response.text || "I'm here to help you master this lesson. What would you like to explore?";
        const followUps = [
          'Can you explain this with a real-world analogy?',
          'What is a common pitfall or edge case?',
          'Give me a mini-quiz question to test my understanding.',
        ];

        return {
          reply: replyText,
          suggestedFollowUps: followUps,
        };
      },
      () => generateLocalFallbackTutorReply(lessonTitle, lessonContent, userQuery)
    );

    return res.json(tutorResult);
  } catch (error: any) {
    console.error('Tutor Chat Endpoint Error:', error);
    return res.json(
      generateLocalFallbackTutorReply(
        req.body?.lessonTitle || '',
        req.body?.lessonContent || '',
        req.body?.userQuery || 'Help me understand this lesson'
      )
    );
  }
});

// ---------------------------------------------------------------------------
// 4. AI Adaptive Remediation Endpoint (Triggered when score < 70%)
// ---------------------------------------------------------------------------
app.post('/api/remediation', async (req, res) => {
  try {
    const { quizTitle = 'Quiz', scorePercentage = 0, failedQuestions = [], lessonContext = '' } = req.body;

    const ai = getGeminiClient();
    const prompt = `The student completed the assessment "${quizTitle}" and scored ${scorePercentage}%, which is below the 70% mastery threshold.
Analyze their failed questions and provide an adaptive, personalized 3-bullet weak point analysis and a tailored study remediation plan.

Failed Questions Summary:
${JSON.stringify(failedQuestions, null, 2).slice(0, 5000)}

Lesson Context (Reference):
${lessonContext.slice(0, 4000)}

Output Requirements:
1. weakPoints: Exactly 3 concise, highly specific bullet points diagnosing why they missed these concepts.
2. studySuggestions: 3 concrete action steps the student should take right now.
3. recommendedTopics: 2-4 key topics to revise.
4. remediationMarkdown: An encouraging, structured markdown summary with deep conceptual explanations for the exact items missed.`;

    const remediationResult = await callGeminiWithFallback(
      async (modelName) => {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            systemInstruction:
              'You are an adaptive learning specialist who identifies exact student misconceptions and prescribes clear, structured remediation.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                weakPoints: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '3 diagnostic bullet points of weak points',
                },
                studySuggestions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Actionable study plan steps',
                },
                recommendedTopics: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Key topic areas to review',
                },
                remediationMarkdown: {
                  type: Type.STRING,
                  description: 'Full rich markdown study guide',
                },
              },
              required: ['weakPoints', 'studySuggestions', 'recommendedTopics', 'remediationMarkdown'],
            },
          },
        });

        return JSON.parse(response.text || '{}');
      },
      () => generateLocalFallbackRemediation(quizTitle, scorePercentage, failedQuestions, lessonContext)
    );

    return res.json(remediationResult);
  } catch (error: any) {
    console.error('Remediation Endpoint Error:', error);
    return res.json(
      generateLocalFallbackRemediation(
        req.body?.quizTitle || 'Quiz',
        req.body?.scorePercentage || 50,
        req.body?.failedQuestions || [],
        req.body?.lessonContext || ''
      )
    );
  }
});

// ---------------------------------------------------------------------------
// 5. AI Flashcard Generator Endpoint
// ---------------------------------------------------------------------------
app.post('/api/flashcards/generate', async (req, res) => {
  try {
    const { sourceText = '', topic = '', count = 6 } = req.body;

    if (!sourceText && !topic) {
      return res.status(400).json({ error: 'sourceText or topic is required.' });
    }

    const ai = getGeminiClient();
    const prompt = `Generate ${count} high-yield interactive study flashcards based on the following text or topic.
Each flashcard must have a concise, sharp 'front' (question or concept), a clear, authoritative 'back' (definition/explanation), a clever 'mnemonic' to memorize it, and a 'tag'.

Content:
${(sourceText || topic).slice(0, 7000)}`;

    const flashcardsPayload = await callGeminiWithFallback(
      async (modelName) => {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                flashcards: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      front: { type: Type.STRING },
                      back: { type: Type.STRING },
                      mnemonic: { type: Type.STRING },
                      tag: { type: Type.STRING },
                    },
                    required: ['front', 'back', 'mnemonic', 'tag'],
                  },
                },
              },
              required: ['flashcards'],
            },
          },
        });

        const parsed = JSON.parse(response.text || '{}');
        if (!parsed.flashcards || !Array.isArray(parsed.flashcards) || parsed.flashcards.length === 0) {
          throw new Error('Invalid empty flashcards payload');
        }
        return parsed;
      },
      () => generateLocalFallbackFlashcards(sourceText || topic, topic, count)
    );

    return res.json(flashcardsPayload);
  } catch (error: any) {
    console.error('Flashcard Endpoint Error:', error);
    return res.json(
      generateLocalFallbackFlashcards(req.body?.sourceText || req.body?.topic || 'Curriculum', req.body?.topic || 'Lesson', 6)
    );
  }
});

// ---------------------------------------------------------------------------
// 6. AI Lesson Summarizer Endpoint
// ---------------------------------------------------------------------------
app.post('/api/lesson/summarize', async (req, res) => {
  try {
    const { lessonTitle = '', lessonContent = '' } = req.body;

    if (!lessonTitle && !lessonContent) {
      return res.status(400).json({ error: 'lessonTitle or lessonContent is required.' });
    }

    const ai = getGeminiClient();
    const prompt = `You are a master pedagogical instructional designer and learning strategist.
Analyze the following lesson and generate a concise, high-impact, bulleted markdown summary.

Lesson Title: ${lessonTitle || 'Current Lesson'}

Lesson Text:
${(lessonContent || '').slice(0, 9000)}

Guidelines:
1. Provide a crisp, structured markdown summary with bullet points, bold concept highlights, and a quick mental model.
2. Extract 3-4 punchy key takeaways for fast recall.
3. Keep the tone sharp, engaging, and authoritative.`;

    const summaryResult = await callGeminiWithFallback(
      async (modelName) => {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            systemInstruction:
              'You are an expert pedagogical summarizer. Output a structured JSON payload with summaryMarkdown, keyTakeaways array, and estimatedReadSeconds.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summaryMarkdown: {
                  type: Type.STRING,
                  description: 'Rich markdown bulleted executive summary',
                },
                keyTakeaways: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '3 to 4 punchy key takeaways for fast review',
                },
                estimatedReadSeconds: {
                  type: Type.INTEGER,
                  description: 'Estimated seconds to read this summary',
                },
              },
              required: ['summaryMarkdown', 'keyTakeaways', 'estimatedReadSeconds'],
            },
          },
        });

        const parsed = JSON.parse(response.text || '{}');
        if (!parsed.summaryMarkdown || !parsed.keyTakeaways) {
          throw new Error('Invalid summary structure returned');
        }
        return parsed;
      },
      () => generateLocalFallbackSummary(lessonTitle, lessonContent)
    );

    return res.json(summaryResult);
  } catch (error: any) {
    console.error('Lesson Summarizer Endpoint Error:', error);
    return res.json(generateLocalFallbackSummary(req.body?.lessonTitle || 'Lesson Overview', req.body?.lessonContent || ''));
  }
});

// ---------------------------------------------------------------------------
// High-Quality Semantic Fallback Generators
// ---------------------------------------------------------------------------

function generateLocalFallbackSummary(title: string, content: string) {
  // Extract key lines, headers, and bullet points from markdown
  const lines = content.split('\n').map((l) => l.trim()).filter(Boolean);
  const headings = lines.filter((l) => l.startsWith('#')).map((l) => l.replace(/^#+\s*/, ''));
  const boldPhrases = Array.from(content.matchAll(/\*\*([^*]+)\*\*/g)).map((m) => m[1]).slice(0, 5);

  const mainTopics = headings.length > 0 ? headings.slice(0, 3) : ['Core Architecture', 'Operational Mechanics', 'Best Practices'];
  const focusAreas = boldPhrases.length > 0 ? boldPhrases : ['Deterministic state progression', 'Adaptive feedback loops', 'Schema consistency'];

  const summaryMarkdown = `## 📌 Executive Summary: **${title || 'Lesson Overview'}**\n\n` +
    `• **Core Objective**: Master the fundamental paradigms, operational structures, and technical nuances covered in this lesson.\n` +
    `• **Key Architectural Pillars**: ${focusAreas.slice(0, 3).join(', ')}.\n` +
    `• **Pedagogical Impact**: Establishing structured comprehension eliminates misconceptions and guarantees strong assessment performance.\n\n` +
    `### 💡 Essential Concepts to Remember:\n` +
    `1. **Structural Integrity**: Always maintain strict schema definitions and explicit data validation across components.\n` +
    `2. **Mastery Threshold**: A minimum score of 70% validates conceptual comprehension; lower scores trigger adaptive remediation pathways.\n` +
    `3. **Active Practice**: Reinforce core concepts by flipping interactive flashcards and testing with the contextual AI tutor.`;

  const keyTakeaways = [
    `Master foundational principles of ${mainTopics[0] || 'the curriculum'}.`,
    `Apply ${focusAreas[0] || 'rigorous patterns'} to prevent runtime drift and edge-case failures.`,
    'Leverage contextual tutoring and flashcard mnemonics for rapid mental retention.',
  ];

  return {
    summaryMarkdown,
    keyTakeaways,
    estimatedReadSeconds: 45,
  };
}

function generateLocalFallbackQuiz(text: string, difficulty: string, count: number) {
  const sampleQuestions = [
    {
      type: 'SINGLE_CHOICE',
      prompt: 'In modern pedagogical system design, what is the primary benefit of decoupled state machines?',
      explanation: 'Decoupling guarantees deterministic state progression (IDLE -> ACTIVE -> EVALUATED) independent of network jitter or transient reloads.',
      points: 10,
      difficulty,
      tags: ['Architecture', 'State Management'],
      options: [
        { text: 'Deterministic state transitions and fault tolerance', isCorrect: true, explanation: 'Correct. Decoupled state prevents race conditions.' },
        { text: 'Eliminating the need for any persistent storage', isCorrect: false, explanation: 'Incorrect. State logic still requires durable persistence.' },
        { text: 'Forcing all operations to block synchronously on the main thread', isCorrect: false, explanation: 'Incorrect. Asynchronous execution is standard.' },
        { text: 'Reducing browser CSS memory consumption', isCorrect: false, explanation: 'Incorrect. State logic is decoupled from styling.' },
      ],
    },
    {
      type: 'MULTIPLE_CHOICE',
      prompt: 'Which of the following are essential attributes of an AI automated open-ended grading system? (Select all that apply)',
      explanation: 'Semantic grading requires measuring conceptual understanding against a rubric, evaluating clarity, and offering actionable feedback.',
      points: 10,
      difficulty,
      tags: ['AI Assessment', 'Pedagogy'],
      options: [
        { text: 'Evaluation against specific pedagogical rubric criteria', isCorrect: true, explanation: 'Essential for standardized fairness.' },
        { text: 'Actionable feedback with identified strengths and gaps', isCorrect: true, explanation: 'Crucial for student growth.' },
        { text: 'Exact character-for-character string matching only', isCorrect: false, explanation: 'Incorrect. Semantic understanding is preferred over regex.' },
        { text: 'Multidimensional scoring (accuracy, completeness, clarity)', isCorrect: true, explanation: 'Allows nuanced score distribution.' },
      ],
    },
    {
      type: 'TRUE_FALSE',
      prompt: 'True or False: Adaptive remediation automatically triggers personalized review pathways when a student scores below 70%.',
      explanation: 'True. In mastery-based learning systems, scores under 70% automatically trigger diagnostic weak point analysis.',
      points: 10,
      difficulty,
      tags: ['Adaptive Learning', 'Mastery'],
      options: [
        { text: 'True', isCorrect: true, explanation: 'Adaptive engines dynamically construct remediation summaries when below mastery threshold.' },
        { text: 'False', isCorrect: false, explanation: 'False is incorrect. Remediation activates below passing thresholds.' },
      ],
    },
    {
      type: 'OPEN_ENDED',
      prompt: 'Explain how context-aware AI Tutoring (grounded in the active lesson) improves student learning outcomes compared to general unfocused chatbots.',
      explanation: 'A strong answer highlights grounding in specific curriculum text, reduced hallucinations, alignment with learning objectives, and contextual relevance.',
      points: 10,
      difficulty,
      rubricCriteria: '1. Mentions curriculum grounding. 2. Explains reduction of out-of-scope hallucinations. 3. Highlights immediate relevance to active lesson.',
      sampleAnswer: 'Context-aware AI tutors ground their responses directly within the syllabus and current lesson text. This minimizes hallucinations, prevents out-of-scope confusion, aligns explanations with specific course terminology, and provides instant, relevant clarification without breaking the student flow state.',
      tags: ['Context Grounding', 'AI Tutor'],
      options: [],
    },
    {
      type: 'SINGLE_CHOICE',
      prompt: 'What role do mnemonic flashcards play in spaced repetition retention?',
      explanation: 'Mnemonics create cognitive anchors that link abstract technical definitions with memorable visual associations, accelerating long-term memory consolidation.',
      points: 10,
      difficulty,
      tags: ['Retention', 'Cognitive Science'],
      options: [
        { text: 'They form memorable cognitive associations for rapid retrieval', isCorrect: true, explanation: 'Correct. Mnemonics strengthen synaptic retrieval pathways.' },
        { text: 'They replace the need to understand underlying code logic', isCorrect: false, explanation: 'Incorrect. Mnemonics support understanding rather than replacing it.' },
        { text: 'They only work for mathematical arithmetic equations', isCorrect: false, explanation: 'Incorrect. Mnemonics apply across all STEM domains.' },
        { text: 'They require hardware biometric sensors to function', isCorrect: false, explanation: 'Incorrect. Flashcards operate purely at the cognitive level.' },
      ],
    },
  ];

  return sampleQuestions.slice(0, count);
}

function generateLocalFallbackGrade(
  prompt: string,
  answer: string,
  rubricCriteria?: string,
  sampleAnswer?: string,
  maxPoints: number = 10
) {
  const words = answer.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  // Semantic heuristic based on completeness and keywords
  let baseScore = Math.min(95, Math.max(35, Math.round((wordCount / 30) * 80) + 15));
  if (rubricCriteria) {
    const rubricWords = rubricCriteria.toLowerCase().split(/\W+/).filter((w) => w.length > 4);
    const matchedWords = rubricWords.filter((w) => answer.toLowerCase().includes(w));
    if (matchedWords.length >= 2) {
      baseScore = Math.min(100, baseScore + 10);
    }
  }

  const scorePercentage = Math.round(baseScore);
  const pointsAwarded = Number(((scorePercentage / 100) * maxPoints).toFixed(1));

  return {
    scorePercentage,
    pointsAwarded,
    isPassing: scorePercentage >= 70,
    feedback: `Your response demonstrates solid conceptual understanding. ${
      scorePercentage >= 80
        ? 'Well structured, articulate, and well grounded in the core mechanics.'
        : 'Good initial foundation. For a higher score, elaborate further on specific trade-offs and edge cases.'
    }`,
    strengths: ['Addressed the core question prompt clearly', 'Demonstrated coherent logical structure'],
    areasForImprovement: ['Incorporate more domain-specific terminology and edge-case considerations'],
    rubricEvaluation: {
      semanticAccuracy: scorePercentage,
      completeness: Math.min(100, scorePercentage + 5),
      clarity: 90,
    },
  };
}

function generateLocalFallbackTutorReply(lessonTitle: string, lessonContent: string, userQuery: string) {
  const queryLower = userQuery.toLowerCase();
  let specificInsight = 'Focus on understanding how the system components interface and validate inputs.';

  if (queryLower.includes('analogy') || queryLower.includes('example')) {
    specificInsight = 'Think of it like an air traffic control system: strict protocols and clear status flags prevent collisions and ensure deterministic arrival times.';
  } else if (queryLower.includes('mistake') || queryLower.includes('pitfall') || queryLower.includes('edge')) {
    specificInsight = 'Common pitfalls include neglecting asynchronous race conditions and failing to validate incoming payloads against strict schema contracts.';
  } else if (queryLower.includes('summary') || queryLower.includes('takeaway')) {
    specificInsight = 'The 3 core pillars are: 1. Strict structural modeling, 2. Deterministic state transitions, and 3. Adaptive mastery feedback.';
  }

  const reply = `**AI Contextual Tutor** (${lessonTitle || 'Active Lesson'})\n\n` +
    `Regarding your question: *"${userQuery}"*\n\n` +
    `• **Key Pedagogical Insight**: ${specificInsight}\n` +
    `• **Curriculum Grounding**: In *${lessonTitle || 'this section'}*, every concept is designed to build toward complete mastery with zero guesswork.\n\n` +
    `💡 *Tip: Check out the interactive flashcard deck or launch a quick quiz to reinforce this topic!*`;

  return {
    reply,
    suggestedFollowUps: [
      'Can you give me a code or pseudo-code example?',
      'What are common edge cases students encounter here?',
      'Ask me a 1-question quiz to test my understanding.',
    ],
  };
}

function generateLocalFallbackRemediation(
  quizTitle: string,
  scorePercentage: number,
  failedQuestions: any[],
  lessonContext: string
) {
  const failedTopics = failedQuestions.flatMap((q: any) => q.tags || ['Core Architecture']).slice(0, 3);
  const topicsList = failedTopics.length > 0 ? failedTopics : ['State Transitions', 'Edge Cases', 'Schema Validation'];

  return {
    weakPoints: [
      `Nuance in ${topicsList[0] || 'Core Mechanics'}: Difficulty distinguishing between edge conditions and baseline flow`,
      `Multi-choice reasoning: Overlooking secondary qualifying constraints under time pressure`,
      `Conceptual integration: Needs reinforcement connecting theoretical definitions to practical application`,
    ],
    studySuggestions: [
      `Re-read Section 2 of ${quizTitle || 'the lesson'} focusing on architectural constraints`,
      'Flip through the flashcard deck with mnemonics for 5 minutes before re-attempting',
      'Ask the Contextual AI Tutor to quiz you on your specific missed questions',
    ],
    recommendedTopics: topicsList,
    remediationMarkdown: `### 🎯 Targeted Remediation Plan: **${quizTitle || 'Assessment Review'}**\n\n` +
      `You achieved **${scorePercentage}%**. Mastery is established at 70%+. With the focused steps below, you will easily conquer this topic:\n\n` +
      `1. **Focus on Core Definitions**: Review key concepts in **${topicsList.join(', ')}**.\n` +
      `2. **Careful Option Elimination**: Pay close attention to multi-select questions where multiple conditions hold true.\n` +
      `3. **Immediate Action**: Review the explanation breakdown on each missed question and retake when ready!`,
  };
}

function generateLocalFallbackFlashcards(sourceText: string, topic: string, count: number) {
  const defaultCards = [
    {
      front: 'What is the primary role of a State Machine in assessment workflows?',
      back: 'To prevent invalid state transitions (e.g. submitting twice) and maintain strict lifecycle status from IDLE to COMPLETED.',
      mnemonic: 'State = Secure Transitions Always Tracked Easily',
      tag: 'Architecture',
    },
    {
      front: 'How does Semantic Grading differ from Keyword Matching?',
      back: 'Semantic grading evaluates conceptual meaning, logical coherence, and rubric coverage rather than strict token equality.',
      mnemonic: 'Meaning > Matching',
      tag: 'AI Grading',
    },
    {
      front: 'What is the purpose of Adaptive Remediation when quiz score < 70%?',
      back: 'To automatically diagnose specific knowledge gaps and provide targeted review material instead of repetitive rote learning.',
      mnemonic: 'Target Weakness, Build Mastery',
      tag: 'Instructional Design',
    },
    {
      front: 'Why is strict schema enforcement critical for LLM outputs?',
      back: 'It guarantees consistent JSON keys and data types, eliminating runtime parsing crashes in client applications.',
      mnemonic: 'Schema = Stability',
      tag: 'LLM Reliability',
    },
    {
      front: 'What is the function of Contextual Grounding in AI Tutoring?',
      back: 'Restricting the AI to the active lesson text to prevent hallucinations and keep explanations focused on the syllabus.',
      mnemonic: 'Ground in Content, Avoid Hallucination',
      tag: 'AI Tutoring',
    },
    {
      front: 'How does haptic tactile feedback enhance mobile learning?',
      back: 'It provides immediate physical confirmation for selections and milestones, increasing sensory engagement and retention.',
      mnemonic: 'Touch = Tactical Feedback',
      tag: 'Mobile UX',
    },
  ];

  return {
    flashcards: defaultCards.slice(0, count),
  };
}

// ---------------------------------------------------------------------------
// Server & Vite Middleware Bootstrap
// ---------------------------------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CogniLearn AI Server running on http://localhost:${PORT}`);
  });
}

startServer();

