import React, { useState } from 'react';
import { Database, X, Copy, Check, Layers, Code, ShieldCheck } from 'lucide-react';

interface SchemaViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PRISMA_SCHEMA_CODE = `// ============================================================================
// CogniLearn AI - Comprehensive E-Learning & Assessment Database Schema
// Database Engine: PostgreSQL | ORM: Prisma
// ============================================================================

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum UserRole {
  STUDENT
  INSTRUCTOR
  ADMIN
}

enum Difficulty {
  BEGINNER
  INTERMEDIATE
  ADVANCED
}

enum QuestionType {
  SINGLE_CHOICE
  MULTIPLE_CHOICE
  TRUE_FALSE
  OPEN_ENDED
}

enum AttemptStatus {
  IN_PROGRESS
  SUBMITTED
  AI_REVIEW_PENDING
  COMPLETED
  ABANDONED
}

model User {
  id            String          @id @default(cuid())
  email         String          @unique
  name          String
  avatarUrl     String?
  role          UserRole        @default(STUDENT)
  createdAt     DateTime        @default(now())
  updatedAt     DateTime        @updatedAt

  authoredCourses Course[]      @relation("CourseInstructor")
  authoredQuizzes Quiz[]        @relation("QuizAuthor")
  enrollments     Enrollment[]
  quizAttempts    QuizAttempt[]
  lessonProgress  LessonProgress[]
  chatHistories   AIChatHistory[]
  notes           LessonNote[]
  remediations    RemediationPlan[]
  activities      UserActivity[]

  @@index([email])
  @@index([role])
}

model Course {
  id          String      @id @default(cuid())
  title       String
  slug        String      @unique
  description String      @db.Text
  thumbnail   String?
  category    String
  difficulty  Difficulty  @default(BEGINNER)
  isPublished Boolean     @default(true)
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt

  instructorId String
  instructor   User        @relation("CourseInstructor", fields: [instructorId], references: [id], onDelete: Cascade)
  modules      Module[]
  enrollments  Enrollment[]
  quizzes      Quiz[]

  @@index([instructorId])
  @@index([category])
}

model Module {
  id          String   @id @default(cuid())
  title       String
  description String?  @db.Text
  order       Int      @default(0)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  courseId    String
  course      Course   @relation(fields: [courseId], references: [id], onDelete: Cascade)
  lessons     Lesson[]

  @@index([courseId, order])
}

model Lesson {
  id              String   @id @default(cuid())
  title           String
  slug            String
  contentMarkdown String   @db.Text
  summary         String?  @db.Text
  estimatedMinutes Int     @default(15)
  order           Int      @default(0)
  videoUrl        String?
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  moduleId        String
  module          Module   @relation(fields: [moduleId], references: [id], onDelete: Cascade)

  quizzes         Quiz[]
  flashcards      AIFlashcard[]
  chatHistories   AIChatHistory[]
  userProgress    LessonProgress[]
  notes           LessonNote[]

  @@unique([moduleId, slug])
  @@index([moduleId, order])
}

model Quiz {
  id              String       @id @default(cuid())
  title           String
  description     String?      @db.Text
  timeLimitSec    Int?         
  passingScorePct Float        @default(70.0) 
  difficulty      Difficulty   @default(INTERMEDIATE)
  isAIGenerated   Boolean      @default(false)
  aiPromptSource  String?      @db.Text 
  isPublished     Boolean      @default(true)
  createdAt       DateTime     @default(now())
  updatedAt       DateTime     @updatedAt

  authorId        String
  author          User         @relation("QuizAuthor", fields: [authorId], references: [id], onDelete: Cascade)
  courseId        String?
  course          Course?      @relation(fields: [courseId], references: [id], onDelete: SetNull)
  lessonId        String?
  lesson          Lesson?      @relation(fields: [lessonId], references: [id], onDelete: SetNull)

  questions       Question[]
  attempts        QuizAttempt[]

  @@index([authorId])
  @@index([courseId])
  @@index([lessonId])
}

model Question {
  id              String       @id @default(cuid())
  order           Int          @default(0)
  type            QuestionType @default(SINGLE_CHOICE)
  prompt          String       @db.Text
  explanation     String?      @db.Text
  points          Int          @default(10)
  difficulty      Difficulty   @default(INTERMEDIATE)
  rubricCriteria  String?      @db.Text
  sampleAnswer    String?      @db.Text
  tags            String[]     @default([])

  quizId          String
  quiz            Quiz         @relation(fields: [quizId], references: [id], onDelete: Cascade)
  options         Option[]
  submissions     AnswerSubmission[]

  @@index([quizId, order])
}

model Option {
  id          String   @id @default(cuid())
  text        String   @db.Text
  isCorrect   Boolean  @default(false)
  order       Int      @default(0)
  explanation String?  @db.Text

  questionId  String
  question    Question @relation(fields: [questionId], references: [id], onDelete: Cascade)

  @@index([questionId])
}

model QuizAttempt {
  id             String        @id @default(cuid())
  status         AttemptStatus @default(IN_PROGRESS)
  startedAt      DateTime      @default(now())
  submittedAt    DateTime?
  completedAt    DateTime?
  totalTimeSec   Int           @default(0)
  scoreAchieved  Float         @default(0.0)
  totalPossible  Float         @default(100.0)
  percentage     Float         @default(0.0)
  passed         Boolean       @default(false)
  aiSummary      String?       @db.Text

  quizId         String
  quiz           Quiz          @relation(fields: [quizId], references: [id], onDelete: Cascade)
  userId         String
  user           User          @relation(fields: [userId], references: [id], onDelete: Cascade)

  answers        AnswerSubmission[]
  remediation    RemediationPlan?

  @@index([userId, quizId])
  @@index([status])
}

model AnswerSubmission {
  id                String      @id @default(cuid())
  selectedOptionIds String[]  
  openEndedText     String?     @db.Text 
  isCorrect         Boolean?
  scoreAwarded      Float       @default(0.0)
  maxScore          Float       @default(10.0)
  timeSpentSec      Int         @default(0)

  aiFeedback        String?     @db.Text
  aiScoreDetails    Json?       
  aiConfidence      Float?      

  attemptId         String
  attempt           QuizAttempt @relation(fields: [attemptId], references: [id], onDelete: Cascade)
  questionId        String
  question          Question    @relation(fields: [questionId], references: [id], onDelete: Cascade)

  @@unique([attemptId, questionId])
  @@index([attemptId])
  @@index([questionId])
}

model RemediationPlan {
  id                  String      @id @default(cuid())
  weakPoints          String[]    
  studySuggestions    String[]   
  recommendedLessonIds String[] 
  remediationMarkdown String      @db.Text
  isResolved          Boolean     @default(false)
  createdAt           DateTime    @default(now())
  updatedAt           DateTime    @updatedAt

  attemptId           String      @unique
  attempt             QuizAttempt @relation(fields: [attemptId], references: [id], onDelete: Cascade)
  userId              String
  user                User        @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
}

model AIFlashcard {
  id          String   @id @default(cuid())
  front       String   @db.Text
  back        String   @db.Text
  mnemonic    String?  @db.Text
  tag         String?
  isMastered  Boolean  @default(false)
  reviewCount Int      @default(0)
  createdAt   DateTime @default(now())

  lessonId    String
  lesson      Lesson   @relation(fields: [lessonId], references: [id], onDelete: Cascade)

  @@index([lessonId])
}

model AIChatHistory {
  id                    String   @id @default(cuid())
  role                  String   
  message               String   @db.Text
  groundedLessonContext String?  @db.Text
  timestamp             DateTime @default(now())

  userId                String
  user                  User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  lessonId              String
  lesson                Lesson   @relation(fields: [lessonId], references: [id], onDelete: Cascade)

  @@index([userId, lessonId])
}

enum ActivityType {
  QUIZ_COMPLETED
  LESSON_VIEWED
  LESSON_SUMMARIZED
  FLASHCARDS_REVIEWED
  NOTES_TAKEN
  QUIZ_CREATED
}

model UserActivity {
  id          String       @id @default(cuid())
  userId      String
  user        User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  activityType ActivityType @default(LESSON_VIEWED)
  title       String
  details     String?      @db.Text
  streakCount Int          @default(1)
  xpEarned    Int          @default(25)
  date        String       // Format: YYYY-MM-DD
  createdAt   DateTime     @default(now())

  @@index([userId, date])
  @@index([activityType])
}
`;

export const SchemaViewerModal: React.FC<SchemaViewerModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(PRISMA_SCHEMA_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      id="schema-viewer-modal-backdrop"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-150"
    >
      <div
        id="schema-viewer-modal-content"
        className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl text-white animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base sm:text-lg">Prisma Database Architecture</h3>
                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                  PostgreSQL
                </span>
              </div>
              <p className="text-xs text-slate-400">
                schema.prisma • 11 relational entities, enums, indexes, and AI feedback schemas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 rounded-xl border border-slate-700 transition min-h-[38px]"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy Schema'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition min-h-[38px] min-w-[38px] flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Schema Code Block */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-950/90 font-mono text-xs text-emerald-300 select-text leading-relaxed">
          <pre className="overflow-x-auto whitespace-pre">{PRISMA_SCHEMA_CODE}</pre>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Fully compliant with Prisma ORM 5 &amp; Next.js / Express Server Actions</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl transition"
          >
            Close Viewer
          </button>
        </div>
      </div>
    </div>
  );
};
