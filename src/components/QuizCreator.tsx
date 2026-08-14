import React, { useState, useId } from 'react';
import {
  Sparkles,
  Plus,
  Trash2,
  Save,
  Check,
  Brain,
  Sliders,
  FileText,
  Loader2,
  Layers,
  BookOpen,
  CheckCircle2,
} from 'lucide-react';
import { Course, Difficulty, Question, QuestionType, Quiz } from '../types';
import { generateQuizFromText } from '../lib/gemini';

interface QuizCreatorProps {
  courses: Course[];
  onQuizCreated: (quiz: Quiz, targetCourseId?: string, targetLessonId?: string) => void;
  onCancel?: () => void;
}

export const QuizCreator: React.FC<QuizCreatorProps> = ({
  courses,
  onQuizCreated,
  onCancel,
}) => {
  const compId = useId();
  const [creationMode, setCreationMode] = useState<'AI' | 'MANUAL'>('AI');

  // Course Target
  const [selectedCourseId, setSelectedCourseId] = useState<string>(courses[0]?.id || '');
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');

  // AI Generator Form State
  const [sourceText, setSourceText] = useState<string>('');
  const [topic, setTopic] = useState<string>('Deep Learning & Neural Network Optimization');
  const [difficulty, setDifficulty] = useState<Difficulty>('INTERMEDIATE');
  const [questionCount, setQuestionCount] = useState<number>(4);
  const [selectedQuestionTypes, setSelectedQuestionTypes] = useState<QuestionType[]>([
    'SINGLE_CHOICE',
    'MULTIPLE_CHOICE',
    'TRUE_FALSE',
    'OPEN_ENDED',
  ]);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  // Generated / Manual Quiz Draft
  const [quizTitle, setQuizTitle] = useState<string>('AI Architecture Assessment');
  const [quizDescription, setQuizDescription] = useState<string>(
    'Comprehensive evaluation on modern AI system design and structured schema execution.'
  );
  const [passingScorePct, setPassingScorePct] = useState<number>(70);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number>(5);
  const [questions, setQuestions] = useState<Question[]>([
    {
      id: 'q-manual-1',
      order: 1,
      type: 'SINGLE_CHOICE',
      prompt: 'What is the primary benefit of using responseSchema in @google/genai?',
      points: 10,
      difficulty: 'INTERMEDIATE',
      tags: ['Schema', 'SDK'],
      explanation: 'It forces the LLM to output valid, strongly-typed JSON matching the declared schema.',
      options: [
        { id: 'opt-1', text: 'Deterministic, strongly typed JSON responses', isCorrect: true, order: 1 },
        { id: 'opt-2', text: 'Faster internet connection', isCorrect: false, order: 2 },
        { id: 'opt-3', text: 'Elimination of server-side code', isCorrect: false, order: 3 },
      ],
    },
  ]);

  // Sync lessons dropdown when course changes
  const activeCourse = courses.find((c) => c.id === selectedCourseId);
  const allLessons = activeCourse?.modules.flatMap((m) => m.lessons) || [];

  // Handle Preset Fill from Lesson
  const handleSelectLessonContext = (lessonId: string) => {
    setSelectedLessonId(lessonId);
    const lesson = allLessons.find((l) => l.id === lessonId);
    if (lesson) {
      setTopic(lesson.title);
      setSourceText(lesson.contentMarkdown);
      setQuizTitle(`Assessment: ${lesson.title}`);
    }
  };

  // Toggle question type selection
  const handleToggleQuestionType = (t: QuestionType) => {
    if (selectedQuestionTypes.includes(t)) {
      if (selectedQuestionTypes.length > 1) {
        setSelectedQuestionTypes(selectedQuestionTypes.filter((item) => item !== t));
      }
    } else {
      setSelectedQuestionTypes([...selectedQuestionTypes, t]);
    }
  };

  // Run AI Generation
  const handleGenerateQuiz = async () => {
    setIsGenerating(true);
    setGenerationError(null);

    try {
      const result = await generateQuizFromText({
        sourceText,
        topic,
        difficulty,
        questionCount,
        questionTypes: selectedQuestionTypes,
      });

      setQuizTitle(result.title || `Assessment on ${topic}`);
      setQuizDescription(result.description || '');
      setPassingScorePct(result.passingScorePct || 70);
      setTimeLimitMinutes(result.timeLimitSec ? Math.round(result.timeLimitSec / 60) : 5);

      const formattedQuestions: Question[] = result.questions.map((q, idx) => ({
        id: `gen-q-${Date.now()}-${idx}`,
        order: idx + 1,
        type: q.type,
        prompt: q.prompt,
        points: q.points || 10,
        difficulty: q.difficulty || difficulty,
        tags: q.tags || ['General'],
        explanation: q.explanation || '',
        rubricCriteria: q.rubricCriteria,
        sampleAnswer: q.sampleAnswer,
        options: (q.options || []).map((o, optIdx) => ({
          id: `gen-opt-${Date.now()}-${idx}-${optIdx}`,
          text: o.text,
          isCorrect: o.isCorrect,
          explanation: o.explanation,
          order: optIdx + 1,
        })),
      }));

      setQuestions(formattedQuestions);
    } catch (err: any) {
      console.error('Quiz generation error:', err);
      setGenerationError(err.message || 'Failed to generate quiz. Please verify prompt content.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Add Manual Question
  const handleAddManualQuestion = () => {
    const newQ: Question = {
      id: `manual-q-${Date.now()}`,
      order: questions.length + 1,
      type: 'SINGLE_CHOICE',
      prompt: 'Enter question prompt...',
      points: 10,
      difficulty: 'INTERMEDIATE',
      tags: ['Concept'],
      explanation: 'Pedagogical explanation for student understanding...',
      options: [
        { id: `opt-${Date.now()}-1`, text: 'Correct Option', isCorrect: true, order: 1 },
        { id: `opt-${Date.now()}-2`, text: 'Distractor Option A', isCorrect: false, order: 2 },
        { id: `opt-${Date.now()}-3`, text: 'Distractor Option B', isCorrect: false, order: 3 },
      ],
    };
    setQuestions([...questions, newQ]);
  };

  // Remove Question
  const handleRemoveQuestion = (qId: string) => {
    setQuestions(questions.filter((q) => q.id !== qId));
  };

  // Save Quiz to App State
  const handleSaveAndDeploy = () => {
    const finalQuiz: Quiz = {
      id: `quiz-${Date.now()}`,
      title: quizTitle,
      description: quizDescription,
      passingScorePct,
      timeLimitSec: timeLimitMinutes * 60,
      difficulty,
      isAIGenerated: creationMode === 'AI',
      aiPromptSource: sourceText || topic,
      courseId: selectedCourseId,
      lessonId: selectedLessonId || undefined,
      questions,
    };

    onQuizCreated(finalQuiz, selectedCourseId, selectedLessonId);
  };

  return (
    <div
      id="quiz-creator-container"
      className="max-w-6xl mx-auto p-4 sm:p-6 text-white space-y-6 animate-in fade-in duration-200"
    >
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-amber-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-amber-500/20">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black">AI Assessment & Quiz Studio</h2>
            <p className="text-xs text-slate-400">
              Generate curriculum-aligned assessments with Gemini or author custom question banks
            </p>
          </div>
        </div>

        {/* Mode Toggle */}
        <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 self-start sm:self-auto">
          <button
            id="quiz-creator-mode-ai-btn"
            onClick={() => setCreationMode('AI')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition min-h-[38px] ${
              creationMode === 'AI'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>AI One-Click Generator</span>
          </button>
          <button
            id="quiz-creator-mode-manual-btn"
            onClick={() => setCreationMode('MANUAL')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition min-h-[38px] ${
              creationMode === 'MANUAL'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Manual Authoring</span>
          </button>
        </div>
      </div>

      {/* Target Course & Lesson Placement */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`${compId}-target-course-select`} className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
            Target Course
          </label>
          <select
            id={`${compId}-target-course-select`}
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 transition min-h-[44px]"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${compId}-target-lesson-select`} className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
            Attach to Lesson (Optional)
          </label>
          <select
            id={`${compId}-target-lesson-select`}
            value={selectedLessonId}
            onChange={(e) => handleSelectLessonContext(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 transition min-h-[44px]"
          >
            <option value="">-- General Course Assessment --</option>
            {allLessons.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mode 1: AI Generator Options */}
      {creationMode === 'AI' && (
        <div className="bg-slate-900 border border-indigo-500/40 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-indigo-400" />
              <h3 className="font-bold text-sm sm:text-base text-indigo-200">
                Gemini Prompt & Generation Parameters
              </h3>
            </div>
            <span className="text-xs text-indigo-300/80 font-mono">gemini-3.7-flash</span>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor={`${compId}-topic-input`} className="block text-xs font-semibold text-slate-300 mb-1">
                Assessment Topic
              </label>
              <input
                id={`${compId}-topic-input`}
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Asynchronous State Machines & Semantic Grading"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 transition min-h-[44px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor={`${compId}-difficulty-select`} className="block text-xs font-semibold text-slate-300 mb-1">
                  Difficulty
                </label>
                <select
                  id={`${compId}-difficulty-select`}
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 transition min-h-[44px]"
                >
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                </select>
              </div>

              <div>
                <label htmlFor={`${compId}-question-count-select`} className="block text-xs font-semibold text-slate-300 mb-1">
                  Total Questions
                </label>
                <select
                  id={`${compId}-question-count-select`}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 transition min-h-[44px]"
                >
                  <option value={3}>3 Questions</option>
                  <option value={4}>4 Questions</option>
                  <option value={5}>5 Questions</option>
                  <option value={8}>8 Questions</option>
                  <option value={10}>10 Questions</option>
                </select>
              </div>
            </div>
          </div>

          {/* Question Types Checkboxes */}
          <div>
            <div className="block text-xs font-semibold text-slate-300 mb-2">
              Allowed Question Formats:
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'SINGLE_CHOICE', label: 'Single Choice (MCQ)' },
                  { id: 'MULTIPLE_CHOICE', label: 'Multi-Select (MCQ)' },
                  { id: 'TRUE_FALSE', label: 'True / False' },
                  { id: 'OPEN_ENDED', label: 'AI Graded Open-Ended' },
                ] as { id: QuestionType; label: string }[]
              ).map((type) => {
                const isSelected = selectedQuestionTypes.includes(type.id);
                return (
                  <button
                    key={type.id}
                    id={`filter-qtype-${type.id.toLowerCase()}`}
                    type="button"
                    onClick={() => handleToggleQuestionType(type.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition min-h-[38px] ${
                      isSelected
                        ? 'bg-indigo-600/30 border-indigo-500 text-indigo-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                    <span>{type.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Source Text / Lesson Notes Area */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor={`${compId}-source-notes-textarea`} className="text-xs font-semibold text-slate-300">
                Source Lesson Content or Raw Lecture Notes (Optional)
              </label>
              <span className="text-[11px] text-slate-400">
                {sourceText.length} characters
              </span>
            </div>
            <textarea
              id={`${compId}-source-notes-textarea`}
              rows={4}
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              placeholder="Paste lesson text, lecture notes, or syllabus excerpts here for hyper-targeted questions..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 transition leading-relaxed font-mono"
            />
          </div>

          {generationError && (
            <div className="p-3.5 bg-rose-950/40 border border-rose-500/40 rounded-xl text-xs text-rose-300">
              {generationError}
            </div>
          )}

          {/* Generate Button */}
          <button
            id="quiz-execute-generation-btn"
            onClick={handleGenerateQuiz}
            disabled={isGenerating || (!topic && !sourceText)}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-sky-500 hover:from-indigo-500 hover:to-sky-400 disabled:opacity-50 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-indigo-600/30 transition min-h-[48px]"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Crafting Structured Assessment with Gemini...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>Generate Assessment ({questionCount} Questions)</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Quiz Metadata & Settings */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
        <h3 className="font-bold text-sm text-slate-300 uppercase tracking-wider">
          Assessment Metadata & Configurations
        </h3>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${compId}-quiz-title-input`} className="block text-xs font-semibold text-slate-400 mb-1">
              Assessment Title
            </label>
            <input
              id={`${compId}-quiz-title-input`}
              type="text"
              value={quizTitle}
              onChange={(e) => setQuizTitle(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${compId}-passing-score-input`} className="block text-xs font-semibold text-slate-400 mb-1">
                Pass Threshold (%)
              </label>
              <input
                id={`${compId}-passing-score-input`}
                type="number"
                value={passingScorePct}
                onChange={(e) => setPassingScorePct(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label htmlFor={`${compId}-time-limit-input`} className="block text-xs font-semibold text-slate-400 mb-1">
                Time Limit (Mins)
              </label>
              <input
                id={`${compId}-time-limit-input`}
                type="number"
                value={timeLimitMinutes}
                onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        <div>
          <label htmlFor={`${compId}-quiz-desc-input`} className="block text-xs font-semibold text-slate-400 mb-1">
            Description
          </label>
          <input
            id={`${compId}-quiz-desc-input`}
            type="text"
            value={quizDescription}
            onChange={(e) => setQuizDescription(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Questions List / Editor */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-400" />
            <h3 className="font-bold text-base text-slate-200">
              Questions ({questions.length})
            </h3>
          </div>

          <button
            id="quiz-add-manual-q-btn"
            onClick={handleAddManualQuestion}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 rounded-xl border border-slate-700 transition min-h-[40px]"
          >
            <Plus className="w-4 h-4 text-indigo-400" />
            <span>Add Question</span>
          </button>
        </div>

        <div className="space-y-4">
          {questions.map((q, idx) => (
            <div
              key={q.id}
              id={`editor-question-card-${idx}`}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-indigo-600/30 text-indigo-300 font-bold text-xs flex items-center justify-center border border-indigo-500/30">
                    {idx + 1}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {q.type.replace('_', ' ')}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="text-xs text-slate-400 font-medium">
                    {q.points} Pts
                  </div>
                  <button
                    id={`delete-question-btn-${idx}`}
                    onClick={() => handleRemoveQuestion(q.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
                    title="Remove Question"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Prompt Input */}
              <div>
                <label htmlFor={`${compId}-prompt-input-${idx}`} className="block text-xs font-semibold text-slate-400 mb-1">
                  Question Prompt
                </label>
                <input
                  id={`${compId}-prompt-input-${idx}`}
                  type="text"
                  value={q.prompt}
                  onChange={(e) => {
                    const updated = [...questions];
                    updated[idx].prompt = e.target.value;
                    setQuestions(updated);
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Options Editor */}
              {q.options.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-400">Options:</div>
                  <div className="grid gap-2">
                    {q.options.map((opt, optIdx) => (
                      <div
                        key={opt.id}
                        className={`p-2.5 rounded-xl border flex items-center gap-3 ${
                          opt.isCorrect
                            ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                            : 'bg-slate-950 border-slate-800 text-slate-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={opt.isCorrect}
                          onChange={(e) => {
                            const updated = [...questions];
                            if (q.type === 'SINGLE_CHOICE' || q.type === 'TRUE_FALSE') {
                              updated[idx].options.forEach((o) => (o.isCorrect = false));
                            }
                            updated[idx].options[optIdx].isCorrect = e.target.checked;
                            setQuestions(updated);
                          }}
                          className="w-4 h-4 rounded text-indigo-600"
                          title="Toggle isCorrect"
                        />
                        <input
                          type="text"
                          value={opt.text}
                          onChange={(e) => {
                            const updated = [...questions];
                            updated[idx].options[optIdx].text = e.target.value;
                            setQuestions(updated);
                          }}
                          className="flex-1 bg-transparent text-xs text-slate-200 focus:outline-none"
                        />
                        {opt.isCorrect && (
                          <span className="text-[10px] font-bold text-emerald-400 px-1.5 py-0.5 rounded bg-emerald-500/20">
                            Correct
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Open-Ended Rubric */}
              {q.type === 'OPEN_ENDED' && (
                <div className="space-y-2">
                  <label htmlFor={`${compId}-rubric-input-${idx}`} className="block text-xs font-semibold text-slate-400">
                    Grading Rubric Criteria (Target Answer Expectations)
                  </label>
                  <textarea
                    id={`${compId}-rubric-input-${idx}`}
                    rows={2}
                    value={q.rubricCriteria || ''}
                    onChange={(e) => {
                      const updated = [...questions];
                      updated[idx].rubricCriteria = e.target.value;
                      setQuestions(updated);
                    }}
                    placeholder="e.g. Must mention 1. Zero state leakage, 2. Strict schema typing..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              {/* Explanation Input */}
              <div>
                <label htmlFor={`${compId}-explanation-input-${idx}`} className="block text-xs font-semibold text-slate-400 mb-1">
                  Pedagogical Explanation
                </label>
                <input
                  id={`${compId}-explanation-input-${idx}`}
                  type="text"
                  value={q.explanation || ''}
                  onChange={(e) => {
                    const updated = [...questions];
                    updated[idx].explanation = e.target.value;
                    setQuestions(updated);
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Save Action Bar */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-800">
        {onCancel && (
          <button
            id="quiz-creator-cancel-btn"
            onClick={onCancel}
            className="px-5 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-slate-200 transition min-h-[44px]"
          >
            Cancel
          </button>
        )}

        <button
          id="quiz-creator-deploy-btn"
          onClick={handleSaveAndDeploy}
          disabled={questions.length === 0}
          className="flex items-center gap-2 px-8 py-3.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-600/30 transition min-h-[48px]"
        >
          <Save className="w-4 h-4" />
          <span>Save & Deploy Assessment to Course</span>
        </button>
      </div>
    </div>
  );
};
