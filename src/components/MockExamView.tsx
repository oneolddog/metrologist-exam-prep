import { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Clock,
  Pause,
  Play,
  RotateCcw,
  CheckCircle2,
  XCircle,
  HelpCircle,
  BookMarked,
  Trophy,
  BookOpen,
  AlertTriangle,
} from 'lucide-react';
import { CHAPTERS } from '../data/curriculum';
import type { QuizQuestion } from '../types';
import { scoreQuestion, formatScore } from '../utils/scoring';

interface MockExamViewProps {
  onBack: () => void;
  onBulkAddMistakes: (items: { question: QuizQuestion; wrongSelected: string[] }[]) => void;
  onJumpToChapter: (chapterId: string) => void;
}

const MOCK_DURATION_SECONDS = 25 * 60; // 25 分钟
const TARGET_SINGLE_COUNT = 12; // 12 道单选 × 1 分 = 12 分
const TARGET_MULTI_COUNT = 8; // 8 道多选 × 2 分 = 16 分（总分 28 分）

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * 从全 7 章 70 道题中均衡随机抽取 20 道（12 单选 + 8 多选），
 * 尽量覆盖全部 7 章，让分章正确率分析更有参考价值。
 */
function generateBalancedMockPaper(): QuizQuestion[] {
  const pickedSingles: QuizQuestion[] = [];
  const pickedMultis: QuizQuestion[] = [];
  const usedIds = new Set<string>();

  // 先确保每章至少抽 1 道单选和 1 道多选
  for (const ch of CHAPTERS) {
    const chSingles = shuffleArray(ch.quiz.filter((q) => q.type === 'single'));
    const chMultis = shuffleArray(ch.quiz.filter((q) => q.type === 'multiple'));
    if (chSingles[0]) {
      pickedSingles.push(chSingles[0]);
      usedIds.add(chSingles[0].id);
    }
    if (chMultis[0]) {
      pickedMultis.push(chMultis[0]);
      usedIds.add(chMultis[0].id);
    }
  }

  // 再从剩余池补足到 12 单选 + 8 多选
  const remainingSingles = shuffleArray(
    CHAPTERS.flatMap((c) => c.quiz).filter((q) => q.type === 'single' && !usedIds.has(q.id))
  );
  const remainingMultis = shuffleArray(
    CHAPTERS.flatMap((c) => c.quiz).filter((q) => q.type === 'multiple' && !usedIds.has(q.id))
  );

  while (pickedSingles.length < TARGET_SINGLE_COUNT && remainingSingles.length > 0) {
    pickedSingles.push(remainingSingles.shift()!);
  }
  while (pickedMultis.length < TARGET_MULTI_COUNT && remainingMultis.length > 0) {
    pickedMultis.push(remainingMultis.shift()!);
  }

  return [...shuffleArray(pickedSingles), ...shuffleArray(pickedMultis)];
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function MockExamView({
  onBack,
  onBulkAddMistakes,
  onJumpToChapter,
}: MockExamViewProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>(() => generateBalancedMockPaper());
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [submitted, setSubmitted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(MOCK_DURATION_SECONDS);
  const [paused, setPaused] = useState(false);
  const [mistakesSaved, setMistakesSaved] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('wrong');

  // 倒计时
  useEffect(() => {
    if (submitted || paused) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setSubmitted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [submitted, paused]);

  const answeredCount = questions.filter((q) => (selections[q.id]?.length ?? 0) > 0).length;

  const handleSelectOption = (q: QuizQuestion, key: string) => {
    if (submitted) return;
    setSelections((prev) => {
      const current = prev[q.id] ?? [];
      if (q.type === 'single') {
        return { ...prev, [q.id]: [key] };
      }
      const next = current.includes(key)
        ? current.filter((k) => k !== key)
        : [...current, key].sort();
      return { ...prev, [q.id]: next };
    });
  };

  const handleRestart = () => {
    setQuestions(generateBalancedMockPaper());
    setSelections({});
    setSubmitted(false);
    setSecondsLeft(MOCK_DURATION_SECONDS);
    setPaused(false);
    setMistakesSaved(false);
    setReviewFilter('wrong');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitExam = () => {
    setSubmitted(true);
    setPaused(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 计算成绩与各章节正确率
  const report = useMemo(() => {
    let earned = 0;
    let totalMax = 0;
    let fullCorrectCount = 0;
    let partialCount = 0;
    let wrongOrEmptyCount = 0;

    const perChapter: Record<
      string,
      {
        chapterId: string;
        chapterNumber: number;
        shortTitle: string;
        earned: number;
        max: number;
        questionCount: number;
        fullCorrect: number;
      }
    > = {};

    const wrongItems: { question: QuizQuestion; wrongSelected: string[] }[] = [];

    for (const ch of CHAPTERS) {
      perChapter[ch.id] = {
        chapterId: ch.id,
        chapterNumber: ch.chapterNumber,
        shortTitle: ch.shortTitle,
        earned: 0,
        max: 0,
        questionCount: 0,
        fullCorrect: 0,
      };
    }

    const details = questions.map((q) => {
      const sel = selections[q.id] ?? [];
      const res = scoreQuestion(q, sel);
      earned += res.earnedScore;
      totalMax += res.maxScore;

      if (res.status === 'correct') {
        fullCorrectCount++;
      } else if (res.status === 'partial') {
        partialCount++;
        wrongItems.push({ question: q, wrongSelected: sel });
      } else {
        wrongOrEmptyCount++;
        wrongItems.push({ question: q, wrongSelected: sel.length > 0 ? sel : ['未作答'] });
      }

      const stat = perChapter[q.chapterId];
      if (stat) {
        stat.earned += res.earnedScore;
        stat.max += res.maxScore;
        stat.questionCount += 1;
        if (res.status === 'correct') stat.fullCorrect += 1;
      }

      return { question: q, selected: sel, result: res };
    });

    const percent100 = totalMax > 0 ? Math.round((earned / totalMax) * 100) : 0;
    const passed = percent100 >= 60;
    const chapterStats = Object.values(perChapter).filter((c) => c.questionCount > 0);

    return {
      earned,
      totalMax,
      percent100,
      passed,
      fullCorrectCount,
      partialCount,
      wrongOrEmptyCount,
      chapterStats,
      wrongItems,
      details,
    };
  }, [questions, selections]);

  const handleSaveMistakes = () => {
    if (report.wrongItems.length === 0 || mistakesSaved) return;
    onBulkAddMistakes(report.wrongItems);
    setMistakesSaved(true);
  };

  const chapterMap = useMemo(
    () => Object.fromEntries(CHAPTERS.map((c) => [c.id, c])),
    []
  );

  const visibleDetails = submitted
    ? reviewFilter === 'wrong'
      ? report.details.filter((d) => d.result.status !== 'correct')
      : report.details
    : report.details;

  return (
    <div className="content-container">
      <div className="view-header-bar">
        <button type="button" className="secondary-btn" onClick={onBack}>
          <ArrowLeft size={18} />
          <span>返回学习章节</span>
        </button>

        <button type="button" className="secondary-btn" onClick={handleRestart}>
          <RotateCcw size={17} />
          <span>重新抽一套 20 题</span>
        </button>
      </div>

      {/* 顶部模拟考状态栏 */}
      <section className="chapter-hero">
        <div className="chapter-meta-row">
          <span className="subject-badge">全科随机抽题 · 12 单选 + 8 多选（满分 28 分）</span>
          {!submitted && (
            <div className="mock-timer-pill" aria-label="剩余时间">
              <Clock size={18} />
              <span className={secondsLeft <= 180 ? 'timer-urgent' : ''}>
                剩余 {formatTimer(secondsLeft)}
              </span>
              <button
                type="button"
                className="timer-pause-btn"
                onClick={() => setPaused((p) => !p)}
              >
                {paused ? <Play size={15} /> : <Pause size={15} />}
                <span>{paused ? '继续' : '暂停'}</span>
              </button>
            </div>
          )}
        </div>

        <h1 className="chapter-title">二级注册计量师 · 随机模拟测验（20 题）</h1>
        <p className="chapter-tagline">
          贴合真实考场计分：单选题每题 1 分；多选题每题 2 分，<strong>少选且全对每项得 0.5 分，错选或多选 0 分</strong>（拿不准的选项宁可不选！）。
        </p>

        {!submitted && (
          <div className="mock-progress-strip">
            <span>
              当前已作答：<strong>{answeredCount} / {questions.length}</strong> 题
            </span>
            <div className="mock-dots-row" aria-label="题号速览">
              {questions.map((q, i) => {
                const done = (selections[q.id]?.length ?? 0) > 0;
                return (
                  <a
                    key={q.id}
                    href={`#mock-q-${i + 1}`}
                    className={`mock-dot ${done ? 'answered' : ''}`}
                  >
                    {i + 1}
                  </a>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 交卷后的成绩总评 + 分章正确率 + 一键收错题 */}
      {submitted && (
        <section className="mock-report-card" aria-label="模拟考试成绩报告">
          <div className={`mock-score-banner ${report.passed ? 'passed' : 'need-work'}`}>
            <div className="mock-score-left">
              <div className="mock-score-tag">
                <Trophy size={18} />
                <span>{report.passed ? '恭喜达到及格线（≥60%）！' : '离及格线还差一点，多看解析马上提分！'}</span>
              </div>
              <div className="mock-score-big">
                实得 <span>{formatScore(report.earned)}</span> / {report.totalMax} 分
                <small>（折合百分制 {report.percent100} 分）</small>
              </div>
              <div className="mock-score-breakdown">
                全对 {report.fullCorrectCount} 题 · 多选少选保分 {report.partialCount} 题 · 做错/未答{' '}
                {report.wrongOrEmptyCount} 题 · 用时 {formatTimer(MOCK_DURATION_SECONDS - secondsLeft)}
              </div>
            </div>

            <div className="mock-score-actions">
              {report.wrongItems.length > 0 ? (
                <button
                  type="button"
                  className={`primary-btn ${mistakesSaved ? 'btn-saved' : ''}`}
                  disabled={mistakesSaved}
                  onClick={handleSaveMistakes}
                >
                  <BookMarked size={19} />
                  <span>
                    {mistakesSaved
                      ? `✓ 已将 ${report.wrongItems.length} 道错题收入错题本`
                      : `一键将 ${report.wrongItems.length} 道错题/漏选题收入错题本`}
                  </span>
                </button>
              ) : (
                <div className="perfect-score-pill">🎉 20 题全对满分！太厉害了！</div>
              )}

              <button type="button" className="secondary-btn" onClick={handleRestart}>
                <RotateCcw size={17} />
                <span>再来一套新模拟卷</span>
              </button>
            </div>
          </div>

          {/* 各章节得分率分析 */}
          <div className="chapter-accuracy-box">
            <h2 className="chapter-accuracy-title">各章节得分率分析（哪章低就重点补哪章！）</h2>
            <div className="chapter-accuracy-list">
              {report.chapterStats.map((stat) => {
                const pct = stat.max > 0 ? Math.round((stat.earned / stat.max) * 100) : 0;
                const isWeak = pct < 60;
                return (
                  <div key={stat.chapterId} className="chapter-acc-row">
                    <div className="chapter-acc-info">
                      <strong>
                        第 {stat.chapterNumber} 章：{stat.shortTitle}
                      </strong>
                      <span className="chapter-acc-num">
                        {formatScore(stat.earned)} / {stat.max} 分（{pct}% · 共 {stat.questionCount} 题）
                      </span>
                    </div>
                    <div className="chapter-acc-bar-wrap">
                      <div className="chapter-acc-track">
                        <div
                          className={`chapter-acc-fill ${isWeak ? 'weak' : ''}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      {pct < 100 && (
                        <button
                          type="button"
                          className="chapter-review-link"
                          onClick={() => onJumpToChapter(stat.chapterId)}
                        >
                          <BookOpen size={15} />
                          <span>去复习</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 交卷后解析筛选切换 */}
          <div className="review-filter-bar">
            <span style={{ fontWeight: 800 }}>试卷逐题解析：</span>
            <button
              type="button"
              className={`cheat-filter-chip ${reviewFilter === 'wrong' ? 'active' : ''}`}
              onClick={() => setReviewFilter('wrong')}
            >
              只看错题 / 漏选题（{report.wrongItems.length} 题）
            </button>
            <button
              type="button"
              className={`cheat-filter-chip ${reviewFilter === 'all' ? 'active' : ''}`}
              onClick={() => setReviewFilter('all')}
            >
              查看全部 20 题
            </button>
          </div>
        </section>
      )}

      {/* 暂停提示遮罩 */}
      {paused && !submitted ? (
        <div className="empty-state-card" style={{ marginBottom: 28 }}>
          <h2 style={{ margin: '0 0 10px' }}>倒计时已暂停</h2>
          <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)' }}>
            有事忙完再回来继续做题，您刚才选的答案都还好好保留着！
          </p>
          <button type="button" className="primary-btn" onClick={() => setPaused(false)}>
            <Play size={19} />
            <span>继续答题</span>
          </button>
        </div>
      ) : (
        <>
          {/* 题目列表 */}
          {submitted && visibleDetails.length === 0 ? (
            <div className="empty-state-card" style={{ marginBottom: 28 }}>
              <h2 style={{ margin: '0 0 8px' }}>本次测验没有任何错题！</h2>
              <p style={{ margin: '0 0 16px', color: 'var(--text-secondary)' }}>
                您可以切到「查看全部 20 题」回顾解析，或再抽一套新卷巩固手感。
              </p>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setReviewFilter('all')}
              >
                查看全部 20 题解析
              </button>
            </div>
          ) : (
            <div className="quiz-list" style={{ marginBottom: 28 }}>
              {visibleDetails.map(({ question: q, selected, result }) => {
                const origIdx = questions.findIndex((item) => item.id === q.id);
                const ch = chapterMap[q.chapterId];

                return (
                  <article
                    key={q.id}
                    id={`mock-q-${origIdx + 1}`}
                    className="question-card"
                    style={{ background: 'var(--bg-surface)' }}
                  >
                    <div className="question-meta">
                      <span className={`q-type-tag ${q.type}`}>
                        第 {origIdx + 1} 题 ·{' '}
                        {q.type === 'single' ? '单选题（1 分）' : '多选题（2 分）'}
                      </span>
                      <span className="q-point-tag">
                        第 {ch?.chapterNumber} 章《{ch?.shortTitle}》 · 考点：{q.examPoint}
                      </span>
                    </div>

                    {q.type === 'multiple' && !submitted && (
                      <div className="multi-reminder-strip">
                        <AlertTriangle size={16} />
                        <span>
                          多选题保分提醒：错选 1 个整题 0 分，少选全对每个选项 0.5 分 —— 拿不准的宁可不选！
                        </span>
                      </div>
                    )}

                    <p className="question-stem">{q.stem}</p>

                    <div className="options-list">
                      {q.options.map((opt) => {
                        const isSelected = selected.includes(opt.key);
                        const isCorrectOpt = q.correctAnswers.includes(opt.key);

                        let btnClass = 'option-btn';
                        if (!submitted && isSelected) {
                          btnClass += ' selected';
                        } else if (submitted) {
                          if (isCorrectOpt) btnClass += ' correct';
                          else if (isSelected && !isCorrectOpt) btnClass += ' wrong';
                        }

                        return (
                          <button
                            key={opt.key}
                            type="button"
                            className={btnClass}
                            disabled={submitted}
                            onClick={() => handleSelectOption(q, opt.key)}
                          >
                            <span className="option-key">{opt.key}</span>
                            <span className="option-text">{opt.text}</span>
                          </button>
                        );
                      })}
                    </div>

                    {submitted && (
                      <div
                        className={`feedback-box ${
                          result.status === 'correct'
                            ? 'correct'
                            : result.status === 'partial'
                              ? 'partial'
                              : 'wrong'
                        }`}
                      >
                        <div className="feedback-title">
                          {result.status === 'correct' && (
                            <>
                              <CheckCircle2 size={19} />
                              <span>
                                回答正确！本题得 {formatScore(result.earnedScore)} 分（正确答案：
                                {q.correctAnswers.join('、')}）
                              </span>
                            </>
                          )}
                          {result.status === 'partial' && (
                            <>
                              <HelpCircle size={19} />
                              <span>
                                少选保分！你选了 {selected.join('、')}，本题得{' '}
                                {formatScore(result.earnedScore)} / 2 分（完整答案：
                                {q.correctAnswers.join('、')}）
                              </span>
                            </>
                          )}
                          {(result.status === 'wrong' || result.status === 'unanswered') && (
                            <>
                              <XCircle size={19} />
                              <span>
                                {result.status === 'unanswered'
                                  ? '未作答'
                                  : `答错了（你选了 ${selected.join('、')}）`}
                                · 本题 0 分 · 正确答案：{q.correctAnswers.join('、')}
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
          )}

          {/* 交卷大按钮 */}
          {!submitted && (
            <footer className="chapter-footer">
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontWeight: 600 }}>
                已完成 {answeredCount} / {questions.length} 题
                {answeredCount < questions.length
                  ? `（还有 ${questions.length - answeredCount} 题未选，也可以现在提前交卷看解析）`
                  : '，全部答完啦！点下面大按钮交卷算分！'}
              </p>
              <button type="button" className="master-big-btn" onClick={handleSubmitExam}>
                <Trophy size={23} />
                <span>交卷判分并查看各章正确率</span>
              </button>
            </footer>
          )}
        </>
      )}
    </div>
  );
}
