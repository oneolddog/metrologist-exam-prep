import { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  BookOpenCheck,
  ClipboardCheck,
  Upload,
  Copy,
  Check,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  RotateCcw,
  Trophy,
  Clock,
  Pause,
  Play,
  Eye,
  EyeOff,
  Trash2,
  ShieldAlert,
  FileJson,
  Sparkles,
} from 'lucide-react';
import type { PastPaperBestRecord, PastPaperSet, QuizQuestion, SubjectId } from '../types';
import { PAST_PAPER_JSON_TEMPLATE, parseCustomPastPaperJson } from '../data/pastPapers';
import { scoreQuestion, formatScore, type AnswerStatus } from '../utils/scoring';
import { ConfirmDialog } from './ConfirmDialog';

type StudyMode = 'practice' | 'exam';

interface PastPapersViewProps {
  papers: PastPaperSet[];
  bestRecords: Record<string, PastPaperBestRecord>;
  onRecordMistake: (
    question: QuizQuestion,
    wrongSelected: string[],
    paperMeta: { paperId: string; paperTitle: string }
  ) => void;
  onBulkAddMistakes: (
    items: {
      question: QuizQuestion;
      wrongSelected: string[];
      paperMeta: { paperId: string; paperTitle: string };
    }[]
  ) => void;
  onSaveBestRecord: (paperId: string, record: PastPaperBestRecord) => void;
  onAddCustomPaper: (paper: PastPaperSet) => void;
  onDeleteCustomPaper: (paperId: string) => void;
  onBack: () => void;
}

interface PracticeState {
  selected: string[];
  submitted: boolean;
  status?: AnswerStatus;
  earnedScore?: number;
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function PastPapersView({
  papers,
  bestRecords,
  onRecordMistake,
  onBulkAddMistakes,
  onSaveBestRecord,
  onAddCustomPaper,
  onDeleteCustomPaper,
  onBack,
}: PastPapersViewProps) {
  // 大厅状态
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');
  const [importerOpen, setImporterOpen] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PastPaperSet | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // 当前正在刷的套卷
  const [activePaperId, setActivePaperId] = useState<string | null>(null);
  const [mode, setMode] = useState<StudyMode>('practice');

  // 背题/练习模式状态
  const [practiceAnswers, setPracticeAnswers] = useState<Record<string, PracticeState>>({});
  const [memorizeAllOpen, setMemorizeAllOpen] = useState(false);

  // 模考模式状态
  const [examSelections, setExamSelections] = useState<Record<string, string[]>>({});
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [examReviewFilter, setExamReviewFilter] = useState<'wrong' | 'all'>('wrong');
  const [examSecondsLeft, setExamSecondsLeft] = useState(20 * 60);
  const [examPaused, setExamPaused] = useState(false);
  const [autoSavedMistakeCount, setAutoSavedMistakeCount] = useState(0);

  const activePaper = useMemo(
    () => papers.find((p) => p.id === activePaperId) ?? null,
    [papers, activePaperId]
  );

  // 模考模式倒计时
  useEffect(() => {
    if (!activePaper || mode !== 'exam' || examSubmitted || examPaused) return;
    const timer = window.setInterval(() => {
      setExamSecondsLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activePaper, mode, examSubmitted, examPaused]);

  const startPaper = (paper: PastPaperSet, chosenMode: StudyMode) => {
    setActivePaperId(paper.id);
    setMode(chosenMode);
    setPracticeAnswers({});
    setMemorizeAllOpen(false);
    setExamSelections({});
    setExamSubmitted(false);
    setExamReviewFilter('wrong');
    setExamSecondsLeft(Math.max(10, Math.ceil(paper.questions.length * 1.4)) * 60);
    setExamPaused(false);
    setAutoSavedMistakeCount(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const switchModeInsidePaper = (nextMode: StudyMode) => {
    if (!activePaper || nextMode === mode) return;
    startPaper(activePaper, nextMode);
  };

  // ==================== JSON 导入 ====================
  const handleCopyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(PAST_PAPER_JSON_TEMPLATE);
      setCopiedTemplate(true);
      window.setTimeout(() => setCopiedTemplate(false), 2200);
    } catch {
      setJsonInput(PAST_PAPER_JSON_TEMPLATE);
    }
  };

  const handleImportSubmit = () => {
    setImportError(null);
    setImportSuccess(null);
    const parsed = parseCustomPastPaperJson(jsonInput);
    if (!parsed.ok) {
      setImportError(parsed.error);
      return;
    }
    onAddCustomPaper(parsed.paper);
    setJsonInput('');
    setImportSuccess(
      `成功导入套卷《${parsed.paper.title}》（共 ${parsed.paper.questions.length} 道题），已保存在本机浏览器！`
    );
  };

  const handleUploadJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setJsonInput(text);
      setImportError(null);
      setImportSuccess('已读取文件内容到下方输入框，请点“验证并导入套卷”完成添加。');
    } catch {
      setImportError('读取文件失败，请确认选择的是 UTF-8 编码的 .json 文件。');
    }
    e.target.value = '';
  };

  // ==================== 背题/练习模式逻辑 ====================
  const handlePracticeSingle = (q: QuizQuestion, key: string) => {
    if (!activePaper || practiceAnswers[q.id]?.submitted) return;
    const scored = scoreQuestion(q, [key]);
    setPracticeAnswers((prev) => ({
      ...prev,
      [q.id]: {
        selected: [key],
        submitted: true,
        status: scored.status,
        earnedScore: scored.earnedScore,
      },
    }));
    if (scored.status !== 'correct') {
      onRecordMistake(q, [key], { paperId: activePaper.id, paperTitle: activePaper.title });
    }
  };

  const handlePracticeMultiToggle = (q: QuizQuestion, key: string) => {
    if (practiceAnswers[q.id]?.submitted) return;
    const prevSel = practiceAnswers[q.id]?.selected ?? [];
    const nextSel = prevSel.includes(key)
      ? prevSel.filter((k) => k !== key)
      : [...prevSel, key].sort();
    setPracticeAnswers((prev) => ({
      ...prev,
      [q.id]: { selected: nextSel, submitted: false },
    }));
  };

  const handlePracticeMultiSubmit = (q: QuizQuestion) => {
    if (!activePaper) return;
    const cur = practiceAnswers[q.id];
    if (!cur || cur.selected.length === 0 || cur.submitted) return;
    const scored = scoreQuestion(q, cur.selected);
    setPracticeAnswers((prev) => ({
      ...prev,
      [q.id]: {
        ...cur,
        submitted: true,
        status: scored.status,
        earnedScore: scored.earnedScore,
      },
    }));
    if (scored.status !== 'correct') {
      onRecordMistake(q, cur.selected, { paperId: activePaper.id, paperTitle: activePaper.title });
    }
  };

  // ==================== 模考模式逻辑 ====================
  const handleExamSelect = (q: QuizQuestion, key: string) => {
    if (examSubmitted) return;
    setExamSelections((prev) => {
      const cur = prev[q.id] ?? [];
      if (q.type === 'single') {
        return { ...prev, [q.id]: [key] };
      }
      const next = cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key].sort();
      return { ...prev, [q.id]: next };
    });
  };

