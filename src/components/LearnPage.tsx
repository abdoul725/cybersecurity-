import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  ArrowLeft,
  ArrowRight,
  Award,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { LearningModule } from '../types';

interface QuizResultState {
  scorePercent: number;
  passed: boolean;
  newBadges: string[];
  results: Array<{
    questionIndex: number;
    selected: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
  }>;
}

// Safe lightweight prose renderer (no dangerouslySetInnerHTML)
const SafeLessonContent: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split('\n');

  const renderInline = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={i} className="font-semibold text-slate-100">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={i}
            className="font-mono-code text-xs px-1.5 py-0.5 rounded bg-[#0F172A] border border-[#334155] text-[#38BDF8]"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-3 text-sm sm:text-base text-slate-300 leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        if (trimmed.startsWith('### ')) {
          return (
            <h3 key={idx} className="text-lg font-bold text-slate-50 pt-3">
              {trimmed.slice(4)}
            </h3>
          );
        }
        if (trimmed.startsWith('- ')) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-2">
              <span className="text-[#38BDF8] mt-1.5 text-xs">•</span>
              <span>{renderInline(trimmed.slice(2))}</span>
            </div>
          );
        }
        if (/^\d+\.\s/.test(trimmed)) {
          const match = trimmed.match(/^(\d+\.)\s(.*)$/);
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-2">
              <span className="font-mono-code text-xs font-semibold text-[#38BDF8] mt-1">
                {match?.[1]}
              </span>
              <span>{renderInline(match?.[2] ?? trimmed)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInline(trimmed)}</p>;
      })}
    </div>
  );
};

