import { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  HelpCircle,
  RotateCcw,
  Award,
  AlertTriangle,
} from 'lucide-react';
import type { QuizQuestion } from '../types';
import { scoreQuestion, formatScore, type AnswerStatus } from '../utils/scoring';

interface ChapterQuizProps {
  chapterId: string;
  questions: QuizQuestion[];
  onRecordMistake: (question: QuizQuestion, wrongSelected: string[]) => void;
}

interface QuestionAnswerState {
  selected: string[];
  submitted: boolean;
  status?: AnswerStatus;
  earnedScore?: number;
}

export function ChapterQuiz({ questions, onRecordMistake }: ChapterQuizProps) {
  const [answers, setAnswers] = useState<Record<string, QuestionAnswerState>>({});

  const totalMaxScore = questions.reduce((sum, q) => sum + (q.type === 'single' ? 1 : 2), 0);
  const answeredCount = Object.values(answers).filter((a) => a.submitted).length;
  const totalEarnedScore = Object.values(answers).reduce(
    (sum, a) => sum + (a.submitted ? (a.earnedScore ?? 0) : 0),
    0
  );

  const handleSingleSelect = (q: QuizQuestion, optionKey: string) => {
    const existing = answers[q.id];
    if (existing?.submitted) return;

    const scored = scoreQuestion(q, [optionKey]);
    setAnswers((prev) => ({
      ...prev,
      [q.id]: {
        selected: [optionKey],
        submitted: true,
        status: scored.status,
        earnedScore: scored.earnedScore,
      },
    }));

    if (scored.status !== 'correct') {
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

    const scored = scoreQuestion(q, existing.selected);
    setAnswers((prev) => ({
      ...prev,
      [q.id]: {
        ...existing,
        submitted: true,
        status: scored.status,
        earnedScore: scored.earnedScore,
      },
    }));

    if (scored.status !== 'correct') {
      onRecordMistake(q, existing.selected);
    }
  };

  const handleResetQuiz = () => {
    setAnswers({});
  };

  const singleCount = questions.filter((q) => q.type === 'single').length;
  const multiCount = questions.filter((q) => q.type === 'multiple').length;

  return (
    <section className="quiz-section" aria-label="随堂测验">
      <header className="quiz-header">
        <div>
          <h2 className="quiz-title">
            <Award size={23} style={{ color: 'var(--brand-primary)' }} />
            <span>随堂测验（共 {questions.length} 题：{singleCount} 单选 + {multiCount} 多选）</span>
          </h2>
          <p className="quiz-subtitle">
            贴合真实考试规则：单选 1 分/题（点选项即判）；多选 2 分/题（少选且全对每项 0.5 分，错选 0 分）。错题和漏选题自动收进顶部「错题本」！
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className="quiz-score-pill">
            已做 {answeredCount}/{questions.length} 题 · 得分 {formatScore(totalEarnedScore)} /{' '}
            {totalMaxScore} 分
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
                  第 {idx + 1} 题 · {q.type === 'single' ? '单选题（1 分）' : '多选题（2 分）'}
                </span>
                <span className="q-point-tag">考点：{q.examPoint}</span>
              </div>

              {q.type === 'multiple' && !state.submitted && (
                <div className="multi-reminder-strip">
                  <AlertTriangle size={16} />
                  <span>
                    考场多选保分提示：错选 1 个整题 0 分，少选全对每个选项稳拿 0.5 分 —— 拿不准的宁可不选！
                  </span>
                </div>
              )}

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
                </div>
              )}

              {state.submitted && state.status && (
                <div
                  className={`feedback-box ${
                    state.status === 'correct'
                      ? 'correct'
                      : state.status === 'partial'
                        ? 'partial'
                        : 'wrong'
                  }`}
                >
                  <div className="feedback-title">
                    {state.status === 'correct' && (
                      <>
                        <CheckCircle2 size={20} />
                        <span>
                          答对啦！本题得满分 {formatScore(state.earnedScore ?? 0)} 分（正确答案：
                          {q.correctAnswers.join('、')}）
                        </span>
                      </>
                    )}
                    {state.status === 'partial' && (
                      <>
                        <HelpCircle size={20} />
                        <span>
                          少选保分！你选了 {state.selected.join('、')}，按真实考试得{' '}
                          {formatScore(state.earnedScore ?? 0)} / 2 分（完整答案：
                          {q.correctAnswers.join('、')}；已收入错题本方便考前补漏）
                        </span>
                      </>
                    )}
                    {state.status === 'wrong' && (
                      <>
                        <XCircle size={20} />
                        <span>
                          答错了（你选了 {state.selected.join('、')}，本题 0 分；正确答案：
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
