import { Course } from '../types';

export const INITIAL_COURSES: Course[] = [
  {
    id: 'course-ai-arch-101',
    title: 'Full-Stack AI Architecture & Assessment Engineering',
    slug: 'ai-architecture-and-assessments',
    description:
      'Master the engineering of production AI-native applications: structured schema output, deterministic state machines, semantic grading, and adaptive pedagogical loops.',
    category: 'AI Engineering & Pedagogy',
    difficulty: 'INTERMEDIATE',
    instructorName: 'Dr. Elena Vance, Lead AI Architect',
    thumbnail: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80',
    enrolledStudentsCount: 1420,
    modules: [
      {
        id: 'mod-1',
        title: 'Module 1: Structured AI Integration & Schema Contracts',
        description: 'Enforcing deterministic outputs with Google GenAI SDK and responseSchema.',
        order: 1,
        courseId: 'course-ai-arch-101',
        lessons: [
          {
            id: 'les-1-1',
            moduleId: 'mod-1',
            title: 'Lesson 1.1: Structured JSON Schemas with Type Enums',
            slug: 'structured-json-schemas',
            order: 1,
            estimatedMinutes: 15,
            videoUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
            summary:
              'Learn how to leverage Type.OBJECT, Type.ARRAY, and strict schema validation in the @google/genai SDK to eliminate parsing failures.',
            contentMarkdown: `# Structured JSON Outputs in Production AI Applications

When building AI-native educational applications, **unstructured natural language is brittle**. If you ask an LLM to "return a list of 5 quiz questions in JSON format", minor variations like markdown backticks (\`\`\`json), trailing commas, or unexpected keys will break your backend parser.

## The Solution: Strict Schema Declaration

Using the modern \`@google/genai\` SDK, you define a **\`responseSchema\`** utilizing the built-in \`Type\` enum. The model is constrained at the token-sampling level to adhere strictly to the declared specification.

\`\`\`typescript
import { GoogleGenAI, Type } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const response = await ai.models.generateContent({
  model: 'gemini-3.7-flash',
  contents: 'Generate 3 high-yield assessment questions on Neural Networks',
  config: {
    responseMimeType: 'application/json',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        quizTitle: { type: Type.STRING },
        questions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              prompt: { type: Type.STRING },
              type: { type: Type.STRING },
              points: { type: Type.INTEGER },
              options: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    text: { type: Type.STRING },
                    isCorrect: { type: Type.BOOLEAN }
                  },
                  required: ['text', 'isCorrect']
                }
              }
            },
            required: ['prompt', 'type', 'points', 'options']
          }
        }
      },
      required: ['quizTitle', 'questions']
    }
  }
});
\`\`\`

---

## Key Architectural Principles

1. **Deterministic Guarantees**: \`responseMimeType: "application/json"\` ensures that \`JSON.parse(response.text)\` succeeds 100% of the time.
2. **Type Safety**: Use the \`Type\` enum exported directly by \`@google/genai\`. Never use deprecated \`SchemaType\`.
3. **Property Requirements**: Explicitly list \`required\` properties on all \`Type.OBJECT\` definitions to prevent optional fields from being omitted.
4. **Performance & Thinking Level**: For fast generation tasks, use \`gemini-3.7-flash\` with optimized response constraints.

> **Pro Tip for Assessors**: Always provide sample rubric criteria when generating open-ended questions so downstream automated grading engines have an objective target key.
`,
            flashcards: [
              {
                id: 'fc-1',
                front: 'What config parameter guarantees JSON output in @google/genai?',
                back: 'responseMimeType: "application/json" paired with a valid responseSchema.',
                mnemonic: 'Mime + Schema = Clean JSON',
                tag: 'SDK Specs',
                isMastered: true,
                reviewCount: 3,
              },
              {
                id: 'fc-2',
                front: 'Why should you avoid string regex parsing on raw LLM outputs?',
                back: 'Because formatting drift and conversational preamble cause unpredictable runtime exceptions in production.',
                mnemonic: 'Never regex what a schema can enforce',
                tag: 'Best Practice',
                isMastered: false,
                reviewCount: 1,
              },
              {
                id: 'fc-3',
                front: 'Which Enum in @google/genai defines schema primitives?',
                back: 'The Type enum (e.g., Type.OBJECT, Type.ARRAY, Type.STRING, Type.BOOLEAN, Type.INTEGER).',
                mnemonic: 'Type is the only one true enum',
                tag: 'TypeScript',
                isMastered: false,
                reviewCount: 0,
              },
            ],
            quizzes: [
              {
                id: 'quiz-1-1',
                title: 'Check Your Knowledge: Schema Validation & Gemini SDK',
                description: 'Verify your understanding of structured outputs, Type enums, and API best practices.',
                passingScorePct: 70,
                timeLimitSec: 300,
                difficulty: 'INTERMEDIATE',
                isAIGenerated: true,
                questions: [
                  {
                    id: 'q1',
                    order: 1,
                    type: 'SINGLE_CHOICE',
                    prompt: 'Which configuration property is REQUIRED when providing a responseSchema to @google/genai?',
                    points: 10,
                    difficulty: 'BEGINNER',
                    tags: ['SDK', 'Schema'],
                    explanation: 'responseMimeType must be set to "application/json" whenever a responseSchema is configured to enforce structured token generation.',
                    options: [
                      { id: 'opt-1', text: 'responseMimeType: "application/json"', isCorrect: true, explanation: 'Correct! This instructs the sampler to output valid JSON conforming to the schema.', order: 1 },
                      { id: 'opt-2', text: 'mode: "strict_json"', isCorrect: false, explanation: 'Incorrect. There is no mode parameter in @google/genai.', order: 2 },
                      { id: 'opt-3', text: 'parseWithZod: true', isCorrect: false, explanation: 'Incorrect. Schema validation is native to the Gemini engine.', order: 3 },
                      { id: 'opt-4', text: 'returnRawBuffer: false', isCorrect: false, explanation: 'Incorrect. This is not an SDK parameter.', order: 4 },
                    ],
                  },
                  {
                    id: 'q2',
                    order: 2,
                    type: 'MULTIPLE_CHOICE',
                    prompt: 'Which of the following are valid Type enum values exported by @google/genai? (Select all that apply)',
                    points: 10,
                    difficulty: 'INTERMEDIATE',
                    tags: ['TypeScript', 'Types'],
                    explanation: 'Type.OBJECT, Type.ARRAY, Type.STRING, Type.BOOLEAN, Type.INTEGER, and Type.NUMBER are valid Type enum values.',
                    options: [
                      { id: 'opt-21', text: 'Type.OBJECT', isCorrect: true, explanation: 'Valid. Represents nested JSON objects.', order: 1 },
                      { id: 'opt-22', text: 'Type.ARRAY', isCorrect: true, explanation: 'Valid. Represents JSON lists.', order: 2 },
                      { id: 'opt-23', text: 'SchemaType.MAP', isCorrect: false, explanation: 'Incorrect. SchemaType is deprecated.', order: 3 },
                      { id: 'opt-24', text: 'Type.INTEGER', isCorrect: true, explanation: 'Valid. Represents integer numbers.', order: 4 },
                    ],
                  },
                  {
                    id: 'q3',
                    order: 3,
                    type: 'TRUE_FALSE',
                    prompt: 'True or False: Gemini API calls should be made directly from client-side browser components with window.aistudio helper methods.',
                    points: 10,
                    difficulty: 'BEGINNER',
                    tags: ['Security', 'Architecture'],
                    explanation: 'False. All Gemini API calls MUST be made from server-side code (e.g. Express API routes) to keep API credentials secure and protected from client tampering.',
                    options: [
                      { id: 'opt-31', text: 'True', isCorrect: false, explanation: 'Incorrect. Browser-side API key exposure is a major security vulnerability.', order: 1 },
                      { id: 'opt-32', text: 'False', isCorrect: true, explanation: 'Correct! Server-side proxies ensure secret safety and robust error handling.', order: 2 },
                    ],
                  },
                  {
                    id: 'q4',
                    order: 4,
                    type: 'OPEN_ENDED',
                    prompt: 'Explain the primary advantage of combining structured JSON schema generation with an automated assessment engine in e-learning platforms.',
                    points: 10,
                    difficulty: 'ADVANCED',
                    tags: ['System Design', 'AI Assessment'],
                    rubricCriteria: '1. Explains deterministic parsing without regex failure. 2. Discusses structured storage of questions, options, and rubrics. 3. Mentions automated evaluation and consistent student grading.',
                    sampleAnswer: 'Structured JSON schema generation allows assessment engines to reliably generate multi-format questions (MCQ, True/False, open-ended) that map directly to database models without runtime formatting drift. It guarantees that fields like options, point values, pedagogical explanations, and rubrics are always present, enabling instant rendering in the interactive player and seamless automated semantic evaluation.',
                    explanation: 'A strong answer connects SDK schema determinism to database storage and student assessment reliability.',
                    options: [],
                  },
                ],
              },
            ],
          },
          {
            id: 'les-1-2',
            moduleId: 'mod-1',
            title: 'Lesson 1.2: Context-Aware Lesson Tutoring & Grounding',
            slug: 'context-aware-tutoring',
            order: 2,
            estimatedMinutes: 20,
            summary:
              'Design contextual AI chatbots strictly bounded by active lesson curriculum to prevent hallucinations.',
            contentMarkdown: `# Context-Aware AI Tutoring & Strict Curriculum Grounding

General-purpose conversational AI models are prone to **topic drift** and **hallucination**. In an educational setting, if a 10th-grade biology student asks about respiration, a general model might start referencing graduate-level quantum enzymology or unrelated trivia.

---

## The Grounded Architecture

To build a high-fidelity **AI Tutor (Lesson Assistant)**, the server injects the current lesson's text into the **System Instruction** or as a dedicated context block:

\`\`\`typescript
const systemInstruction = \`
You are CogniLearn's AI Contextual Tutor.
The student is currently reading the lesson: "\${lesson.title}".

CURRICULUM BOUNDARY:
- Base all answers strictly on the lesson text provided below.
- Clarify difficult concepts using analogies relevant to this syllabus.
- If the student asks something outside this lesson, politely guide them back.

LESSON CONTEXT:
\${lesson.contentMarkdown}
\`;
\`\`\`

## Key Benefits of Grounded Tutoring:
- **Zero Distraction**: The tutor remains hyper-focused on the student's immediate learning goal.
- **Consistent Terminology**: Matches the exact definitions, diagrams, and variable names used in the course.
- **Adaptive Socratic Probing**: Can prompt the student with follow-up check-in questions to test active recall.
`,
            flashcards: [
              {
                id: 'fc-4',
                front: 'What is curriculum grounding in an AI educational tutor?',
                back: 'Constraining the AI model system instruction with active lesson text to prevent hallucinations and out-of-scope answers.',
                mnemonic: 'Anchor to the Lesson',
                tag: 'Pedagogy',
                isMastered: false,
                reviewCount: 0,
              },
            ],
            quizzes: [
              {
                id: 'quiz-1-2',
                title: 'Quiz: Grounded Tutoring Principles',
                description: 'Test your understanding of prompt engineering for contextual tutors.',
                passingScorePct: 70,
                timeLimitSec: 240,
                difficulty: 'INTERMEDIATE',
                questions: [
                  {
                    id: 'q-t1',
                    order: 1,
                    type: 'SINGLE_CHOICE',
                    prompt: 'What is the primary risk of using an ungrounded AI chatbot for course assistance?',
                    points: 10,
                    difficulty: 'BEGINNER',
                    tags: ['Prompting'],
                    explanation: 'Ungrounded bots may introduce contradictory terminology, out-of-scope concepts, or hallucinated facts.',
                    options: [
                      { id: 'ot-1', text: 'Hallucinations and out-of-scope terminology drift', isCorrect: true, order: 1 },
                      { id: 'ot-2', text: 'Faster token generation speed', isCorrect: false, order: 2 },
                      { id: 'ot-3', text: 'Lower server memory usage', isCorrect: false, order: 3 },
                      { id: 'ot-4', text: 'Inability to format markdown', isCorrect: false, order: 4 },
                    ],
                  },
                  {
                    id: 'q-t2',
                    order: 2,
                    type: 'TRUE_FALSE',
                    prompt: 'True or False: Multi-turn chat history should be preserved to allow students to ask follow-up questions during a study session.',
                    points: 10,
                    difficulty: 'BEGINNER',
                    tags: ['Chat UI'],
                    explanation: 'True. Multi-turn history gives the tutor conversational memory of the student’s questions.',
                    options: [
                      { id: 'ot-21', text: 'True', isCorrect: true, order: 1 },
                      { id: 'ot-22', text: 'False', isCorrect: false, order: 2 },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'mod-2',
        title: 'Module 2: Automated Grading & Adaptive Remediation',
        description: 'Semantic scoring algorithms, rubrics, and automated study plan generation.',
        order: 2,
        courseId: 'course-ai-arch-101',
        lessons: [
          {
            id: 'les-2-1',
            moduleId: 'mod-2',
            title: 'Lesson 2.1: Semantic Open-Ended Evaluation',
            slug: 'semantic-open-ended-evaluation',
            order: 1,
            estimatedMinutes: 25,
            summary:
              'Implement multi-dimensional grading (accuracy, completeness, clarity) using Gemini AI.',
            contentMarkdown: `# Automated Open-Ended Grading Engine

Grading subjective student essays or technical explanations has traditionally been an instructor bottleneck. Simple regex or keyword counters fail when a student explains a concept using synonyms or novel analogies.

## Multi-Dimensional Semantic Scoring

A production AI grading engine evaluates student submissions across three discrete criteria:

1. **Semantic Accuracy (50%)**: Is the student's conceptual model factually correct?
2. **Completeness (35%)**: Did the student address all required rubric criteria?
3. **Clarity & Coherence (15%)**: Is the explanation well-structured, articulate, and logical?

\`\`\`json
{
  "scorePercentage": 88,
  "pointsAwarded": 8.8,
  "isPassing": true,
  "feedback": "Strong explanation of asynchronous queues. To reach 100%, mention idempotency tokens in consumer handlers.",
  "strengths": ["Clear definition of worker thread", "Correct flow sequence"],
  "areasForImprovement": ["Elaborate on backpressure mechanisms under high load"],
  "rubricEvaluation": {
    "semanticAccuracy": 90,
    "completeness": 85,
    "clarity": 90
  }
}
\`\`\`

---

## Handling Scores Below 70%: Adaptive Remediation

When a student scores under **70%**, the platform triggers an automatic **Remediation Plan**:
- Pinpoints the **3 precise weak points** diagnosed from missed questions.
- Generates a **personalized study roadmap**.
- Directs the student to relevant flashcards and review lessons.
`,
            flashcards: [
              {
                id: 'fc-5',
                front: 'What are the three pillars of semantic answer evaluation?',
                back: '1. Semantic Accuracy (factual truth), 2. Completeness (rubric criteria), 3. Clarity & Coherence.',
                mnemonic: 'ACC: Accuracy, Completeness, Clarity',
                tag: 'Grading',
                isMastered: true,
                reviewCount: 4,
              },
            ],
            quizzes: [
              {
                id: 'quiz-2-1',
                title: 'Assessment: Open-Ended Grading & Remediation',
                description: 'Test your mastery of semantic evaluation models and adaptive learning.',
                passingScorePct: 70,
                timeLimitSec: 300,
                difficulty: 'ADVANCED',
                questions: [
                  {
                    id: 'q-g1',
                    order: 1,
                    type: 'SINGLE_CHOICE',
                    prompt: 'Why is weighted multidimensional grading superior to single-score LLM prompts?',
                    points: 10,
                    difficulty: 'INTERMEDIATE',
                    tags: ['Evaluation'],
                    explanation: 'Decomposing evaluation into accuracy, completeness, and clarity produces more consistent, calibrated, and explainable results for students.',
                    options: [
                      { id: 'og-1', text: 'Provides explainable, calibrated breakdown across distinct dimensions', isCorrect: true, order: 1 },
                      { id: 'og-2', text: 'Requires fewer tokens than simple grading', isCorrect: false, order: 2 },
                      { id: 'og-3', text: 'Bypasses the need for rubric criteria', isCorrect: false, order: 3 },
                      { id: 'og-4', text: 'Guarantees 100% scores for all students', isCorrect: false, order: 4 },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'course-dl-201',
    title: 'Deep Learning Foundations: Neural Networks & Transformers',
    slug: 'deep-learning-foundations',
    description:
      'A hands-on journey through feedforward networks, backpropagation calculus, attention mechanisms, and transformer architectures.',
    category: 'Machine Learning',
    difficulty: 'ADVANCED',
    instructorName: 'Prof. Marcus Chen, AI Research Director',
    thumbnail: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=800&q=80',
    enrolledStudentsCount: 2310,
    modules: [
      {
        id: 'mod-dl-1',
        title: 'Module 1: Attention Mechanisms & Transformers',
        description: 'Self-attention math, multi-head projections, and positional encoding.',
        order: 1,
        courseId: 'course-dl-201',
        lessons: [
          {
            id: 'les-dl-1',
            moduleId: 'mod-dl-1',
            title: 'Lesson 1.1: Scaled Dot-Product Attention Explained',
            slug: 'scaled-dot-product-attention',
            order: 1,
            estimatedMinutes: 20,
            summary:
              'Understand Query, Key, Value matrix math and why we scale by sqrt(d_k).',
            contentMarkdown: `# Scaled Dot-Product Attention

In the landmark paper *"Attention Is All You Need"* (Vaswani et al.), attention is formulated mathematically as:

$$\\text{Attention}(Q, K, V) = \\text{softmax}\\left(\\frac{QK^T}{\\sqrt{d_k}}\\right)V$$

## Why Scale by $\\sqrt{d_k}$?

For large values of $d_k$, the dot products grow large in magnitude, pushing the softmax function into regions where it has extremely small gradients (vanishing gradients). Scaling by $1/\\sqrt{d_k}$ stabilizes the variance of the dot products to approximately 1.
`,
            flashcards: [
              {
                id: 'fc-dl-1',
                front: 'What is the formula for Scaled Dot-Product Attention?',
                back: 'softmax((Q * K^T) / sqrt(d_k)) * V',
                mnemonic: 'Softmax QK-transpose over root d, times V',
                tag: 'Transformers',
                isMastered: false,
                reviewCount: 0,
              },
            ],
            quizzes: [
              {
                id: 'quiz-dl-1',
                title: 'Transformer Attention Mastery Quiz',
                description: 'Test your grasp of matrix dimensions and attention scaling.',
                passingScorePct: 70,
                timeLimitSec: 360,
                difficulty: 'ADVANCED',
                questions: [
                  {
                    id: 'q-dl-1',
                    order: 1,
                    type: 'SINGLE_CHOICE',
                    prompt: 'What happens to the softmax gradient if dot products of Queries and Keys are not scaled by sqrt(d_k)?',
                    points: 10,
                    difficulty: 'ADVANCED',
                    tags: ['Math', 'Deep Learning'],
                    explanation: 'Without scaling, large dot products push the softmax output near 1 or 0, resulting in tiny vanishing gradients that stall backpropagation.',
                    options: [
                      { id: 'od-1', text: 'Gradients vanish because softmax saturates at extreme values', isCorrect: true, order: 1 },
                      { id: 'od-2', text: 'The matrix dimensions become incompatible for multiplication', isCorrect: false, order: 2 },
                      { id: 'od-3', text: 'Positional encoding is permanently disabled', isCorrect: false, order: 3 },
                      { id: 'od-4', text: 'Attention weights sum to greater than 1', isCorrect: false, order: 4 },
                    ],
                  },
                  {
                    id: 'q-dl-2',
                    order: 2,
                    type: 'OPEN_ENDED',
                    prompt: 'In your own words, explain the intuitive roles of Queries, Keys, and Values in a Transformer attention layer.',
                    points: 10,
                    difficulty: 'ADVANCED',
                    tags: ['Transformers', 'Intuition'],
                    rubricCriteria: '1. Explains Query as the search request / current token focus. 2. Explains Key as the indexing label / attribute of other tokens. 3. Explains Value as the actual semantic information retrieved.',
                    sampleAnswer: 'In attention, the Query represents what the current token is looking for or asking about. The Keys are the descriptive labels of all tokens in the sequence. By computing the dot product between Query and Keys, we get relevance weights. Finally, the Values represent the actual content/information of those tokens, which are aggregated proportionally to the attention weights.',
                    explanation: 'A great response uses the library/search catalog analogy (Query = search term, Key = book catalog tag, Value = book content).',
                    options: [],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];
