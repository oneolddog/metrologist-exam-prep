import { useState, useEffect } from 'react';
import { CheckCircle2, XCircle, HelpCircle, RotateCcw, Award } from 'lucide-react';
import type { QuizQuestion } from '../types';

interface ChapterQuizProps {
  chapterId: string;
  questions: QuizQuestion[];
  onRecordMistake: (question: QuizQuestion, wrongSelected: string[]) => void;
}

interface QuestionAnswerState {
  selected: string[];
  submitted: boolean;
  status?: 'correct' | 'partial' | 'wrong';
}

function evaluateAnswers(
  selected: string[],
  correct: string[]
): 'correct' | 'partial' | 'wrong' {
  const sortedSel = [...selected].sort();
  const sortedCor = [...correct].sort();
  if (
    sortedSel.length === sortedCor.length &&
    sortedSel.every((v, i) => v === sortedCor[i])
  ) {
    return 'correct';
  }
  const hasAnyWrong = sortedSel.some((v) => !sortedCor.includes(v));
  if (!hasAnyWrong && sortedSel.length > 0 && sortedSel.length < sortedCor.length) {
    return 'partial';
  }
  return 'wrong';
}

export function ChapterQuiz({ chapterId, questions, onRecordMistake }: ChapterQuizProps) {
  const [answers, setAnswers] = useState<Record<string, QuestionAnswerState>>({});

  useEffect(() => {
    setAnswers({});
  }, [chapterId]);

  const answeredCount = Object.values(answers).filter((a) => a.submitted).length;
  const correctCount = Object.values(answers).filter((a) => a.status === 'correct').length;

  const handleSingleSelect = (q: QuizQuestion, optionKey: string) => {
    const existing = answers[q.id];
    if (existing?.submitted) return;

    const status = evaluateAnswers([optionKey], q.correctAnswers);
    setAnswers((prev) => ({
      ...prev,
      [q.id]: {
        selected: [optionKey],
        submitted: true,
        status,
      },
    }));

    if (status !== 'correct') {
      onRecordMistake(q, [optionKey]);
    }
  };

  const handleMultiToggle = (q: QuizQuestion, optionKey: string) => {
    const existing = answers[q.id];
    if (existing?.submitted) return;

    const prevSelected = existing?.selected ?? [];
    const nextSelected = prevSelected.includes(optionKey)
      ? prevSelected.filter((k) => k !== optionKey)
      : [...prevSelected, optionKey].sort();

    setAnswers((prev) => ({
      ...prev,
      [q.id]: {
        selected: nextSelected,
        submitted: false,
      },
    }));
  };

  const handleMultiSubmit = (q: QuizQuestion) => {
    const existing = answers[q.id];
    if (!existing || existing.selected.length === 0 || existing.submitted) return;

    const status = evaluateAnswers(existing.selected, q.correctAnswers);
    setAnswers((prev) => ({
      ...prev,
      [q.id]: {
        ...existing,
        submitted: true,
        status,
      },
    }));

    if (status !== 'correct') {
      onRecordMistake(q, existing.selected);
    }
  };

  const handleResetQuiz = () => {
    setAnswers({});
  };

  return (
    <section className="quiz-section" aria-label="随堂测验">
      <header className="quiz-header">
        <div>
          <h2 className="quiz-title">
            <Award size={23} style={{ color: 'var(--brand-primary)' }} />
            <span>随堂测验（模拟真实客观题）</span>
          </h2>
          <p className="quiz-subtitle">
            单选题点选项直接判对错；多选题勾完点“确认提交”。做错的题会自动收进顶部「错题本」！
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="quiz-score-pill">
            已做 {answeredCount} / {questions.length} 题 · 全对 {correctCount} 题
          </span>
          {answeredCount > 0 && (
            <button type="button" className="secondary-btn" onClick={handleResetQuiz}>
              <RotateCcw size={16} />
              <span>重做</span>
            </button>
          )}
        </div>
      </header>

      <div className="quiz-list">
        {questions.map((q, idx) => {
          const state = answers[q.id] ?? { selected: [], submitted: false };

          return (
            <article key={q.id} className="question-card">
              <div className="question-meta">
                <span className={`q-type-tag ${q.type}`}>
                  第 {idx + 1} 题 · {q.type === 'single' ? '单选题' : '多选题'}
                </span>
                <span className="q-point-tag">考点：{q.examPoint}</span>
              </div>

              <p className="question-stem">{q.stem}</p>

              <div className="options-list">
                {q.options.map((opt) => {
                  const isSelected = state.selected.includes(opt.key);
                  const isCorrectOpt = q.correctAnswers.includes(opt.key);

                  let btnClass = 'option-btn';
                  if (!state.submitted && isSelected) {
                    btnClass += ' selected';
                  } else if (state.submitted) {
                    if (isCorrectOpt) {
                      btnClass += ' correct';
                    } else if (isSelected && !isCorrectOpt) {
                      btnClass += ' wrong';
                    }
                  }

                  return (
                    <button
                      key={opt.key}
                      type="button"
                      className={btnClass}
                      disabled={state.submitted}
                      onClick={() =>
                        q.type === 'single'
                          ? handleSingleSelect(q, opt.key)
                          : handleMultiToggle(q, opt.key)
                      }
                    >
                      <span className="option-key">{opt.key}</span>
                      <span className="option-text">{opt.text}</span>
                    </button>
                  );
                })}
              </div>

              {q.type === 'multiple' && !state.submitted && (
                <div className="multi-submit-row">
                  <button
                    type="button"
                    className="primary-btn"
                    disabled={state.selected.length === 0}
                    style={{
                      opacity: state.selected.length === 0 ? 0.55 : 1,
                    }}
                    onClick={() => handleMultiSubmit(q)}
                  >
                    确认提交（已选 {state.selected.join('、') || '无'}）
                  </button>
                  <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    提示：多选题少选不扣光，错选得 0 分，拿不准的别硬凑！
                  </span>
                </div>
              )}

              {state.submitted && state.status && (
                <div className={`feedback-box ${state.status}`}>
                  <div className="feedback-title">
                    {state.status === 'correct' && (
                      <>
                        <CheckCircle2 size={20} />
                        <span>
                          答对啦！正确答案：{q.correctAnswers.join('、')}
                        </span>
                      </>
                    )}
                    {state.status === 'partial' && (
                      <>
                        <HelpCircle size={20} />
                        <span>
                          漏选了但没选错！（你选了 {state.selected.join('、')}，完整答案是{' '}
                          {q.correctAnswers.join('、')}；考场可保住 {state.selected.length * 0.5} 分，已同步记入错题本方便复习）
                        </span>
                      </>
                    )}
                    {state.status === 'wrong' && (
                      <>
                        <XCircle size={20} />
                        <span>
                          答错了（你选了 {state.selected.join('、')}，正确答案是{' '}
                          {q.correctAnswers.join('、')}，已自动加入顶部「错题本」）
                        </span>
                      </>
                    )}
                  </div>
                  <p className="feedback-text">
                    <strong>大白话解析：</strong>
                    {q.plainExplanation}
                  </p>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
