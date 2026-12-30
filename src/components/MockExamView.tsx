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
  Zap,
  ShieldCheck,
} from 'lucide-react';
import { CHAPTERS } from '../data/curriculum';
import { BUILTIN_PAST_PAPERS } from '../data/pastPapers';
import type { QuizQuestion } from '../types';
import { scoreQuestion, formatScore } from '../utils/scoring';

type ExamScale = 'quick20' | 'full40';

interface MockExamViewProps {
  onBack: () => void;
  onBulkAddMistakes: (items: { question: QuizQuestion; wrongSelected: string[] }[]) => void;
  onJumpToChapter: (chapterId: string) => void;
}

const SCALE_CONFIG: Record<
  ExamScale,
  { label: string; singles: number; multis: number; durationMin: number }
> = {
  quick20: {
    label: '日常 20 题小测（25 分钟）',
    singles: 12,
    multis: 8,
    durationMin: 25,
  },
  full40: {
    label: '全真 40 题耐力卷（50 分钟 · 折合 100 分 / 60 分及格）',
    singles: 25,
    multis: 15,
    durationMin: 50,
  },
};

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * 从全站 145 道题库（7 章随堂题 + 5 套历年/盲区真题）均衡随机抽题：
 * - 日常 20 题（12 单选 + 8 多选）
 * - 全真 40 题（25 单选 + 15 多选），贴合真实考试题量耐力并按 120 分制（72 分及格）折算！
 */