  const examReport = useMemo(() => {
    if (!activePaper) return null;
    let earned = 0;
    let maxScore = 0;
    let fullCorrect = 0;
    let partialCount = 0;
    let wrongCount = 0;

    const wrongItems: {
      question: QuizQuestion;
      wrongSelected: string[];
      paperMeta: { paperId: string; paperTitle: string };
    }[] = [];

    const details = activePaper.questions.map((q) => {
      const sel = examSelections[q.id] ?? [];
      const res = scoreQuestion(q, sel);
      earned += res.earnedScore;
      maxScore += res.maxScore;

      if (res.status === 'correct') {
        fullCorrect++;
      } else if (res.status === 'partial') {
        partialCount++;
        wrongItems.push({
          question: q,
          wrongSelected: sel,
          paperMeta: { paperId: activePaper.id, paperTitle: activePaper.title },
        });
      } else {
        wrongCount++;
        wrongItems.push({
          question: q,
          wrongSelected: sel.length > 0 ? sel : ['未作答'],
          paperMeta: { paperId: activePaper.id, paperTitle: activePaper.title },
        });
      }

      return { question: q, selected: sel, result: res };
    });

    const passScore = Number((maxScore * 0.6).toFixed(1));
    const percent100 = maxScore > 0 ? Math.round((earned / maxScore) * 100) : 0;
    const passed = earned >= passScore;

    return {
      earned,
      maxScore,
      passScore,
      percent100,
      passed,
      fullCorrect,
      partialCount,
      wrongCount,
      wrongItems,
      details,
    };
  }, [activePaper, examSelections]);

