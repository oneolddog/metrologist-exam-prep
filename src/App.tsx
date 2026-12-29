import { useState, useEffect, useCallback } from 'react';
import {
  Menu,
  X,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  BookMarked,
  Wrench,
  Sparkles,
  Flame,
  ClipboardList,
  RotateCcw,
} from 'lucide-react';
import { CHAPTERS, SUBJECTS, ALL_QUESTIONS_BY_ID, getChapterById } from './data/curriculum';
import type { ActiveView, FontSizeMode, MistakeRecord, QuizQuestion } from './types';
import { LessonCard } from './components/LessonCard';
import { ComparisonSection } from './components/ComparisonSection';
import { RoundingSimulator } from './components/RoundingSimulator';
import { StatsCalculator } from './components/StatsCalculator';
import { ChapterQuiz } from './components/ChapterQuiz';
import { MistakeBookView } from './components/MistakeBookView';
import { ToolsView } from './components/ToolsView';
import { CheatsheetView } from './components/CheatsheetView';
import { MockExamView } from './components/MockExamView';
import { ConfirmDialog } from './components/ConfirmDialog';
import { StudyGuideCard } from './components/StudyGuideCard';

const STORAGE_KEYS = {
  mastered: 'metrologist_mastered_chapters_v1',
  mistakes: 'metrologist_mistakes_v1',
  fontSize: 'metrologist_font_size_v1',
  lastChapter: 'metrologist_last_chapter_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeChapterId, setActiveChapterId] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.lastChapter, 'ch1')
  );
  const [activeView, setActiveView] = useState<ActiveView>('chapter');
  const [masteredIds, setMasteredIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.mastered, [])
  );
  const [mistakes, setMistakes] = useState<MistakeRecord[]>(() =>
    readStorage<MistakeRecord[]>(STORAGE_KEYS.mistakes, [])
  );
  const [fontSize, setFontSize] = useState<FontSizeMode>(() =>
    readStorage<FontSizeMode>(STORAGE_KEYS.fontSize, 'normal')
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  // Sync font size attribute to <html> so every view scales consistently
  useEffect(() => {
    document.documentElement.setAttribute('data-font-size', fontSize);
    try {
      window.localStorage.setItem(STORAGE_KEYS.fontSize, JSON.stringify(fontSize));
    } catch {
      // ignore storage errors
    }
  }, [fontSize]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.mastered, JSON.stringify(masteredIds));
    } catch {
      // ignore
    }
  }, [masteredIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.mistakes, JSON.stringify(mistakes));
    } catch {
      // ignore
    }
  }, [mistakes]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.lastChapter, JSON.stringify(activeChapterId));
    } catch {
      // ignore
    }
  }, [activeChapterId]);

  const currentChapter = getChapterById(activeChapterId);
  const currentIndex = CHAPTERS.findIndex((c) => c.id === currentChapter.id);
  const prevChapter = currentIndex > 0 ? CHAPTERS[currentIndex - 1] : null;
  const nextChapter = currentIndex < CHAPTERS.length - 1 ? CHAPTERS[currentIndex + 1] : null;

  const isCurrentMastered = masteredIds.includes(currentChapter.id);
  const progressPercent = Math.round((masteredIds.length / CHAPTERS.length) * 100);

  const switchView = (view: ActiveView) => {
    setActiveView(view);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectChapter = (chapterId: string) => {
    setActiveChapterId(chapterId);
    setActiveView('chapter');
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleMastered = (chapterId: string) => {
    setMasteredIds((prev) =>
      prev.includes(chapterId) ? prev.filter((id) => id !== chapterId) : [...prev, chapterId]
    );
  };

  const handleRecordMistake = useCallback((question: QuizQuestion, wrongSelected: string[]) => {
    setMistakes((prev) => {
      const existing = prev.find((m) => m.questionId === question.id);
      if (existing) {
        return prev.map((m) =>
          m.questionId === question.id
            ? {
                ...m,
                wrongAnswers: wrongSelected,
                wrongCount: m.wrongCount + 1,
                lastWrongAt: Date.now(),
              }
            : m
        );
      }
      return [
        ...prev,
        {
          questionId: question.id,
          chapterId: question.chapterId,
          wrongAnswers: wrongSelected,
          wrongCount: 1,
          lastWrongAt: Date.now(),
        },
      ];
    });
  }, []);

  const handleBulkAddMistakes = useCallback(
    (items: { question: QuizQuestion; wrongSelected: string[] }[]) => {
      setMistakes((prev) => {
        const next = [...prev];
        const now = Date.now();
        for (const { question, wrongSelected } of items) {
          const idx = next.findIndex((m) => m.questionId === question.id);
          if (idx >= 0) {
            next[idx] = {
              ...next[idx],
              wrongAnswers: wrongSelected,
              wrongCount: next[idx].wrongCount + 1,
              lastWrongAt: now,
            };
          } else {
            next.push({
              questionId: question.id,
              chapterId: question.chapterId,
              wrongAnswers: wrongSelected,
              wrongCount: 1,
              lastWrongAt: now,
            });
          }
        }
        return next;
      });
    },
    []
  );

  const handleRemoveMistake = (questionId: string) => {
    setMistakes((prev) => prev.filter((m) => m.questionId !== questionId));
  };

  const handleClearMistakes = () => {
    setMistakes([]);
  };

  const handleResetAllProgress = () => {
    setMasteredIds([]);
    setMistakes([]);
    setActiveChapterId('ch1');
    setResetModalOpen(false);
    setDrawerOpen(false);
    setActiveView('chapter');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExportBackup = () => {
    const payload = {
      app: 'metrologist-exam-prep',
      version: 1,
      exportedAt: new Date().toISOString(),
      masteredIds,
      mistakes,
      fontSize,
      activeChapterId,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    a.href = url;
    a.download = `二级注册计量师_备考进度备份_${dateTag}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = async (file: File): Promise<{ ok: boolean; message: string }> => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        app?: string;
        masteredIds?: unknown;
        mistakes?: unknown;
        fontSize?: unknown;
        activeChapterId?: unknown;
      };
      if (!parsed || parsed.app !== 'metrologist-exam-prep') {
        return {
          ok: false,
          message: '这个文件不是本应用导出的备份文件，请选择之前导出的 .json 备份文件。',
        };
      }

      const validChapterSet = new Set(CHAPTERS.map((c) => c.id));
      const nextMastered = Array.isArray(parsed.masteredIds)
        ? parsed.masteredIds.filter((id): id is string => typeof id === 'string' && validChapterSet.has(id))
        : [];
      const nextMistakes = Array.isArray(parsed.mistakes)
        ? parsed.mistakes.filter(
            (m): m is MistakeRecord =>
              Boolean(m) &&
              typeof m === 'object' &&
              typeof (m as MistakeRecord).questionId === 'string' &&
              Boolean(ALL_QUESTIONS_BY_ID[(m as MistakeRecord).questionId])
          )
        : [];

      setMasteredIds(nextMastered);
      setMistakes(nextMistakes);
      if (parsed.fontSize === 'normal' || parsed.fontSize === 'large') {
        setFontSize(parsed.fontSize);
      }
      if (typeof parsed.activeChapterId === 'string' && validChapterSet.has(parsed.activeChapterId)) {
        setActiveChapterId(parsed.activeChapterId);
      }

      return {
        ok: true,
        message: `恢复成功！已找回 ${nextMastered.length} 章学习进度和 ${nextMistakes.length} 道错题。`,
      };
    } catch {
      return {
        ok: false,
        message: '备份文件读取失败或格式已损坏，请确认选择的是正确的 .json 备份文件。',
      };
    }
  };

  return (
    <div className="app-shell">
      {/* 顶部护眼导航与进度栏 */}
      <header className="topbar no-print">
        <div className="topbar-left">
          <button
            type="button"
            className="menu-btn"
            aria-label="打开章节目录"
            onClick={() => setDrawerOpen(true)}
          >
            <Menu size={20} />
            <span>目录</span>
          </button>

          <div
            className="progress-widget"
            aria-label={`学习进度：已掌握 ${masteredIds.length} 章，共 ${CHAPTERS.length} 章`}
          >
            <span className="progress-label">
              进度：{masteredIds.length}/{CHAPTERS.length} 章
            </span>
            <div className="progress-track" aria-hidden="true">
              <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
            </div>
            <span className="progress-pct">{progressPercent}%</span>
          </div>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className={`top-pill-btn ${activeView === 'cheatsheet' ? 'active' : ''}`}
            onClick={() => switchView(activeView === 'cheatsheet' ? 'chapter' : 'cheatsheet')}
          >
            <Flame size={17} />
            <span>考前速记</span>
          </button>

          <button
            type="button"
            className={`top-pill-btn ${activeView === 'mock' ? 'active' : ''}`}
            onClick={() => switchView(activeView === 'mock' ? 'chapter' : 'mock')}
          >
            <ClipboardList size={17} />
            <span>模拟测验</span>
          </button>

          <button
            type="button"
            className={`top-pill-btn hide-mobile-bar ${activeView === 'tools' ? 'active' : ''}`}
            onClick={() => switchView(activeView === 'tools' ? 'chapter' : 'tools')}
          >
            <Wrench size={17} />
            <span>小工具</span>
          </button>

          <button
            type="button"
            className={`top-pill-btn mistake-btn ${mistakes.length > 0 ? 'has-mistakes' : ''} ${
              activeView === 'mistakes' ? 'active' : ''
            }`}
            onClick={() => switchView(activeView === 'mistakes' ? 'chapter' : 'mistakes')}
          >
            <BookMarked size={17} />
            <span>错题本</span>
            {mistakes.length > 0 && <span className="count-badge">{mistakes.length}</span>}
          </button>

          <div className="font-toggle" role="group" aria-label="字号调节">
            <button
              type="button"
              className={`font-toggle-btn ${fontSize === 'normal' ? 'active' : ''}`}
              aria-pressed={fontSize === 'normal'}
              onClick={() => setFontSize('normal')}
            >
              标准
            </button>
            <button
              type="button"
              className={`font-toggle-btn ${fontSize === 'large' ? 'active' : ''}`}
              aria-pressed={fontSize === 'large'}
              onClick={() => setFontSize('large')}
            >
              大字
            </button>
          </div>
        </div>
      </header>

      <div className="app-body">
        {/* 移动端抽屉遮罩 */}
        <div
          className={`sidebar-backdrop ${drawerOpen ? 'open' : ''}`}
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />

        {/* 左侧章节目录（手机端抽屉） */}
        <aside className={`sidebar no-print ${drawerOpen ? 'open' : ''}`} aria-label="课程章节目录">
          <div className="sidebar-brand">
            <h1 className="sidebar-brand-title">二级注册计量师</h1>
            <p className="sidebar-brand-sub">零基础大白话 · 适老化护眼备考堂</p>
          </div>

          <div className="sidebar-drawer-header">
            <strong style={{ color: 'var(--brand-primary)', fontSize: '1.05rem' }}>
              课程章节目录
            </strong>
            <button
              type="button"
              className="sidebar-close-btn"
              onClick={() => setDrawerOpen(false)}
            >
              <X size={18} />
              <span>收起</span>
            </button>
          </div>

          {SUBJECTS.map((subject) => (
            <div key={subject.id} className="subject-group">
              <div className="subject-heading">
                {subject.code} · {subject.name}
              </div>
              <ul className="chapter-nav-list">
                {subject.chapterIds.map((chId) => {
                  const ch = getChapterById(chId);
                  const isActive = activeView === 'chapter' && activeChapterId === ch.id;
                  const isMastered = masteredIds.includes(ch.id);

                  return (
                    <li key={ch.id}>
                      <button
                        type="button"
                        className={`chapter-nav-btn ${isActive ? 'active' : ''} ${
                          isMastered ? 'mastered' : ''
                        }`}
                        onClick={() => selectChapter(ch.id)}
                      >
                        <span className="chapter-num-pill">
                          {isMastered ? <Check size={16} strokeWidth={3} /> : ch.chapterNumber}
                        </span>
                        <span className="chapter-nav-text">
                          第 {ch.chapterNumber} 章：{ch.shortTitle}
                          {isMastered && <span className="chapter-mastered-tag">已会</span>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          <hr className="sidebar-divider" />

          <div className="subject-heading">考前冲刺与工具</div>
          <div className="sidebar-quick-actions">
            <button
              type="button"
              className={`chapter-nav-btn ${activeView === 'cheatsheet' ? 'active' : ''}`}
              onClick={() => switchView('cheatsheet')}
            >
              <span
                className="chapter-num-pill"
                style={{ background: 'var(--warn-deep-bg)', color: 'var(--warn-primary)' }}
              >
                <Flame size={15} />
              </span>
              <span className="chapter-nav-text">考前高频速记（一页纸背诵）</span>
            </button>

            <button
              type="button"
              className={`chapter-nav-btn ${activeView === 'mock' ? 'active' : ''}`}
              onClick={() => switchView('mock')}
            >
              <span
                className="chapter-num-pill"
                style={{ background: 'var(--info-soft)', color: 'var(--info-primary)' }}
              >
                <ClipboardList size={15} />
              </span>
              <span className="chapter-nav-text">随机模拟测验（20 题倒计时）</span>
            </button>

            <button
              type="button"
              className={`chapter-nav-btn ${activeView === 'tools' ? 'active' : ''}`}
              onClick={() => switchView('tools')}
            >
              <span className="chapter-num-pill">
                <Wrench size={15} />
              </span>
              <span className="chapter-nav-text">实用交互小工具（修约/计算）</span>
            </button>

            <button
              type="button"
              className={`chapter-nav-btn ${activeView === 'mistakes' ? 'active' : ''}`}
              onClick={() => switchView('mistakes')}
            >
              <span
                className="chapter-num-pill"
                style={
                  mistakes.length > 0
                    ? { background: 'var(--danger-primary)', color: '#fff' }
                    : undefined
                }
              >
                {mistakes.length}
              </span>
              <span className="chapter-nav-text">我的错题本与备份</span>
            </button>
          </div>

          <div className="sidebar-reset-corner">
            <button
              type="button"
              className="sidebar-reset-btn"
              onClick={() => setResetModalOpen(true)}
            >
              <RotateCcw size={15} />
              <span>重置学习进度（考前二刷）</span>
            </button>
          </div>
        </aside>

        {/* 右侧学习主区域 */}
        <main className="main-content">
          {activeView === 'cheatsheet' ? (
            <CheatsheetView
              onBack={() => switchView('chapter')}
              onStartMock={() => switchView('mock')}
            />
          ) : activeView === 'mock' ? (
            <MockExamView
              onBack={() => switchView('chapter')}
              onBulkAddMistakes={handleBulkAddMistakes}
              onJumpToChapter={selectChapter}
            />
          ) : activeView === 'mistakes' ? (
            <MistakeBookView
              mistakes={mistakes}
              masteredCount={masteredIds.length}
              onRemoveMistake={handleRemoveMistake}
              onClearAll={handleClearMistakes}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onRequestResetProgress={() => setResetModalOpen(true)}
              onJumpToChapter={selectChapter}
              onBack={() => switchView('chapter')}
            />
          ) : activeView === 'tools' ? (
            <ToolsView onBack={() => switchView('chapter')} />
          ) : (
            <div className="content-container">
              {/* 章节头 */}
              <section className="chapter-hero">
                <div className="chapter-meta-row">
                  <span className="subject-badge">{currentChapter.subjectName}</span>
                  <span className="time-badge">
                    <Clock size={16} />
                    <span>预计阅读 {currentChapter.estimatedMinutes} 分钟 · 含 10 道仿真练习</span>
                  </span>
                </div>
                <h1 className="chapter-title">
                  第 {currentChapter.chapterNumber} 章：{currentChapter.title}
                </h1>
                <p className="chapter-tagline">{currentChapter.tagline}</p>

                <div className="study-tips-strip">
                  <Sparkles
                    size={18}
                    style={{ flexShrink: 0, marginTop: 3, color: 'var(--brand-primary)' }}
                  />
                  <span>
                    学习节奏建议：先看绿色<strong>「说人话」</strong>和蓝色
                    <strong>「举个例子」</strong>听明白，再重点背橙色
                    <strong>「避坑口诀」</strong>，最后刷完本页 10 道随堂测验，点底部大按钮打卡！
                  </span>
                </div>
              </section>

              {/* 第 1~6 章：三段式学习卡片 */}
              {currentChapter.lessons.length > 0 && (
                <div className="lessons-stack">
                  {currentChapter.lessons.map((lesson) => (
                    <LessonCard key={lesson.id} lesson={lesson} />
                  ))}
                </div>
              )}

              {/* 第 7 章：终极对比表 + 多选题保分攻略 */}
              {currentChapter.comparisonTables && currentChapter.comparisonTables.length > 0 && (
                <ComparisonSection
                  tables={currentChapter.comparisonTables}
                  strategy={currentChapter.examStrategy}
                />
              )}

              {/* 第 3 章内嵌修约模拟器 / 第 6 章内嵌基础计算演练器 */}
              {currentChapter.embeddedTool === 'rounding' && <RoundingSimulator />}
              {currentChapter.embeddedTool === 'stats' && <StatsCalculator />}

              {/* 每章随堂测验（10 题：6 单选 + 4 多选） */}
              <ChapterQuiz
                key={currentChapter.id}
                chapterId={currentChapter.id}
                questions={currentChapter.quiz}
                onRecordMistake={handleRecordMistake}
              />

              {/* 章节底部大号「这章学会了」按钮 + 上下章切换 */}
              <footer className="chapter-footer">
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontWeight: 600 }}>
                  {isCurrentMastered
                    ? '太棒了！这一章您已经打卡掌握，进度已自动保存在本机。'
                    : '把上面的口诀顺一遍、10 道随堂测验做完，就可以点下面大按钮打卡记录进度啦！'}
                </p>

                <button
                  type="button"
                  className={`master-big-btn ${isCurrentMastered ? 'is-mastered' : ''}`}
                  onClick={() => toggleMastered(currentChapter.id)}
                >
                  <CheckCircle2 size={24} />
                  <span>
                    {isCurrentMastered ? '✓ 这章已经学会了（再点可取消）' : '这章学会了！点我打卡'}
                  </span>
                </button>

                <div className="chapter-nav-footer">
                  {prevChapter ? (
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => selectChapter(prevChapter.id)}
                    >
                      <ChevronLeft size={19} />
                      <span>
                        上一章：第 {prevChapter.chapterNumber} 章 {prevChapter.shortTitle}
                      </span>
                    </button>
                  ) : (
                    <span />
                  )}

                  {nextChapter ? (
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() => selectChapter(nextChapter.id)}
                    >
                      <span>
                        下一章：第 {nextChapter.chapterNumber} 章 {nextChapter.shortTitle}
                      </span>
                      <ChevronRight size={19} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() => switchView('mock')}
                    >
                      <ClipboardList size={19} />
                      <span>全 7 章学完啦！去考一套 20 题模拟卷</span>
                    </button>
                  )}
                </div>
              </footer>

              {/* 底部贴心「3 步备考用法」说明卡片 */}
              <StudyGuideCard />
            </div>
          )}
        </main>
      </div>

      {/* 重置学习进度二次确认弹窗（防误点） */}
      <ConfirmDialog
        open={resetModalOpen}
        title="确认重置全部学习进度？"
        description={`重置后，您已打卡的 ${masteredIds.length} 章学习进度和错题本里的 ${mistakes.length} 道错题将会全部清空，回到第 1 章从头开始（您的“标准/大字”字号偏好会保留）。如果您只是想换手机，建议先去「错题本」点“导出备份”再重置！`}
        confirmLabel="确认重置，重新开始"
        onConfirm={handleResetAllProgress}
        onCancel={() => setResetModalOpen(false)}
      />
    </div>
  );
}