function generateBalancedMockPaper(scale: ExamScale): QuizQuestion[] {
  const cfg = SCALE_CONFIG[scale];
  const allPool: QuizQuestion[] = [
    ...CHAPTERS.flatMap((c) => c.quiz),
    ...BUILTIN_PAST_PAPERS.flatMap((p) => p.questions),
  ];

  const pickedSingles: QuizQuestion[] = [];
  const pickedMultis: QuizQuestion[] = [];
  const usedIds = new Set<string>();

  // 确保均衡覆盖 10 个章节，同时严格控制总题量（20题=12单+8多，40题=25单+15多）
  for (const ch of shuffleArray(CHAPTERS)) {
    const chSingles = shuffleArray(
      allPool.filter((q) => q.chapterId === ch.id && q.type === 'single')
    );
    const chMultis = shuffleArray(
      allPool.filter((q) => q.chapterId === ch.id && q.type === 'multiple')
    );
    const takeSingle = scale === 'full40' ? 2 : 1;
    const takeMulti = 1;

    for (let i = 0; i < takeSingle && i < chSingles.length && pickedSingles.length < cfg.singles; i++) {
      pickedSingles.push(chSingles[i]);
      usedIds.add(chSingles[i].id);
    }
    for (let i = 0; i < takeMulti && i < chMultis.length && pickedMultis.length < cfg.multis; i++) {
      pickedMultis.push(chMultis[i]);
      usedIds.add(chMultis[i].id);
    }
  }

  const remainingSingles = shuffleArray(
    allPool.filter((q) => q.type === 'single' && !usedIds.has(q.id))
  );
  const remainingMultis = shuffleArray(
    allPool.filter((q) => q.type === 'multiple' && !usedIds.has(q.id))
  );

  while (pickedSingles.length < cfg.singles && remainingSingles.length > 0) {
    pickedSingles.push(remainingSingles.shift()!);
  }
  while (pickedMultis.length < cfg.multis && remainingMultis.length > 0) {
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
  const [scale, setScale] = useState<ExamScale>('quick20');
  const [questions, setQuestions] = useState<QuizQuestion[]>(() =>
    generateBalancedMockPaper('quick20')
  );
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [submitted, setSubmitted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(SCALE_CONFIG.quick20.durationMin * 60);
  const [paused, setPaused] = useState(false);
  const [mistakesSaved, setMistakesSaved] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('wrong');

  const currentCfg = SCALE_CONFIG[scale];
  const totalDurationSeconds = currentCfg.durationMin * 60;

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

  const startWithScale = (nextScale: ExamScale) => {
    setScale(nextScale);
    setQuestions(generateBalancedMockPaper(nextScale));
    setSelections({});
    setSubmitted(false);
    setSecondsLeft(SCALE_CONFIG[nextScale].durationMin * 60);
    setPaused(false);
    setMistakesSaved(false);
    setReviewFilter('wrong');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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

  const handleSubmitExam = () => {
    setSubmitted(true);
    setPaused(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 计算成绩、120 分制折合分（72 分及格）与各章节正确率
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

        <button type="button" className="secondary-btn" onClick={() => startWithScale(scale)}>
          <RotateCcw size={17} />
          <span>重新抽一套新卷</span>
        </button>
      </div>

      {/* 顶部模拟考状态栏 + 20题/40题模式选择 */}
      <section className="chapter-hero">
        <div className="chapter-meta-row">
          <span className="subject-badge">
            从全站 205 道题库随机抽题 · 覆盖 10 章官方大纲与高频盲区
          </span>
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

        <h1 className="chapter-title">
          二级注册计量师 · {scale === 'quick20' ? '日常随机测验（20 题）' : '全真耐力模拟考（40 题）'}
        </h1>
        <p className="chapter-tagline">
          贴合二级注册计量师官方 100 分制（<strong>60 分及格线</strong>）：单选 1 分/题，多选 2 分/题（
          <strong>少选且全对每项 0.5 分，错选/多选 0 分</strong>）。
        </p>

        {/* 切换 20 题日常小测 vs 40 题全真耐力卷 */}
        <div className="mock-scale-row" role="tablist" aria-label="选择模拟卷题量">
          <button
            type="button"
            role="tab"
            aria-selected={scale === 'quick20'}
            className={`mock-scale-btn ${scale === 'quick20' ? 'active' : ''}`}
            onClick={() => startWithScale('quick20')}
          >
            <Zap size={17} />
            <span>日常 20 题小测（12单+8多 · 25分钟）</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={scale === 'full40'}
            className={`mock-scale-btn ${scale === 'full40' ? 'active' : ''}`}
            onClick={() => startWithScale('full40')}
          >
            <ShieldCheck size={17} />
            <span>全真 40 题耐力卷（25单+15多 · 折合100分/60分过）</span>
          </button>
        </div>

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

      {/* 交卷后的成绩总评 + 120分制72分及格线对比 + 分章正确率 + 一键收错题 */}
      {submitted && (
        <section className="mock-report-card" aria-label="模拟考试成绩报告">
          <div className={`mock-score-banner ${report.passed ? 'passed' : 'need-work'}`}>
            <div className="mock-score-left">
              <div className="mock-score-tag">
                <Trophy size={18} />
                <span>
                  {report.passed
                    ? `恭喜达到二级官方 60 分及格线（折合 ${report.percent100}/100 分）！`
                    : `折合 ${report.percent100}/100 分，离 60 分及格线还差 ${60 - report.percent100} 分，补完下方红条章节就能稳过！`}
                </span>
              </div>
              <div className="mock-score-big">
                折合 <span>{report.percent100}</span> / 100 分
                <small>
                  （卷面实得 {formatScore(report.earned)}/{report.totalMax} 分）
                </small>
              </div>
              <div className="mock-score-breakdown">
                全对 {report.fullCorrectCount} 题 · 多选少选保分 {report.partialCount} 题 · 做错/未答{' '}
                {report.wrongOrEmptyCount} 题 · 用时 {formatTimer(totalDurationSeconds - secondsLeft)}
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
                <div className="perfect-score-pill">🎉 整卷全对满分！太厉害了！</div>
              )}

              <button type="button" className="secondary-btn" onClick={() => startWithScale(scale)}>
                <RotateCcw size={17} />
                <span>再来一套新模拟卷</span>
              </button>
            </div>
          </div>

          {/* 100分制 · 60分及格线可视化条 */}
          <div className="passline-visual-box">
            <div className="passline-labels">
              <span>0 分</span>
              <span className="passline-target-tag">二级官方及格线：60 分（60%）</span>
              <span>满分 100 分</span>
            </div>
            <div className="passline-track">
              <div
                className={`passline-fill ${report.passed ? 'passed' : 'unpassed'}`}
                style={{ width: `${Math.min(100, report.percent100)}%` }}
              />
              <div className="passline-marker" style={{ left: '60%' }} aria-hidden="true" />
            </div>
          </div>

          {/* 各章节得分率分析 */}
          <div className="chapter-accuracy-box">
            <h2 className="chapter-accuracy-title">各章节得分率分析（哪章红条就先去补哪章！）</h2>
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
              查看全部 {questions.length} 题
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
          {submitted && visibleDetails.length === 0 ? (
            <div className="empty-state-card" style={{ marginBottom: 28 }}>
              <h2 style={{ margin: '0 0 8px' }}>本次测验没有任何错题！</h2>
              <p style={{ margin: '0 0 16px', color: 'var(--text-secondary)' }}>
                您可以切到「查看全部 {questions.length} 题」回顾解析，或挑战 40 题全真耐力卷！
              </p>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setReviewFilter('all')}
              >
                查看全部 {questions.length} 题解析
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
                        {q.pitfallTip && (
                          <div className="pitfall-inline-tip">
                            <strong>考场避坑点：</strong>
                            {q.pitfallTip}
                          </div>
                        )}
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
                  : '，全部答完啦！点下面大按钮交卷折算 100 分制成绩！'}
              </p>
              <button type="button" className="master-big-btn" onClick={handleSubmitExam}>
                <Trophy size={23} />
                <span>交卷判分（对比 60 分及格线与各章正确率）</span>
              </button>
            </footer>
          )}
        </>
      )}
    </div>
  );
}
