import { useState, useRef } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Trash2,
  Sparkles,
  Download,
  Upload,
  RotateCcw,
} from 'lucide-react';
import type { MistakeRecord } from '../types';
import { ALL_QUESTIONS_BY_ID } from '../data/curriculum';
import { ConfirmDialog } from './ConfirmDialog';

interface MistakeBookViewProps {
  mistakes: MistakeRecord[];
  masteredCount: number;
  onRemoveMistake: (questionId: string) => void;
  onClearAll: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => Promise<{ ok: boolean; message: string }>;
  onRequestResetProgress: () => void;
  onJumpToChapter: (chapterId: string) => void;
  onBack: () => void;
}

export function MistakeBookView({
  mistakes,
  masteredCount,
  onRemoveMistake,
  onClearAll,
  onExportBackup,
  onImportBackup,
  onRequestResetProgress,
  onJumpToChapter,
  onBack,
}: MistakeBookViewProps) {
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{ ok: boolean; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sortedMistakes = [...mistakes].sort((a, b) => b.lastWrongAt - a.lastWrongAt);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await onImportBackup(file);
    setBackupNotice(res);
    e.target.value = '';
  };

  return (
    <div className="content-container">
      <div className="view-header-bar">
        <button type="button" className="secondary-btn" onClick={onBack}>
          <ArrowLeft size={18} />
          <span>返回学习章节</span>
        </button>

        {sortedMistakes.length > 0 && (
          <button
            type="button"
            className="secondary-btn"
            style={{ color: 'var(--danger-primary)', borderColor: 'var(--danger-border)' }}
            onClick={() => setConfirmClearOpen(true)}
          >
            <Trash2 size={17} />
            <span>清空全部错题</span>
          </button>
        )}
      </div>

      <section className="chapter-hero" style={{ borderLeftColor: 'var(--danger-primary)' }}>
        <div className="chapter-meta-row">
          <span
            className="subject-badge"
            style={{
              background: 'var(--danger-soft)',
              color: 'var(--danger-primary)',
              borderColor: 'var(--danger-border)',
            }}
          >
            考前突击专用 · 自动收录
          </span>
        </div>
        <h1 className="chapter-title">我的错题本（共 {sortedMistakes.length} 题）</h1>
        <p className="chapter-tagline">
          平时做错和漏选的题都会自动存到这里（保存在本机浏览器里，刷新不丢）。考前几天专门刷这一页，把每道题弄懂移出，提分最快！
        </p>
      </section>

      {/* 数据备份与重置小工具栏（防换手机丢失 + 考前二刷重置） */}
      <section className="backup-panel" aria-label="学习数据备份与重置">
        <div className="backup-panel-text">
          <strong>学习记录管理（当前已打卡 {masteredCount} 章 · 错题 {sortedMistakes.length} 道）</strong>
          <span>换手机或清浏览器前，可先点“导出备份”保存文件；考前想从头二刷，可点右侧重置。</span>
        </div>

        <div className="backup-panel-actions">
          <button
            type="button"
            className="secondary-btn backup-sm-btn"
            onClick={() => {
              onExportBackup();
              setBackupNotice({
                ok: true,
                message: '已导出学习进度备份文件（.json），换手机后点“导入恢复”就能找回全部进度和错题！',
              });
            }}
          >
            <Download size={16} />
            <span>导出备份</span>
          </button>

          <button
            type="button"
            className="secondary-btn backup-sm-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={16} />
            <span>导入恢复</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />

          <button
            type="button"
            className="secondary-btn backup-sm-btn reset-subtle-btn"
            onClick={onRequestResetProgress}
          >
            <RotateCcw size={16} />
            <span>重置学习进度</span>
          </button>
        </div>

        {backupNotice && (
          <div className={`backup-notice ${backupNotice.ok ? 'ok' : 'err'}`}>
            {backupNotice.message}
          </div>
        )}
      </section>

      {sortedMistakes.length === 0 ? (
        <div className="empty-state-card">
          <div className="empty-state-icon">
            <Sparkles size={30} />
          </div>
          <h2 style={{ margin: '0 0 8px', fontSize: '1.25rem' }}>太棒了！错题本目前干干净净</h2>
          <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)' }}>
            去各章做一做「随堂测验」或考一套「模拟测验」，遇到做错或漏选的题目会自动帮您收集到这里。
          </p>
          <button type="button" className="primary-btn" onClick={onBack}>
            回去继续看课做题
          </button>
        </div>
      ) : (
        <div className="quiz-list">
          {sortedMistakes.map((record, index) => {
            const q = ALL_QUESTIONS_BY_ID[record.questionId];
            if (!q) return null;
            const isRevealed = Boolean(revealedIds[record.questionId]);

            return (
              <article
                key={record.questionId}
                className="question-card"
                style={{ background: 'var(--bg-surface)' }}
              >
                <div className="question-meta">
                  <span className={`q-type-tag ${q.type}`}>
                    错题 #{index + 1} · {q.type === 'single' ? '单选题' : '多选题'}
                  </span>
                  <span className="q-point-tag">
                    来自第 {q.chapterNumber} 章《{q.chapterTitle}》 · 错了 {record.wrongCount} 次
                  </span>
                </div>

                <p className="question-stem">{q.stem}</p>

                <div className="options-list">
                  {q.options.map((opt) => {
                    const isCorrectOpt = q.correctAnswers.includes(opt.key);
                    const wasWrongChoice =
                      record.wrongAnswers.includes(opt.key) && !isCorrectOpt;

                    let cls = 'option-btn';
                    if (isRevealed) {
                      if (isCorrectOpt) cls += ' correct';
                      else if (wasWrongChoice) cls += ' wrong';
                    }

                    return (
                      <div key={opt.key} className={cls} style={{ cursor: 'default' }}>
                        <span className="option-key">{opt.key}</span>
                        <span className="option-text">{opt.text}</span>
                      </div>
                    );
                  })}
                </div>

                {!isRevealed ? (
                  <div style={{ marginTop: 14 }}>
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() =>
                        setRevealedIds((prev) => ({ ...prev, [record.questionId]: true }))
                      }
                    >
                      先自己心里想一遍，点这里看答案和解析
                    </button>
                  </div>
                ) : (
                  <div className="feedback-box correct" style={{ marginTop: 14 }}>
                    <div className="feedback-title">
                      <CheckCircle2 size={19} />
                      <span>
                        正确答案：{q.correctAnswers.join('、')}（上次你选了：
                        {record.wrongAnswers.join('、')}）
                      </span>
                    </div>
                    <p className="feedback-text">
                      <strong>大白话解析：</strong>
                      {q.plainExplanation}
                    </p>
                  </div>
                )}

                <div className="mistake-card-actions">
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => onJumpToChapter(q.chapterId)}
                  >
                    <BookOpen size={17} />
                    <span>回第 {q.chapterNumber} 章重温考点</span>
                  </button>

                  <button
                    type="button"
                    className="remove-mistake-btn"
                    onClick={() => onRemoveMistake(record.questionId)}
                  >
                    <CheckCircle2 size={18} />
                    <span>这道题搞懂了，移出错题本</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={confirmClearOpen}
        title="确认清空全部错题？"
        description={`错题本里目前有 ${sortedMistakes.length} 道题。清空后将无法恢复（但您已打卡的章节进度会保留）。确定要全部清空吗？`}
        confirmLabel="确认清空错题本"
        onConfirm={() => {
          onClearAll();
          setConfirmClearOpen(false);
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