export const LearnPage: React.FC = () => {
  const { apiFetch, updateProfileLocally, refreshMe } = useAuth();
  const [modules, setModules] = useState<LearningModule[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'lesson' | 'quiz'>('lesson');
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizResult, setQuizResult] = useState<QuizResultState | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadModules = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/modules');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load modules.');
      setModules(data.modules ?? []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load modules.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModules();
  }, []);

  const activeModule = modules.find((m) => m.id === selectedId) || null;

  const openModule = (mod: LearningModule) => {
    setSelectedId(mod.id);
    setViewMode('lesson');
    setAnswers({});
    setQuizResult(null);
    setError(null);
  };

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModule) return;

    const orderedAnswers = activeModule.quizQuestions.map((_, idx) => answers[idx]);
    if (orderedAnswers.some((v) => v === undefined)) {
      setError('Please answer all 3 questions before submitting.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/modules/${activeModule.id}/submit-quiz`, {
        method: 'POST',
        body: JSON.stringify({ answers: orderedAnswers }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Quiz submission failed.');

      setQuizResult({
        scorePercent: data.scorePercent,
        passed: data.passed,
        newBadges: data.newBadges ?? [],
        results: data.results ?? [],
      });

      if (data.profile) {
        updateProfileLocally(data.profile);
      }
      await refreshMe();
      await loadModules();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Quiz submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-8 text-sm text-slate-400">
        Loading micro-learning modules...
      </div>
    );
  }

  if (activeModule) {
    return (
      <div className="max-w-4xl space-y-6">
        <button
          type="button"
          onClick={() => setSelectedId(null)}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-[#38BDF8]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to all modules</span>
        </button>

        <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#334155]">
            <div>
              <div className="text-xs text-[#38BDF8] mb-1">
                {activeModule.category} · {activeModule.durationMins} min read
              </div>
              <h1 className="text-2xl font-bold text-slate-50 tracking-tight">
                {activeModule.title}
              </h1>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0F172A] border border-[#334155]">
              <button
                type="button"
                onClick={() => setViewMode('lesson')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                  viewMode === 'lesson'
                    ? 'bg-[#38BDF8] text-[#0F172A] font-semibold'
                    : 'text-slate-300'
                }`}
              >
                Lesson
              </button>
              <button
                type="button"
                onClick={() => setViewMode('quiz')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                  viewMode === 'quiz'
                    ? 'bg-[#38BDF8] text-[#0F172A] font-semibold'
                    : 'text-slate-300'
                }`}
              >
                3-Question Quiz
              </button>
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/40 px-4 py-3 text-sm text-red-200">
              {error}
            </div>
          )}

          {viewMode === 'lesson' ? (
            <div className="pt-6 space-y-6">
              <SafeLessonContent content={activeModule.contentMarkdown} />
              <div className="pt-6 border-t border-[#334155] flex justify-end">
                <button
                  type="button"
                  onClick={() => setViewMode('quiz')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#38BDF8] text-[#0F172A] text-sm font-semibold hover:bg-[#7DD3FC]"
                >
                  <span>Take Module Quiz</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitQuiz} className="pt-6 space-y-6">
              {activeModule.quizQuestions.map((q, qIdx) => {
                const graded = quizResult?.results.find((r) => r.questionIndex === qIdx);
                return (
                  <div
                    key={qIdx}
                    className="rounded-xl bg-[#0F172A] border border-[#334155] p-5 space-y-3"
                  >
                    <div className="text-sm font-semibold text-slate-100">
                      {qIdx + 1}. {q.question}
                    </div>
                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const selected = answers[qIdx] === optIdx;
                        const isCorrectOpt = graded?.correctIndex === optIdx;
                        const isWrongSelected = graded && selected && !graded.isCorrect;

                        return (
                          <label
                            key={optIdx}
                            className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer text-sm transition-colors ${
                              graded
                                ? isCorrectOpt
                                  ? 'border-[#10B981]/60 bg-[#10B981]/10 text-emerald-200'
                                  : isWrongSelected
                                  ? 'border-[#EF4444]/60 bg-[#EF4444]/10 text-red-200'
                                  : 'border-[#334155] text-slate-400'
                                : selected
                                ? 'border-[#38BDF8] bg-[#38BDF8]/10 text-slate-50'
                                : 'border-[#334155] hover:border-slate-500 text-slate-300'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`q-${qIdx}`}
                              checked={selected}
                              disabled={Boolean(quizResult)}
                              onChange={() =>
                                setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                              }
                              className="mt-1 accent-[#38BDF8]"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>

                    {graded && (
                      <div className="pt-2 text-xs text-slate-300 flex items-start gap-2">
                        {graded.isCorrect ? (
                          <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
                        )}
                        <span>{graded.explanation}</span>
                      </div>
                    )}
                  </div>
                );
              })}

              {quizResult ? (
                <div
                  className={`rounded-xl p-5 border ${
                    quizResult.passed
                      ? 'bg-[#10B981]/10 border-[#10B981]/50'
                      : 'bg-[#F59E0B]/10 border-[#F59E0B]/50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-50">
                        Quiz Score: <span className="font-mono-code tabular-nums">{quizResult.scorePercent}%</span> —{' '}
                        {quizResult.passed ? 'Module Completed!' : 'Try Again (67% required)'}
                      </h3>
                      {quizResult.newBadges.length > 0 && (
                        <p className="text-xs text-[#38BDF8] mt-1 flex items-center gap-1.5 font-semibold">
                          <Award className="w-4 h-4" />
                          <span>Unlocked Badge: {quizResult.newBadges.join(', ')}</span>
                        </p>
                      )}
                    </div>

                    {!quizResult.passed ? (
                      <button
                        type="button"
                        onClick={() => {
                          setQuizResult(null);
                          setAnswers({});
                        }}
                        className="px-4 py-2 rounded-lg bg-[#38BDF8] text-[#0F172A] text-xs font-semibold"
                      >
                        Retake Quiz
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSelectedId(null)}
                        className="px-4 py-2 rounded-lg bg-[#38BDF8] text-[#0F172A] text-xs font-semibold"
                      >
                        Back to Hub
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-lg bg-[#38BDF8] text-[#0F172A] text-sm font-semibold hover:bg-[#7DD3FC] disabled:opacity-60"
                >
                  {submitting ? 'Grading Quiz...' : 'Submit Quiz Answers'}
                </button>
              )}
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-50 tracking-tight">Micro-Learning Hub</h1>
        <p className="text-sm text-slate-400 mt-1">
          Complete practical lessons tailored to Nigerian banking, telco, and messaging safety.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {modules.map((mod, idx) => {
          const completed = Boolean(mod.progress?.completed);
          return (
            <div
              key={mod.id}
              className="rounded-xl bg-[#1E293B] border border-[#334155] p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-3">
                  <span>
                    0{idx + 1}. {mod.category} ·{' '}
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3.5 h-3.5 inline" /> {mod.durationMins} min
                    </span>
                  </span>
                  {completed ? (
                    <span className="inline-flex items-center gap-1 text-[#10B981] font-medium">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Completed ({mod.progress?.quizScore}%)</span>
                    </span>
                  ) : (
                    <span className="text-slate-400">Not started</span>
                  )}
                </div>

                <h2 className="text-lg font-semibold text-slate-50 mb-2">{mod.title}</h2>
                <p className="text-sm text-slate-300 leading-relaxed">{mod.summary}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-[#334155] flex items-center justify-between">
                <span className="text-xs text-slate-400 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>{mod.quizQuestions.length} Quiz Questions</span>
                </span>
                <button
                  type="button"
                  onClick={() => openModule(mod)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#38BDF8] text-[#0F172A] text-xs font-semibold hover:bg-[#7DD3FC] whitespace-nowrap"
                >
                  <span>{completed ? 'Review Module' : 'Start Lesson'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
