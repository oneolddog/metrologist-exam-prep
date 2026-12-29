import { useEffect } from 'react';
import { BookOpen, X, Lightbulb, ShieldCheck, AlertCircle } from 'lucide-react';
import type { GlossaryEntry } from '../data/glossary';

interface TermModalProps {
  entry: GlossaryEntry | null;
  onClose: () => void;
  onOpenFullGlossary?: () => void;
}

export function TermModal({ entry, onClose, onOpenFullGlossary }: TermModalProps) {
  useEffect(() => {
    if (!entry) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [entry, onClose]);

  if (!entry) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="term-modal-title"
      onClick={onClose}
    >
      <div className="modal-dialog term-modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="subject-badge" style={{ marginBottom: 6 }}>
              大白话名词卡片 · {entry.categoryLabel}
            </span>
            <h2 id="term-modal-title" className="modal-title" style={{ fontSize: '1.3rem' }}>
              {entry.term}
            </h2>
          </div>
          <button
            type="button"
            className="modal-close-x"
            aria-label="关闭名词解释"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        <div className="term-modal-sections">
          <div className="term-box plain">
            <div className="term-box-head">
              <BookOpen size={17} />
              <span>一句话说人话</span>
            </div>
            <p>{entry.plainMeaning}</p>
          </div>

          <div className="term-box example">
            <div className="term-box-head">
              <Lightbulb size={17} />
              <span>生活例子秒懂</span>
            </div>
            <p>{entry.lifeExample}</p>
          </div>

          <div className="term-box rigorous">
            <div className="term-box-head">
              <ShieldCheck size={17} />
              <span>考场严谨要点</span>
            </div>
            <p>{entry.rigorousNote}</p>
          </div>

          {entry.confusedWith && (
            <div className="term-box warn">
              <div className="term-box-head">
                <AlertCircle size={17} />
                <span>千万别和它搞混</span>
              </div>
              <p>{entry.confusedWith}</p>
            </div>
          )}
        </div>

        <div className="modal-actions" style={{ marginTop: 18 }}>
          {onOpenFullGlossary && (
            <button
              type="button"
              className="secondary-btn modal-btn"
              onClick={() => {
                onClose();
                onOpenFullGlossary();
              }}
            >
              翻看全部大白话词典
            </button>
          )}
          <button type="button" className="primary-btn modal-btn" onClick={onClose}>
            懂了，继续看课
          </button>
        </div>
      </div>
    </div>
  );
}
