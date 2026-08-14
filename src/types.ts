export type UserRole = 'STUDENT' | 'INSTRUCTOR' | 'ADMIN';

export type Difficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export type QuestionType = 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'OPEN_ENDED';

export type AttemptStatus = 'IDLE' | 'IN_PROGRESS' | 'SUBMITTED' | 'AI_REVIEW_PENDING' | 'COMPLETED' | 'ABANDONED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  difficulty: Difficulty;
  instructorName: string;
  thumbnail: string;
  modules: Module[];
  enrolledStudentsCount?: number;
}

export interface Module {
  id: string;
  title: string;
  description?: string;
  order: number;
  courseId: string;
  lessons: Lesson[];
}

export interface Lesson {
  id: string;
  moduleId: string;
  title: string;
  slug: string;
  contentMarkdown: string;
  summary?: string;
  estimatedMinutes: number;
  order: number;
  videoUrl?: string;
  quizzes?: Quiz[];
  flashcards?: Flashcard[];
}

export interface Option {
  id: string;
  text: string;
  isCorrect: boolean;
  explanation?: string;
  order: number;
}

export interface Question {
  id: string;
  quizId?: string;
  order: number;
  type: QuestionType;
  prompt: string;
  explanation?: string;
  points: number;
  difficulty: Difficulty;
  rubricCriteria?: string; // target scoring criteria for open-ended
  sampleAnswer?: string;
  tags: string[];
  options: Option[]; // empty for open-ended
}

export interface Quiz {
  id: string;
  title: string;
  description?: string;
  timeLimitSec?: number;
  passingScorePct: number;
  difficulty: Difficulty;
  isAIGenerated?: boolean;
  aiPromptSource?: string;
  courseId?: string;
  lessonId?: string;
  questions: Question[];
}

export interface AnswerSubmission {
  questionId: string;
  selectedOptionIds: string[];
  openEndedText?: string;
  isCorrect?: boolean;
  scoreAwarded: number;
  maxScore: number;
  timeSpentSec: number;
  aiFeedback?: string;
  aiScoreDetails?: {
    semanticAccuracy?: number;
    clarity?: number;
    completeness?: number;
  };
  aiConfidence?: number;
}

export interface RemediationPlan {
  weakPoints: string[];
  studySuggestions: string[];
  recommendedTopics: string[];
  remediationMarkdown: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  userId: string;
  status: AttemptStatus;
  startedAt: string;
  submittedAt?: string;
  completedAt?: string;
  totalTimeSec: number;
  scoreAchieved: number;
  totalPossible: number;
  percentage: number;
  passed: boolean;
  answers: Record<string, AnswerSubmission>;
  remediation?: RemediationPlan;
  aiSummary?: string;
}

export interface Flashcard {
  id: string;
  lessonId?: string;
  front: string;
  back: string;
  mnemonic?: string;
  tag?: string;
  isMastered?: boolean;
  reviewCount?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'system';
  message: string;
  timestamp: string;
  groundedLessonTitle?: string;
}

export interface AIGeneratedQuizPayload {
  title: string;
  description: string;
  difficulty: Difficulty;
  passingScorePct: number;
  timeLimitSec?: number;
  questions: Array<{
    type: QuestionType;
    prompt: string;
    explanation: string;
    points: number;
    difficulty: Difficulty;
    rubricCriteria?: string;
    sampleAnswer?: string;
    tags: string[];
    options: Array<{
      text: string;
      isCorrect: boolean;
      explanation?: string;
    }>;
  }>;
}

export interface AIOpenEndedEvaluationResult {
  scorePercentage: number;
  pointsAwarded: number;
  isPassing: boolean;
  feedback: string;
  strengths: string[];
  areasForImprovement: string[];
  rubricEvaluation: {
    semanticAccuracy: number;
    completeness: number;
    clarity: number;
  };
}

export type ActivityType =
  | 'QUIZ_COMPLETED'
  | 'LESSON_VIEWED'
  | 'LESSON_SUMMARIZED'
  | 'FLASHCARDS_REVIEWED'
  | 'NOTES_TAKEN'
  | 'QUIZ_CREATED';

export interface UserActivity {
  id: string;
  userId: string;
  date: string; // ISO date or YYYY-MM-DD
  activityType: ActivityType;
  title: string;
  details?: string;
  streakCount: number;
  xpEarned: number;
  createdAt: string;
}

export interface LessonSummaryResponse {
  summaryMarkdown: string;
  keyTakeaways: string[];
  estimatedReadSeconds: number;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  avatarUrl?: string;
  totalScore: number;
  quizzesPassed: number;
  quizzesAttempted: number;
  averageScorePct: number;
  streakDays: number;
  xp: number;
  topBadge: string;
  level: string;
  recentCourseTitle?: string;
}

export type ToastType = 'success' | 'error' | 'info' | 'warning' | 'streak' | 'gemini';

export interface ToastItem {
  id: string;
  title: string;
  message?: string;
  type: ToastType;
  durationMs?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

