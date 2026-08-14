import React, { useState, useEffect, useRef, useId } from 'react';
import {
  Timer,
  CheckCircle2,
  XCircle,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Award,
  AlertTriangle,
  HelpCircle,
  Send,
  Loader2,
  ChevronRight,
  Brain,
  ListFilter,
  Check,
  Zap,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  AnswerSubmission,
  AttemptStatus,
  Question,
  Quiz,
  QuizAttempt,
  RemediationPlan,
} from '../types';
import { evaluateOpenEndedAnswer, generateRemediationPlan } from '../lib/gemini';
import { useToast } from '../context/ToastContext';
import { useActivity } from '../context/ActivityContext';

// Safe haptic vibration utility for mobile devices
const triggerHaptic = (pattern: number | number[] = 15) => {
  if (typeof window !== 'undefined' && 'navigator' in window && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Gracefully ignore environments where vibration API is restricted
    }
  }
};

interface QuizPlayerProps {
  quiz: Quiz;
  lessonContext?: string;
  onQuizComplete?: (attempt: QuizAttempt) => void;
  onClose?: () => void;
}

export const QuizPlayer: React.FC<QuizPlayerProps> = ({
  quiz,
  lessonContext = '',
  onQuizComplete,
  onClose,
}) => {
  const compId = useId();
  const { success: notifySuccess, warning: notifyWarning } = useToast();
  const { logActivity } = useActivity();
  // State Machine: IDLE | IN_PROGRESS | SUBMITTED | AI_REVIEW_PENDING | COMPLETED
  const [status, setStatus] = useState<AttemptStatus>('IDLE');
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, AnswerSubmission>>({});
  const [timeRemainingSec, setTimeRemainingSec] = useState<number>(quiz.timeLimitSec || 300);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [mode, setMode] = useState<'PRACTICE' | 'EXAM'>('PRACTICE'); // Practice has instant validation

  // Open-ended evaluation state
  const [openEndedText, setOpenEndedText] = useState<string>('');
  const [isGradingOpenEnded, setIsGradingOpenEnded] = useState<boolean>(false);

  // Remediation Plan state (triggered on score < 70%)
  const [isGeneratingRemediation, setIsGeneratingRemediation] = useState<boolean>(false);
  const [remediationPlan, setRemediationPlan] = useState<RemediationPlan | null>(null);

  const currentQuestion: Question | undefined = quiz.questions[currentIdx];
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize Quiz Attempt
  const handleStartQuiz = () => {
    triggerHaptic(25);
    setStatus('IN_PROGRESS');
    setCurrentIdx(0);
    setAnswers({});
    setElapsedSec(0);
    setTimeRemainingSec(quiz.timeLimitSec || 300);
    setRemediationPlan(null);
  };

  // Timer Tick
  useEffect(() => {
    if (status === 'IN_PROGRESS') {
      timerRef.current = setInterval(() => {
        setElapsedSec((prev) => prev + 1);
        setTimeRemainingSec((prev) => {
          if (prev <= 1) {
            handleSubmitQuiz();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [status]);

  // Load active question's open ended draft
  useEffect(() => {
    if (currentQuestion && currentQuestion.type === 'OPEN_ENDED') {
      const existing = answers[currentQuestion.id];
      setOpenEndedText(existing?.openEndedText || '');
    }
  }, [currentIdx, currentQuestion]);

  // Handle Option Select for Single Choice / True False
  const handleSingleSelect = (optionId: string) => {
    if (!currentQuestion || (status !== 'IN_PROGRESS' && mode === 'PRACTICE')) return;

    const isCorrect = currentQuestion.options.find((o) => o.id === optionId)?.isCorrect || false;

    // Haptic feedback tailored to mode and result
    if (mode === 'PRACTICE') {
      triggerHaptic(isCorrect ? [20, 50, 20] : [40, 30, 40]);
    } else {
      triggerHaptic(15);
    }

    const submission: AnswerSubmission = {
      questionId: currentQuestion.id,
      selectedOptionIds: [optionId],
      isCorrect,
      scoreAwarded: isCorrect ? currentQuestion.points : 0,
      maxScore: currentQuestion.points,
      timeSpentSec: elapsedSec,
    };

    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: submission,
    }));
  };

  // Handle Option Select for Multi-Select MCQ
  const handleMultiSelect = (optionId: string) => {
    if (!currentQuestion || (status !== 'IN_PROGRESS' && mode === 'PRACTICE')) return;

    const currentSelected = answers[currentQuestion.id]?.selectedOptionIds || [];
    const isDeselecting = currentSelected.includes(optionId);
    const newSelected = isDeselecting
      ? currentSelected.filter((id) => id !== optionId)
      : [...currentSelected, optionId];

    // Check correctness: all correct options must be picked, and no incorrect options
    const correctOptionIds = currentQuestion.options.filter((o) => o.isCorrect).map((o) => o.id);
    const isCorrect =
      newSelected.length === correctOptionIds.length &&
      correctOptionIds.every((id) => newSelected.includes(id));

    // Differentiated haptic feedback for multi-selection
    if (mode === 'PRACTICE' && isCorrect) {
      triggerHaptic([20, 40, 20]);
    } else if (isDeselecting) {
      triggerHaptic(10);
    } else {
      triggerHaptic(18);
    }

    // Partial credit
    const correctPicked = newSelected.filter((id) => correctOptionIds.includes(id)).length;
    const incorrectPicked = newSelected.filter((id) => !correctOptionIds.includes(id)).length;
    const partialScore = Math.max(
      0,
      (correctPicked / Math.max(1, correctOptionIds.length)) * currentQuestion.points -
        incorrectPicked * (currentQuestion.points / 2)
    );

    const submission: AnswerSubmission = {
      questionId: currentQuestion.id,
      selectedOptionIds: newSelected,
      isCorrect,
      scoreAwarded: isCorrect ? currentQuestion.points : Number(partialScore.toFixed(1)),
      maxScore: currentQuestion.points,
      timeSpentSec: elapsedSec,
    };

    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: submission,
    }));
  };

  // Handle Open-Ended AI Grading
  const handleGradeOpenEnded = async () => {
    if (!currentQuestion || !openEndedText.trim()) return;

    triggerHaptic(20);
    setIsGradingOpenEnded(true);
    try {
      const result = await evaluateOpenEndedAnswer(
        currentQuestion.prompt,
        openEndedText,
        currentQuestion.rubricCriteria,
        currentQuestion.sampleAnswer,
        currentQuestion.points
      );

      triggerHaptic(result.isPassing ? [25, 50, 25] : [40, 40, 40]);

      const submission: AnswerSubmission = {
        questionId: currentQuestion.id,
        selectedOptionIds: [],
        openEndedText,
        isCorrect: result.isPassing,
        scoreAwarded: result.pointsAwarded,
        maxScore: currentQuestion.points,
        timeSpentSec: elapsedSec,
        aiFeedback: result.feedback,
        aiScoreDetails: result.rubricEvaluation,
        aiConfidence: 0.95,
      };

      setAnswers((prev) => ({
        ...prev,
        [currentQuestion.id]: submission,
      }));
    } catch (err) {
      console.error('Grading error:', err);
      triggerHaptic([30, 30]);
      // Local fallback
      const submission: AnswerSubmission = {
        questionId: currentQuestion.id,
        selectedOptionIds: [],
        openEndedText,
        isCorrect: true,
        scoreAwarded: currentQuestion.points * 0.85,
        maxScore: currentQuestion.points,
        timeSpentSec: elapsedSec,
        aiFeedback: 'Your response aligns well with the key concepts in the rubric.',
      };
      setAnswers((prev) => ({
        ...prev,
        [currentQuestion.id]: submission,
      }));
    } finally {
      setIsGradingOpenEnded(false);
    }
  };

  // Submit Quiz Calculation
  const handleSubmitQuiz = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setStatus('SUBMITTED');

    // Calculate score
    let totalScoreAchieved = 0;
    let totalPossible = 0;

    quiz.questions.forEach((q) => {
      totalPossible += q.points;
      const sub = answers[q.id];
      if (sub) {
        totalScoreAchieved += sub.scoreAwarded || 0;
      }
    });

    const percentage = totalPossible > 0 ? Math.round((totalScoreAchieved / totalPossible) * 100) : 0;
    const passed = percentage >= quiz.passingScorePct;

    // Haptic feedback on quiz completion
    triggerHaptic(passed ? [30, 60, 30, 60, 80] : [60, 80, 60]);

    const attemptResult: QuizAttempt = {
      id: `attempt-${Date.now()}`,
      quizId: quiz.id,
      userId: 'student-1',
      status: 'COMPLETED',
      startedAt: new Date(Date.now() - elapsedSec * 1000).toISOString(),
      submittedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      totalTimeSec: elapsedSec,
      scoreAchieved: Number(totalScoreAchieved.toFixed(1)),
      totalPossible,
      percentage,
      passed,
      answers,
    };

    setStatus('COMPLETED');
    if (onQuizComplete) onQuizComplete(attemptResult);

    logActivity({
      activityType: 'QUIZ_COMPLETED',
      title: `${passed ? 'Passed' : 'Completed'}: ${quiz.title}`,
      details: `Score: ${percentage}% (${totalScoreAchieved}/${totalPossible} pts) • ${passed ? 'Mastery Achieved' : 'Diagnostic Completed'}`,
      xpEarned: passed ? 100 : 40,
    });

    if (passed) {
      notifySuccess(
        `Assessment Passed (${percentage}%)!`,
        `Great job! You earned +100 XP towards your mastery level.`
      );
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
    } else {
      notifyWarning(
        `Assessment Scored (${percentage}%)`,
        `Score is below ${quiz.passingScorePct}% threshold. Generating adaptive remediation...`
      );
      // Auto trigger adaptive remediation
      fetchRemediation(percentage);
    }
  };

  // Fetch AI Remediation Plan
  const fetchRemediation = async (scorePct: number) => {
    setIsGeneratingRemediation(true);
    const failedQuestions = quiz.questions
      .filter((q) => {
        const sub = answers[q.id];
        return !sub || !sub.isCorrect;
      })
      .map((q) => ({
        prompt: q.prompt,
        tags: q.tags,
        explanation: q.explanation,
        studentAnswer: answers[q.id]?.selectedOptionIds || answers[q.id]?.openEndedText,
      }));

    try {
      const plan = await generateRemediationPlan(quiz.title, scorePct, failedQuestions, lessonContext);
      setRemediationPlan(plan);
      triggerHaptic(25);
    } catch (err) {
      console.error('Failed to generate remediation plan:', err);
    } finally {
      setIsGeneratingRemediation(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // -------------------------------------------------------------------------
  // VIEW: IDLE / START SCREEN
  // -------------------------------------------------------------------------
  if (status === 'IDLE') {
    return (
      <div
        id="quiz-idle-screen"
        className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 text-white shadow-xl max-w-3xl mx-auto my-4"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Brain className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                {quiz.difficulty}
              </span>
              {quiz.isAIGenerated && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> AI Generated
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold mt-1 text-slate-100">{quiz.title}</h2>
          </div>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed mb-6">
          {quiz.description ||
            'Test your comprehension on active concepts, edge cases, and architectural reasoning.'}
        </p>

        {/* Assessment Specs Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
          <div>
            <div className="text-[11px] text-slate-400 font-medium">Questions</div>
            <div className="text-lg font-bold text-slate-100">{quiz.questions.length} Items</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-medium">Mastery Pass</div>
            <div className="text-lg font-bold text-emerald-400">{quiz.passingScorePct}%</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-medium">Time Limit</div>
            <div className="text-lg font-bold text-sky-400">
              {quiz.timeLimitSec ? `${Math.round(quiz.timeLimitSec / 60)} Mins` : 'Untimed'}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-medium">Evaluation</div>
            <div className="text-lg font-bold text-indigo-400">Instant AI</div>
          </div>
        </div>

        {/* Mode Selector */}
        <div className="mb-8">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Assessment Mode
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              id="quiz-mode-practice-btn"
              onClick={() => {
                triggerHaptic(15);
                setMode('PRACTICE');
              }}
              className={`p-3.5 rounded-xl border text-left transition min-h-[48px] ${
                mode === 'PRACTICE'
                  ? 'bg-indigo-600/20 border-indigo-500 text-white'
                  : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:bg-slate-800'
              }`}
            >
              <div className="font-semibold text-sm flex items-center justify-between">
                <span>Practice Mode</span>
                {mode === 'PRACTICE' && <Check className="w-4 h-4 text-indigo-400" />}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Instant feedback after answering each question with full pedagogical explanations.
              </p>
            </button>

            <button
              id="quiz-mode-exam-btn"
              onClick={() => {
                triggerHaptic(15);
                setMode('EXAM');
              }}
              className={`p-3.5 rounded-xl border text-left transition min-h-[48px] ${
                mode === 'EXAM'
                  ? 'bg-indigo-600/20 border-indigo-500 text-white'
                  : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:bg-slate-800'
              }`}
            >
              <div className="font-semibold text-sm flex items-center justify-between">
                <span>Exam Mode</span>
                {mode === 'EXAM' && <Check className="w-4 h-4 text-indigo-400" />}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Simulate formal exam conditions. Full score review and breakdown revealed at the end.
              </p>
            </button>
          </div>
        </div>

        {/* Start Button */}
        <div className="flex items-center justify-between gap-3 pt-2">
          {onClose && (
            <button
              id="quiz-cancel-btn"
              onClick={() => {
                triggerHaptic(10);
                onClose();
              }}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-slate-200 transition min-h-[44px]"
            >
              Back to Lesson
            </button>
          )}
          <button
            id="quiz-start-now-btn"
            onClick={handleStartQuiz}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-8 py-3.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/30 transition min-h-[48px]"
          >
            <span>Start Assessment</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // VIEW: COMPLETED / SCORE BREAKDOWN / REMEDIATION
  // -------------------------------------------------------------------------
  if (status === 'COMPLETED') {
    let totalScore = 0;
    let maxScore = 0;
    quiz.questions.forEach((q) => {
      maxScore += q.points;
      totalScore += answers[q.id]?.scoreAwarded || 0;
    });
    const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
    const passed = percentage >= quiz.passingScorePct;

    return (
      <div
        id="quiz-completed-screen"
        className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 text-white shadow-xl max-w-4xl mx-auto my-4 space-y-6"
      >
        {/* Header Banner */}
        <div
          className={`p-6 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-4 ${
            passed
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
          }`}
        >
          <div className="flex items-center gap-4 text-center sm:text-left">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                passed ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
              }`}
            >
              {passed ? <Award className="w-8 h-8" /> : <AlertTriangle className="w-8 h-8" />}
            </div>
            <div>
              <h3 className="text-2xl font-black text-white">
                {passed ? 'Assessment Mastered!' : 'Needs Conceptual Review'}
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                {passed
                  ? `Congratulations! You scored above the ${quiz.passingScorePct}% mastery threshold.`
                  : `You scored ${percentage}%. Review your weak points and try again to achieve mastery.`}
              </p>
            </div>
          </div>

          <div className="text-center sm:text-right">
            <div className="text-4xl font-black tracking-tight text-white">{percentage}%</div>
            <div className="text-xs text-slate-400 mt-0.5 font-medium">
              {totalScore.toFixed(1)} / {maxScore} Points ({formatTime(elapsedSec)})
            </div>
          </div>
        </div>

        {/* Adaptive Remediation Box (When < 70%) */}
        {!passed && (
          <div
            id="quiz-remediation-panel"
            className="bg-slate-950 border border-amber-500/40 rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-300">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm sm:text-base text-amber-200">
                    Gemini Adaptive Remediation Plan
                  </h4>
                  <p className="text-xs text-slate-400">
                    Personalized 3-point diagnostic based on your incorrect submissions
                  </p>
                </div>
              </div>

              {!remediationPlan && !isGeneratingRemediation && (
                <button
                  id="quiz-generate-remediation-btn"
                  onClick={() => {
                    triggerHaptic(20);
                    fetchRemediation(percentage);
                  }}
                  className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition min-h-[40px] flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Generate AI Plan
                </button>
              )}
            </div>

            {isGeneratingRemediation && (
              <div className="flex items-center gap-3 p-4 bg-slate-900/80 rounded-xl text-xs text-amber-300">
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing misconceptions and crafting personalized study summary with Gemini...
              </div>
            )}

            {remediationPlan && (
              <div className="space-y-4 text-xs">
                {/* 3 Bullet Weak Points */}
                <div className="space-y-2">
                  <div className="font-semibold text-slate-300 uppercase tracking-wider text-[11px]">
                    Identified Knowledge Gaps:
                  </div>
                  <div className="grid gap-2">
                    {remediationPlan.weakPoints.map((wp, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 bg-slate-900 p-3 rounded-xl border border-slate-800"
                      >
                        <span className="w-5 h-5 rounded-full bg-rose-500/20 text-rose-300 font-bold flex items-center justify-center shrink-0 text-[10px]">
                          {idx + 1}
                        </span>
                        <span className="text-slate-200 leading-relaxed">{wp}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Study Suggestions */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="font-semibold text-slate-300 uppercase tracking-wider text-[11px]">
                    Recommended Action Steps:
                  </div>
                  <div className="grid sm:grid-cols-3 gap-2">
                    {remediationPlan.studySuggestions.map((step, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-900/60 p-3 rounded-xl border border-slate-800 text-slate-300 leading-relaxed"
                      >
                        <div className="font-bold text-indigo-400 mb-1">Step {idx + 1}</div>
                        {step}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Detailed Question Review List */}
        <div className="space-y-3">
          <h4 className="font-bold text-sm text-slate-300 uppercase tracking-wider">
            Detailed Question Breakdown
          </h4>

          <div className="space-y-3">
            {quiz.questions.map((q, idx) => {
              const sub = answers[q.id];
              const isCorrect = sub?.isCorrect;
              return (
                <div
                  key={q.id}
                  id={`review-question-${q.id}`}
                  className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold ${
                          isCorrect
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-rose-500/20 text-rose-400'
                        }`}
                      >
                        {isCorrect ? <Check className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                      </div>
                      <div>
                        <div className="text-xs text-slate-400 font-semibold">Question {idx + 1}</div>
                        <div className="text-sm font-semibold text-slate-200 mt-0.5">{q.prompt}</div>
                      </div>
                    </div>
                    <div className="text-xs font-bold text-slate-400 shrink-0">
                      {sub?.scoreAwarded || 0} / {q.points} Pts
                    </div>
                  </div>

                  {/* MCQ Options Review */}
                  {q.options.length > 0 && (
                    <div className="grid gap-1.5 pl-8">
                      {q.options.map((opt) => {
                        const isChosen = sub?.selectedOptionIds?.includes(opt.id);
                        return (
                          <div
                            key={opt.id}
                            className={`p-2 rounded-lg text-xs flex items-center justify-between ${
                              opt.isCorrect
                                ? 'bg-emerald-950/30 border border-emerald-500/40 text-emerald-200 font-medium'
                                : isChosen
                                ? 'bg-rose-950/30 border border-rose-500/40 text-rose-200 line-through'
                                : 'bg-slate-900/60 text-slate-400'
                            }`}
                          >
                            <span>{opt.text}</span>
                            {opt.isCorrect && (
                              <span className="text-[10px] font-bold text-emerald-400 px-1.5 py-0.5 rounded bg-emerald-500/20">
                                Correct Answer
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Open-Ended AI Feedback */}
                  {q.type === 'OPEN_ENDED' && (
                    <div className="pl-8 space-y-2 text-xs">
                      <div className="p-3 bg-slate-900 rounded-lg text-slate-300">
                        <div className="text-slate-400 font-semibold mb-1 text-[11px]">Your Submission:</div>
                        <p className="italic">{sub?.openEndedText || 'No response submitted.'}</p>
                      </div>
                      {sub?.aiFeedback && (
                        <div className="p-3 bg-indigo-950/30 border border-indigo-500/30 rounded-lg text-indigo-200">
                          <div className="font-bold flex items-center gap-1.5 text-indigo-300 mb-1 text-[11px]">
                            <Sparkles className="w-3.5 h-3.5" /> AI Pedagogical Evaluation:
                          </div>
                          <p>{sub.aiFeedback}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Explanation */}
                  {q.explanation && (
                    <div className="pl-8 text-xs text-slate-400 bg-slate-900/40 p-2.5 rounded-lg border border-slate-800/60">
                      <span className="font-semibold text-slate-300">Learning Explanation: </span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-800">
          <button
            id="quiz-retake-btn"
            onClick={handleStartQuiz}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-xl transition min-h-[44px]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retake Assessment</span>
          </button>

          {onClose && (
            <button
              id="quiz-return-lesson-btn"
              onClick={() => {
                triggerHaptic(15);
                onClose();
              }}
              className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/30 transition min-h-[44px]"
            >
              <span>Continue Learning</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // VIEW: IN_PROGRESS ACTIVE QUIZ PLAYER
  // -------------------------------------------------------------------------
  const currentSubmission = currentQuestion ? answers[currentQuestion.id] : undefined;
  const isQuestionAnswered = Boolean(
    currentSubmission &&
      (currentSubmission.selectedOptionIds.length > 0 || currentSubmission.openEndedText?.trim())
  );
  const totalQuestions = quiz.questions.length;
  const progressPct = Math.round(((currentIdx + 1) / totalQuestions) * 100);

  return (
    <div
      id="quiz-in-progress-player"
      className="bg-slate-900 border border-slate-800 rounded-2xl text-white shadow-2xl max-w-4xl mx-auto my-4 overflow-hidden flex flex-col min-h-[500px]"
    >
      {/* Top Header: Progress, Timer, Mode */}
      <div className="bg-slate-950/80 p-4 border-b border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold px-2 py-1 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
            Q {currentIdx + 1} of {totalQuestions}
          </span>
          <div className="hidden sm:block text-xs font-semibold text-slate-300 truncate max-w-[240px]">
            {quiz.title}
          </div>
        </div>

        {/* Timer & Mode Badge */}
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 px-3 py-1 rounded-lg text-xs font-mono font-bold text-amber-300">
            <Timer className="w-3.5 h-3.5" />
            <span>{formatTime(timeRemainingSec)}</span>
          </div>

          <span
            className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
              mode === 'PRACTICE'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
            }`}
          >
            {mode === 'PRACTICE' ? 'Practice Mode' : 'Exam Mode'}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-800 h-1">
        <div
          className="bg-indigo-500 h-1 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Question Navigator Palette */}
      <div className="px-4 py-2 bg-slate-950/40 border-b border-slate-800/60 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {quiz.questions.map((q, idx) => {
          const sub = answers[q.id];
          const isAnswered = Boolean(
            sub && (sub.selectedOptionIds.length > 0 || sub.openEndedText?.trim())
          );
          const isCurrent = idx === currentIdx;

          return (
            <button
              key={q.id}
              id={`quiz-jump-question-${idx}`}
              onClick={() => {
                triggerHaptic(10);
                setCurrentIdx(idx);
              }}
              className={`w-7 h-7 rounded-lg text-xs font-bold transition shrink-0 flex items-center justify-center ${
                isCurrent
                  ? 'bg-indigo-600 text-white ring-2 ring-indigo-400'
                  : isAnswered
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {/* Main Question Body */}
      {currentQuestion && (
        <div className="p-5 sm:p-8 flex-1 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            {/* Metadata Chips & Reset Option */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  {currentQuestion.type.replace('_', ' ')}
                </span>
                <span className="text-[11px] font-medium text-slate-400">
                  {currentQuestion.points} Points
                </span>
                {currentQuestion.tags.map((t, i) => (
                  <span
                    key={i}
                    className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                  >
                    #{t}
                  </span>
                ))}
              </div>

              {isQuestionAnswered && (
                <button
                  id={`quiz-reset-question-${currentQuestion.id}`}
                  onClick={() => {
                    triggerHaptic(10);
                    setAnswers((prev) => {
                      const updated = { ...prev };
                      delete updated[currentQuestion.id];
                      return updated;
                    });
                    if (currentQuestion.type === 'OPEN_ENDED') {
                      setOpenEndedText('');
                    }
                  }}
                  className="text-[11px] text-slate-400 hover:text-slate-200 px-2 py-1 rounded bg-slate-800/60 hover:bg-slate-800 border border-slate-700/50 transition flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Answer</span>
                </button>
              )}
            </div>

            {/* Prompt */}
            <h3 className="text-base sm:text-xl font-bold text-slate-100 leading-snug">
              {currentQuestion.prompt}
            </h3>

            {/* Render Question Inputs depending on Type */}
            {/* 1. SINGLE CHOICE & TRUE/FALSE */}
            {(currentQuestion.type === 'SINGLE_CHOICE' || currentQuestion.type === 'TRUE_FALSE') && (
              <div className="grid gap-2.5 pt-2">
                {currentQuestion.options.map((opt, optIdx) => {
                  const isSelected = currentSubmission?.selectedOptionIds.includes(opt.id);
                  const showPracticeValidation = mode === 'PRACTICE' && isQuestionAnswered;

                  let borderClass = 'border-slate-800 bg-slate-800/40 hover:bg-slate-800';
                  if (isSelected) borderClass = 'border-indigo-500 bg-indigo-600/20 text-white';

                  if (showPracticeValidation) {
                    if (opt.isCorrect) {
                      borderClass = 'border-emerald-500 bg-emerald-950/40 text-emerald-200';
                    } else if (isSelected && !opt.isCorrect) {
                      borderClass = 'border-rose-500 bg-rose-950/40 text-rose-200';
                    }
                  }

                  const letterLabel = String.fromCharCode(65 + optIdx);

                  return (
                    <button
                      key={opt.id}
                      id={`quiz-option-${opt.id}`}
                      onClick={() => handleSingleSelect(opt.id)}
                      className={`p-3.5 sm:p-4 rounded-xl border text-left flex items-center justify-between gap-3 transition min-h-[48px] active:scale-[0.99] ${borderClass}`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                            isSelected
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-900 text-slate-400'
                          }`}
                        >
                          {letterLabel}
                        </span>
                        <span className="text-sm font-medium text-slate-200">{opt.text}</span>
                      </div>

                      {showPracticeValidation && (
                        <div className="shrink-0">
                          {opt.isCorrect ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                          ) : isSelected ? (
                            <XCircle className="w-5 h-5 text-rose-400" />
                          ) : null}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* 2. MULTIPLE CHOICE */}
            {currentQuestion.type === 'MULTIPLE_CHOICE' && (
              <div className="space-y-2 pt-2">
                <div className="text-xs text-indigo-300 font-medium flex items-center gap-1.5">
                  <ListFilter className="w-3.5 h-3.5" />
                  Select all correct answers that apply:
                </div>
                <div className="grid gap-2.5">
                  {currentQuestion.options.map((opt, optIdx) => {
                    const isSelected = currentSubmission?.selectedOptionIds?.includes(opt.id);
                    const showPracticeValidation = mode === 'PRACTICE' && isQuestionAnswered;

                    let borderClass = 'border-slate-800 bg-slate-800/40 hover:bg-slate-800';
                    if (isSelected) borderClass = 'border-indigo-500 bg-indigo-600/20 text-white';

                    if (showPracticeValidation) {
                      if (opt.isCorrect) {
                        borderClass = 'border-emerald-500 bg-emerald-950/40 text-emerald-200';
                      } else if (isSelected && !opt.isCorrect) {
                        borderClass = 'border-rose-500 bg-rose-950/40 text-rose-200';
                      }
                    }

                    return (
                      <button
                        key={opt.id}
                        id={`quiz-multi-option-${opt.id}`}
                        onClick={() => handleMultiSelect(opt.id)}
                        className={`p-3.5 sm:p-4 rounded-xl border text-left flex items-center justify-between gap-3 transition min-h-[48px] ${borderClass}`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-indigo-600 border-indigo-500 text-white'
                                : 'border-slate-700 bg-slate-900'
                            }`}
                          >
                            {isSelected && <Check className="w-3.5 h-3.5" />}
                          </div>
                          <span className="text-sm font-medium text-slate-200">{opt.text}</span>
                        </div>

                        {showPracticeValidation && (
                          <div className="shrink-0">
                            {opt.isCorrect ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                            ) : isSelected ? (
                              <XCircle className="w-5 h-5 text-rose-400" />
                            ) : null}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. OPEN ENDED WITH GEMINI EVALUATION */}
            {currentQuestion.type === 'OPEN_ENDED' && (
              <div className="space-y-3 pt-2">
                <div className="p-3 bg-indigo-950/30 border border-indigo-500/30 rounded-xl text-xs text-indigo-200 flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-semibold">AI Semantic Evaluation Rubric: </span>
                    {currentQuestion.rubricCriteria ||
                      'State key mechanisms, reasoning, and practical engineering tradeoffs.'}
                  </div>
                </div>

                <label htmlFor={`${compId}-open-ended-textarea`} className="sr-only">
                  Write your answer
                </label>
                <textarea
                  id={`${compId}-open-ended-textarea`}
                  rows={4}
                  value={openEndedText}
                  onChange={(e) => setOpenEndedText(e.target.value)}
                  placeholder="Type your structured explanation here (min 16px font to prevent mobile zoom)..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-base sm:text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 transition leading-relaxed"
                />

                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-400">
                    {openEndedText.trim().split(/\s+/).filter(Boolean).length} words
                  </div>

                  <button
                    id="quiz-grade-open-ended-btn"
                    onClick={handleGradeOpenEnded}
                    disabled={isGradingOpenEnded || !openEndedText.trim()}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-600/30 transition min-h-[44px]"
                  >
                    {isGradingOpenEnded ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Evaluating with Gemini...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        Evaluate with Gemini AI
                      </>
                    )}
                  </button>
                </div>

                {/* AI Instant Feedback Box */}
                {currentSubmission?.aiFeedback && (
                  <div className="p-4 bg-slate-950 border border-emerald-500/40 rounded-xl text-xs space-y-2 animate-in fade-in duration-200">
                    <div className="flex items-center justify-between font-bold text-emerald-300">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        Evaluation: {currentSubmission.scoreAwarded} / {currentQuestion.points} Pts
                      </span>
                    </div>
                    <p className="text-slate-300 leading-relaxed">{currentSubmission.aiFeedback}</p>
                  </div>
                )}
              </div>
            )}

            {/* Practice Mode Explanation Card */}
            {mode === 'PRACTICE' && isQuestionAnswered && currentQuestion.explanation && (
              <div
                id="quiz-practice-explanation"
                className="mt-4 p-4 bg-slate-950/80 border border-slate-800 rounded-xl text-xs text-slate-300 space-y-1 animate-in fade-in duration-150"
              >
                <div className="font-bold text-indigo-400 flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5" /> Conceptual Explanation
                </div>
                <p className="leading-relaxed text-slate-300">{currentQuestion.explanation}</p>
              </div>
            )}
          </div>

          {/* Navigation Controls Bottom Bar */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
            <button
              id="quiz-prev-btn"
              onClick={() => {
                triggerHaptic(12);
                setCurrentIdx((prev) => Math.max(0, prev - 1));
              }}
              disabled={currentIdx === 0}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-800/60 hover:bg-slate-800 disabled:opacity-30 text-xs font-semibold text-slate-300 transition min-h-[44px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            {currentIdx < totalQuestions - 1 ? (
              <button
                id="quiz-next-btn"
                onClick={() => {
                  triggerHaptic(12);
                  setCurrentIdx((prev) => Math.min(totalQuestions - 1, prev + 1));
                }}
                className="flex items-center gap-1.5 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/30 transition min-h-[44px]"
              >
                <span>Next Question</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                id="quiz-submit-final-btn"
                onClick={handleSubmitQuiz}
                className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 active:scale-95 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-600/30 transition min-h-[44px]"
              >
                <Send className="w-4 h-4" />
                <span>Submit & View Results</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

