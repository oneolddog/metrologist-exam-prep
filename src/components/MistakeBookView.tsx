import { useState } from 'react';
import { ArrowLeft, BookOpen, CheckCircle2, Trash2, Sparkles } from 'lucide-react';
import type { MistakeRecord } from '../types';
import { ALL_QUESTIONS_BY_ID } from '../data/curriculum';

interface MistakeBookViewProps {
  mistakes: MistakeRecord[];
  onRemoveMistake: (questionId: string) => void;
  onClearAll: () => void;
  onJumpToChapter: (chapterId: string) => void;
  onBack: () => void;
}

export function MistakeBookView({
  mistakes,
  onRemoveMistake,
  onClearAll,
  onJumpToChapter,
  onBack,
}: MistakeBookViewProps) {
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const sortedMistakes = [...mistakes].sort((a, b) => b.lastWrongAt - a.lastWrongAt);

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
            onClick={onClearAll}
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

      {sortedMistakes.length === 0 ? (
        <div className="empty-state-card">
          <div className="empty-state-icon">
            <Sparkles size={30} />
          </div>
          <h2 style={{ margin: '0 0 8px', fontSize: '1.25rem' }}>太棒了！错题本目前干干净净</h2>
          <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)' }}>
            去各章做一做「随堂测验」，遇到做错的题目系统会自动帮您收集到这里。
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
    </div>
  );
}