  const handleExamSubmit = () => {
    if (!activePaper || !examReport || examSubmitted) return;
    setExamSubmitted(true);
    setExamPaused(false);

    // 交卷自动把错题/漏选题收入现有「错题本」
    if (examReport.wrongItems.length > 0) {
      onBulkAddMistakes(examReport.wrongItems);
      setAutoSavedMistakeCount(examReport.wrongItems.length);
    } else {
      setAutoSavedMistakeCount(0);
    }

    // 记录本卷历史最高模考分
    const prevBest = bestRecords[activePaper.id];
    if (!prevBest || examReport.earned >= prevBest.bestScore) {
      onSaveBestRecord(activePaper.id, {
        bestScore: examReport.earned,
        maxScore: examReport.maxScore,
        passed: examReport.passed,
        takenAt: Date.now(),
      });
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ==================== 渲染：套卷大厅 ====================
  if (!activePaper) {
    const filteredPapers =
      subjectFilter === 'all'
        ? papers
        : papers.filter((p) => p.subjectId === subjectFilter);

    const s1Count = papers.filter((p) => p.subjectId === 'subject1').length;
    const s2Count = papers.filter((p) => p.subjectId === 'subject2').length;

    return (
      <div className="content-container">
        <div className="view-header-bar">
          <button type="button" className="secondary-btn" onClick={onBack}>
            <ArrowLeft size={18} />
            <span>返回学习章节</span>
          </button>

          <button
            type="button"
            className={`secondary-btn ${importerOpen ? 'btn-saved' : ''}`}
            onClick={() => {
              setImporterOpen((o) => !o);
              setImportError(null);
              setImportSuccess(null);
            }}
          >
            <FileJson size={18} />
            <span>{importerOpen ? '收起真题导入' : '+ 导入真题 JSON'}</span>
          </button>
        </div>

        <section className="chapter-hero" style={{ borderLeftColor: 'var(--info-primary)' }}>
          <div className="chapter-meta-row">
            <span
              className="subject-badge"
              style={{
                background: 'var(--info-soft)',
                color: 'var(--info-primary)',
                borderColor: 'var(--info-border)',
              }}
            >
              分科套卷演练 · 背题 / 模考双模式
            </span>
          </div>
          <h1 className="chapter-title">历年真题演练</h1>
          <p className="chapter-tagline">
            按科目一、科目二成套刷题！支持「做一题看一题解析」的背题练习模式，以及「整卷交卷算分、对比 60% 及格线、自动收错题」的真实模考模式。
          </p>

          <div className="honest-source-banner">
            <ShieldAlert size={19} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              <strong>来源如实说明：</strong>
              内置 6 套卷（含 4 套分科真题/高仿卷 + 2 套高频盲区与大纲终极补完卷）由近年公开考生回忆的高频真题考点与按真题命题风格编写的高仿题组成，每道题右上角均明确标注
              <strong>「经典真题回忆」</strong>或<strong>「真题风格高仿」</strong>
              ，绝不冒充官方原卷。若您今后在网上收集到完整真题，可随时点右上角
              <strong>「+ 导入真题 JSON」</strong>直接贴进来刷！
            </span>
          </div>
        </section>

        {/* 预留扩展口：粘贴或上传真题 JSON */}
        {importerOpen && (
          <section className="json-importer-card" aria-label="导入自定义真题 JSON">
            <header className="json-importer-head">
              <div>
                <h2 style={{ margin: '0 0 4px', fontSize: '1.12rem' }}>
                  导入自定义真题套卷（JSON 格式）
                </h2>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  把整理好的真题 JSON 粘贴到下方（或选本地 .json 文件），验证通过后自动加入本机套卷列表，刷新不丢！
                </p>
              </div>
              <div className="json-importer-tools">
                <button type="button" className="secondary-btn backup-sm-btn" onClick={handleCopyTemplate}>
                  {copiedTemplate ? <Check size={16} /> : <Copy size={16} />}
                  <span>{copiedTemplate ? '已复制模板' : '复制标准模板'}</span>
                </button>
                <button
                  type="button"
                  className="secondary-btn backup-sm-btn"
                  onClick={() => {
                    setJsonInput(PAST_PAPER_JSON_TEMPLATE);
                    setImportError(null);
                  }}
                >
                  <Sparkles size={16} />
                  <span>填入示例试试</span>
                </button>
                <button
                  type="button"
                  className="secondary-btn backup-sm-btn"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={16} />
                  <span>从文件读取</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  style={{ display: 'none' }}
                  onChange={handleUploadJsonFile}
                />
              </div>
            </header>

            <textarea
              className="textarea-input json-textarea"
              rows={9}
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder='请粘贴标准真题 JSON，或点上方“填入示例试试”查看格式...'
            />

            {importError && <div className="backup-notice err">{importError}</div>}
            {importSuccess && <div className="backup-notice ok">{importSuccess}</div>}

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
              <button type="button" className="primary-btn" onClick={handleImportSubmit}>
                <Upload size={18} />
                <span>验证并导入这套真题</span>
              </button>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => {
                  setJsonInput('');
                  setImportError(null);
                  setImportSuccess(null);
                }}
              >
                清空输入框
              </button>
            </div>
          </section>
        )}

        {/* 按科目筛选 */}
        <div className="cheat-filter-row" style={{ marginBottom: 20 }} role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={subjectFilter === 'all'}
            className={`cheat-filter-chip ${subjectFilter === 'all' ? 'active' : ''}`}
            onClick={() => setSubjectFilter('all')}
          >
            全部套卷（{papers.length} 套）
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subjectFilter === 'subject1'}
            className={`cheat-filter-chip ${subjectFilter === 'subject1' ? 'active' : ''}`}
            onClick={() => setSubjectFilter('subject1')}
          >
            科目一：法规与综合（{s1Count} 套）
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subjectFilter === 'subject2'}
            className={`cheat-filter-chip ${subjectFilter === 'subject2' ? 'active' : ''}`}
            onClick={() => setSubjectFilter('subject2')}
          >
            科目二：专业实务（{s2Count} 套）
          </button>
        </div>

        {/* 套卷卡片列表 */}
        <div className="paper-grid">
          {filteredPapers.map((paper) => {
            const singleCnt = paper.questions.filter((q) => q.type === 'single').length;
            const multiCnt = paper.questions.filter((q) => q.type === 'multiple').length;
            const maxScore = singleCnt * 1 + multiCnt * 2;
            const passLine = Number((maxScore * 0.6).toFixed(1));
            const recallCnt = paper.questions.filter((q) => q.sourceTag === 'recall').length;
            const simCnt = paper.questions.filter((q) => q.sourceTag === 'simulated').length;
            const best = bestRecords[paper.id];

            return (
              <article key={paper.id} className="paper-card">
                <div className="paper-card-top">
                  <div className="paper-badges-row">
                    <span className="subject-badge">{paper.yearLabel}</span>
                    <span className="paper-subject-mini">
                      {paper.subjectId === 'subject1' ? '科目一' : '科目二'}
                    </span>
                    {paper.isCustom && (
                      <span className="source-pill custom">用户导入</span>
                    )}
                  </div>
                  {best && (
                    <span className={`paper-best-pill ${best.passed ? 'passed' : 'unpassed'}`}>
                      最高模考 {formatScore(best.bestScore)}/{best.maxScore} 分
                      {best.passed ? '（已及格）' : ''}
                    </span>
                  )}
                </div>

                <h2 className="paper-card-title">{paper.title}</h2>
                <p className="paper-card-desc">{paper.description}</p>

                <div className="paper-meta-stats">
                  <span>
                    题量：{singleCnt} 单选 + {multiCnt} 多选（共 {paper.questions.length} 题）
                  </span>
                  <span>
                    满分 {maxScore} 分 · 60% 及格线 {formatScore(passLine)} 分
                  </span>
                  {!paper.isCustom && (
                    <span>
                      来源构成：
                      {recallCnt > 0 ? `${recallCnt} 道经典真题回忆` : ''}
                      {recallCnt > 0 && simCnt > 0 ? ' + ' : ''}
                      {simCnt > 0 ? `${simCnt} 道真题风格高仿` : ''}
                    </span>
                  )}
                </div>

                <div className="paper-card-actions">
                  <button
                    type="button"
                    className="secondary-btn paper-mode-btn"
                    onClick={() => startPaper(paper, 'practice')}
                  >
                    <BookOpenCheck size={19} />
                    <span>背题 / 练习模式</span>
                  </button>
                  <button
                    type="button"
                    className="primary-btn paper-mode-btn"
                    onClick={() => startPaper(paper, 'exam')}
                  >
                    <ClipboardCheck size={19} />
                    <span>模考模式（交卷算分）</span>
                  </button>
                </div>

                {paper.isCustom && (
                  <div style={{ marginTop: 10, textAlign: 'right' }}>
                    <button
                      type="button"
                      className="paper-delete-link"
                      onClick={() => setDeleteTarget(paper)}
                    >
                      <Trash2 size={15} />
                      <span>删除此导入套卷</span>
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="确认删除这套自定义导入真题？"
          description={`将删除《${deleteTarget?.title ?? ''}》，删除后不可恢复（已收入错题本的记录不会影响其他套卷）。`}
          confirmLabel="确认删除套卷"
          onConfirm={() => {
            if (deleteTarget) onDeleteCustomPaper(deleteTarget.id);
            setDeleteTarget(null);
          }}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    );
  }

  // ==================== 渲染：做题界面（背题模式 / 模考模式） ====================
  const totalMaxScore = activePaper.questions.reduce(
    (sum, q) => sum + (q.type === 'single' ? 1 : 2),
    0
  );
  const passScoreLine = Number((totalMaxScore * 0.6).toFixed(1));

  const practiceDoneCount = Object.values(practiceAnswers).filter((a) => a.submitted).length;
  const practiceEarned = Object.values(practiceAnswers).reduce(
    (sum, a) => sum + (a.submitted ? (a.earnedScore ?? 0) : 0),
    0
  );

  const examAnsweredCount = activePaper.questions.filter(
    (q) => (examSelections[q.id]?.length ?? 0) > 0
  ).length;

  const examVisibleDetails =
    examReport && examSubmitted
      ? examReviewFilter === 'wrong'
        ? examReport.details.filter((d) => d.result.status !== 'correct')
        : examReport.details
      : [];

  return (
    <div className="content-container">
      {/* 顶部返回 + 模式切换栏 */}
      <div className="view-header-bar">
        <button
          type="button"
          className="secondary-btn"
          onClick={() => {
            setActivePaperId(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <ArrowLeft size={18} />
          <span>返回套卷列表</span>
        </button>

        <div className="mode-switch-group" role="tablist" aria-label="做题模式切换">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'practice'}
            className={`mode-switch-btn ${mode === 'practice' ? 'active' : ''}`}
            onClick={() => switchModeInsidePaper('practice')}
          >
            <BookOpenCheck size={17} />
            <span>背题/练习模式</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'exam'}
            className={`mode-switch-btn ${mode === 'exam' ? 'active' : ''}`}
            onClick={() => switchModeInsidePaper('exam')}
          >
            <ClipboardCheck size={17} />
            <span>模考模式</span>
          </button>
        </div>
      </div>

      {/* 套卷信息头 */}
      <section className="chapter-hero">
        <div className="chapter-meta-row">
          <span className="subject-badge">
            {activePaper.subjectName} · {activePaper.yearLabel}
          </span>

          {mode === 'exam' && !examSubmitted && (
            <div className="mock-timer-pill">
              <Clock size={18} />
              <span className={examSecondsLeft <= 180 ? 'timer-urgent' : ''}>
                {examSecondsLeft > 0 ? `剩余 ${formatTimer(examSecondsLeft)}` : '时间到，可随时交卷'}
              </span>
              <button
                type="button"
                className="timer-pause-btn"
                onClick={() => setExamPaused((p) => !p)}
              >
                {examPaused ? <Play size={15} /> : <Pause size={15} />}
                <span>{examPaused ? '继续' : '暂停'}</span>
              </button>
            </div>
          )}

          {mode === 'practice' && (
            <span className="quiz-score-pill">
              已练 {practiceDoneCount}/{activePaper.questions.length} 题 · 得分{' '}
              {formatScore(practiceEarned)}/{totalMaxScore} 分
            </span>
          )}
        </div>

        <h1 className="chapter-title">{activePaper.title}</h1>
        <p className="chapter-tagline">{activePaper.paperSourceNote}</p>

        {mode === 'practice' ? (
          <div className="practice-mode-toolbar">
            <button
              type="button"
              className={`secondary-btn backup-sm-btn ${memorizeAllOpen ? 'btn-saved' : ''}`}
              onClick={() => setMemorizeAllOpen((v) => !v)}
            >
              {memorizeAllOpen ? <EyeOff size={17} /> : <Eye size={17} />}
              <span>
                {memorizeAllOpen ? '关闭背题展开（恢复自己做题）' : '一键展开全部答案与解析（直接背题）'}
              </span>
            </button>

            {practiceDoneCount > 0 && (
              <button
                type="button"
                className="secondary-btn backup-sm-btn"
                onClick={() => setPracticeAnswers({})}
              >
                <RotateCcw size={16} />
                <span>清空重练</span>
              </button>
            )}
          </div>
        ) : (
          !examSubmitted && (
            <div className="mock-progress-strip">
              <span>
                本卷满分 <strong>{totalMaxScore} 分</strong> · 60% 及格线{' '}
                <strong>{formatScore(passScoreLine)} 分</strong> · 当前已答{' '}
                <strong>
                  {examAnsweredCount}/{activePaper.questions.length}
                </strong>{' '}
                题
              </span>
              <div className="mock-dots-row" aria-label="题号速览">
                {activePaper.questions.map((q, i) => {
                  const done = (examSelections[q.id]?.length ?? 0) > 0;
                  return (
                    <a
                      key={q.id}
                      href={`#pp-q-${i + 1}`}
                      className={`mock-dot ${done ? 'answered' : ''}`}
                    >
                      {i + 1}
                    </a>
                  );
                })}
              </div>
            </div>
          )
        )}
      </section>

      {/* ==================== 模考模式交卷成绩卡 ==================== */}
      {mode === 'exam' && examSubmitted && examReport && (
        <section className="mock-report-card" aria-label="真题模考成绩单">
          <div className={`mock-score-banner ${examReport.passed ? 'passed' : 'need-work'}`}>
            <div className="mock-score-left">
              <div className="mock-score-tag">
                <Trophy size={19} />
                <span>
                  {examReport.passed
                    ? `恭喜过线！超出 60% 及格线（${formatScore(examReport.passScore)} 分）${formatScore(
                        Number((examReport.earned - examReport.passScore).toFixed(1))
                      )} 分`
                    : `距离 60% 及格线（${formatScore(examReport.passScore)} 分）还差 ${formatScore(
                        Number((examReport.passScore - examReport.earned).toFixed(1))
                      )} 分，看懂下面错题马上就能过！`}
                </span>
              </div>
              <div className="mock-score-big">
                实得 <span>{formatScore(examReport.earned)}</span> / {examReport.maxScore} 分
                <small>（折合百分制 {examReport.percent100} 分）</small>
              </div>
              <div className="mock-score-breakdown">
                全对 {examReport.fullCorrect} 题 · 多选少选保分 {examReport.partialCount} 题 · 做错/未答{' '}
                {examReport.wrongCount} 题
              </div>
            </div>

            <div className="mock-score-actions">
              <div
                className={
                  autoSavedMistakeCount > 0 ? 'auto-saved-mistake-pill' : 'perfect-score-pill'
                }
              >
                {autoSavedMistakeCount > 0
                  ? `✓ 已自动将本次 ${autoSavedMistakeCount} 道错题/漏选题收入顶部「错题本」`
                  : '🎉 整卷全对满分，零错题！'}
              </div>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => startPaper(activePaper, 'exam')}
              >
                <RotateCcw size={17} />
                <span>重新模考一次本卷</span>
              </button>
            </div>
          </div>

          {/* 直观的 60% 及格线可视化对比条 */}
          <div className="passline-visual-box">
            <div className="passline-labels">
              <span>0 分</span>
              <span className="passline-target-tag">
                60% 及格线（{formatScore(examReport.passScore)} 分）
              </span>
              <span>满分 {examReport.maxScore} 分</span>
            </div>
            <div className="passline-track">
              <div
                className={`passline-fill ${examReport.passed ? 'passed' : 'unpassed'}`}
                style={{ width: `${Math.min(100, examReport.percent100)}%` }}
              />
              <div className="passline-marker" style={{ left: '60%' }} aria-hidden="true" />
            </div>
          </div>

          <div className="review-filter-bar">
            <span style={{ fontWeight: 800 }}>整卷逐题解析：</span>
            <button
              type="button"
              className={`cheat-filter-chip ${examReviewFilter === 'wrong' ? 'active' : ''}`}
              onClick={() => setExamReviewFilter('wrong')}
            >
              只看错题 / 漏选题（{examReport.wrongItems.length} 题）
            </button>
            <button
              type="button"
              className={`cheat-filter-chip ${examReviewFilter === 'all' ? 'active' : ''}`}
              onClick={() => setExamReviewFilter('all')}
            >
              查看全部 {activePaper.questions.length} 题
            </button>
          </div>
        </section>
      )}

      {/* ==================== 题目列表（背题/练习模式） ==================== */}
      {mode === 'practice' && (
        <div className="quiz-list" style={{ marginBottom: 28 }}>
          {activePaper.questions.map((q, idx) => {
            const st = practiceAnswers[q.id] ?? { selected: [], submitted: false };
            const showAnswer = memorizeAllOpen || st.submitted;

            return (
              <article
                key={q.id}
                id={`pp-q-${idx + 1}`}
                className="question-card"
                style={{ background: 'var(--bg-surface)' }}
              >
                <div className="question-meta">
                  <span className={`q-type-tag ${q.type}`}>
                    第 {idx + 1} 题 · {q.type === 'single' ? '单选题（1 分）' : '多选题（2 分）'}
                  </span>
                  {q.sourceLabel && (
                    <span className={`source-pill ${q.sourceTag ?? 'simulated'}`}>
                      {q.sourceLabel}
                    </span>
                  )}
                  <span className="q-point-tag">考点：{q.examPoint}</span>
                </div>

                {q.type === 'multiple' && !showAnswer && (
                  <div className="multi-reminder-strip">
                    <AlertTriangle size={16} />
                    <span>
                      多选题保分提示：错选 1 个整题 0 分，少选全对每个选项 0.5 分 —— 拿不准的宁可不选！
                    </span>
                  </div>
                )}

                <p className="question-stem">{q.stem}</p>

                <div className="options-list">
                  {q.options.map((opt) => {
                    const isSel = st.selected.includes(opt.key);
                    const isRight = q.correctAnswers.includes(opt.key);

                    let cls = 'option-btn';
                    if (!showAnswer && isSel) cls += ' selected';
                    else if (showAnswer) {
                      if (isRight) cls += ' correct';
                      else if (isSel && !isRight) cls += ' wrong';
                    }

                    return (
                      <button
                        key={opt.key}
                        type="button"
                        className={cls}
                        disabled={showAnswer}
                        onClick={() =>
                          q.type === 'single'
                            ? handlePracticeSingle(q, opt.key)
                            : handlePracticeMultiToggle(q, opt.key)
                        }
                      >
                        <span className="option-key">{opt.key}</span>
                        <span className="option-text">{opt.text}</span>
                      </button>
                    );
                  })}
                </div>

                {q.type === 'multiple' && !showAnswer && (
                  <div className="multi-submit-row">
                    <button
                      type="button"
                      className="primary-btn"
                      disabled={st.selected.length === 0}
                      style={{ opacity: st.selected.length === 0 ? 0.55 : 1 }}
                      onClick={() => handlePracticeMultiSubmit(q)}
                    >
                      确认提交（已选 {st.selected.join('、') || '无'}）
                    </button>
                  </div>
                )}

                {showAnswer && (
                  <div
                    className={`feedback-box ${
                      !st.submitted
                        ? 'correct'
                        : st.status === 'correct'
                          ? 'correct'
                          : st.status === 'partial'
                            ? 'partial'
                            : 'wrong'
                    }`}
                  >
                    <div className="feedback-title">
                      {!st.submitted ? (
                        <>
                          <CheckCircle2 size={19} />
                          <span>背题模式 · 正确答案：{q.correctAnswers.join('、')}</span>
                        </>
                      ) : st.status === 'correct' ? (
                        <>
                          <CheckCircle2 size={19} />
                          <span>
                            答对啦！得满分 {formatScore(st.earnedScore ?? 0)} 分（答案：
                            {q.correctAnswers.join('、')}）
                          </span>
                        </>
                      ) : st.status === 'partial' ? (
                        <>
                          <HelpCircle size={19} />
                          <span>
                            少选保分！你选了 {st.selected.join('、')}，得{' '}
                            {formatScore(st.earnedScore ?? 0)} / 2 分（完整答案：
                            {q.correctAnswers.join('、')}；已自动记入「错题本」）
                          </span>
                        </>
                      ) : (
                        <>
                          <XCircle size={19} />
                          <span>
                            答错了（你选了 {st.selected.join('、')}，正确答案：
                            {q.correctAnswers.join('、')}，已自动加入顶部「错题本」）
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

      {/* ==================== 题目列表（模考模式） ==================== */}
      {mode === 'exam' &&
        (examPaused && !examSubmitted ? (
          <div className="empty-state-card" style={{ marginBottom: 28 }}>
            <h2 style={{ margin: '0 0 10px' }}>模考倒计时已暂停</h2>
            <p style={{ margin: '0 0 18px', color: 'var(--text-secondary)' }}>
              您刚才勾选的答案都好好保存着，回来点下面按钮继续考就行！
            </p>
            <button type="button" className="primary-btn" onClick={() => setExamPaused(false)}>
              <Play size={18} />
              <span>继续模考</span>
            </button>
          </div>
        ) : !examSubmitted ? (
          <>
            <div className="quiz-list" style={{ marginBottom: 28 }}>
              {activePaper.questions.map((q, idx) => {
                const selected = examSelections[q.id] ?? [];
                return (
                  <article
                    key={q.id}
                    id={`pp-q-${idx + 1}`}
                    className="question-card"
                    style={{ background: 'var(--bg-surface)' }}
                  >
                    <div className="question-meta">
                      <span className={`q-type-tag ${q.type}`}>
                        第 {idx + 1} 题 · {q.type === 'single' ? '单选题（1 分）' : '多选题（2 分）'}
                      </span>
                      {q.sourceLabel && (
                        <span className={`source-pill ${q.sourceTag ?? 'simulated'}`}>
                          {q.sourceLabel}
                        </span>
                      )}
                    </div>

                    {q.type === 'multiple' && (
                      <div className="multi-reminder-strip">
                        <AlertTriangle size={16} />
                        <span>
                          多选题：错选 1 个整题 0 分，少选全对每项 0.5 分 —— 拿不准的宁可不选！
                        </span>
                      </div>
                    )}

                    <p className="question-stem">{q.stem}</p>

                    <div className="options-list">
                      {q.options.map((opt) => {
                        const isSel = selected.includes(opt.key);
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            className={`option-btn ${isSel ? 'selected' : ''}`}
                            onClick={() => handleExamSelect(q, opt.key)}
                          >
                            <span className="option-key">{opt.key}</span>
                            <span className="option-text">{opt.text}</span>
                          </button>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>

            <footer className="chapter-footer">
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontWeight: 600 }}>
                已完成 {examAnsweredCount} / {activePaper.questions.length} 题（交卷后将自动对比 60%
                及格线并把错题收入顶部「错题本」）
              </p>
              <button type="button" className="master-big-btn" onClick={handleExamSubmit}>
                <Trophy size={23} />
                <span>交卷判分（查看得分与及格线对比）</span>
              </button>
            </footer>
          </>
        ) : examVisibleDetails.length === 0 ? (
          <div className="empty-state-card" style={{ marginBottom: 28 }}>
            <h2 style={{ margin: '0 0 8px' }}>这套卷子全对，没有任何错题！</h2>
            <p style={{ margin: '0 0 16px', color: 'var(--text-secondary)' }}>
              您可以切换到「查看全部 {activePaper.questions.length} 题」复习解析，或返回选下一套卷。
            </p>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => setExamReviewFilter('all')}
            >
              查看整卷全部解析
            </button>
          </div>
        ) : (
          <div className="quiz-list" style={{ marginBottom: 28 }}>
            {examVisibleDetails.map(({ question: q, selected, result }) => {
              const origIdx = activePaper.questions.findIndex((item) => item.id === q.id);
              return (
                <article
                  key={q.id}
                  className="question-card"
                  style={{ background: 'var(--bg-surface)' }}
                >
                  <div className="question-meta">
                    <span className={`q-type-tag ${q.type}`}>
                      第 {origIdx + 1} 题 ·{' '}
                      {q.type === 'single' ? '单选题（1 分）' : '多选题（2 分）'}
                    </span>
                    {q.sourceLabel && (
                      <span className={`source-pill ${q.sourceTag ?? 'simulated'}`}>
                        {q.sourceLabel}
                      </span>
                    )}
                    <span className="q-point-tag">考点：{q.examPoint}</span>
                  </div>

                  <p className="question-stem">{q.stem}</p>

                  <div className="options-list">
                    {q.options.map((opt) => {
                      const isSel = selected.includes(opt.key);
                      const isRight = q.correctAnswers.includes(opt.key);
                      let cls = 'option-btn';
                      if (isRight) cls += ' correct';
                      else if (isSel && !isRight) cls += ' wrong';
                      return (
                        <button key={opt.key} type="button" className={cls} disabled>
                          <span className="option-key">{opt.key}</span>
                          <span className="option-text">{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>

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
                            回答正确！得 {formatScore(result.earnedScore)} 分（答案：
                            {q.correctAnswers.join('、')}）
                          </span>
                        </>
                      )}
                      {result.status === 'partial' && (
                        <>
                          <HelpCircle size={19} />
                          <span>
                            少选保分！你选了 {selected.join('、')}，得{' '}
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
                            · 0 分 · 正确答案：{q.correctAnswers.join('、')}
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
                </article>
              );
            })}
          </div>
        ))}
    </div>
  );
}
