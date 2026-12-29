import { useState, useMemo } from 'react';
import { ArrowLeft, BookA, Search, Lightbulb, ShieldCheck, AlertCircle, X } from 'lucide-react';
import {
  GLOSSARY_CATEGORIES,
  GLOSSARY_ENTRIES,
  type GlossaryCategory,
} from '../data/glossary';

interface GlossaryViewProps {
  onBack: () => void;
}

export function GlossaryView({ onBack }: GlossaryViewProps) {
  const [category, setCategory] = useState<'all' | GlossaryCategory>('all');
  const [keyword, setKeyword] = useState('');

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return GLOSSARY_ENTRIES.filter((entry) => {
      if (category !== 'all' && entry.category !== category) return false;
      if (!kw) return true;
      const hay = [
        entry.term,
        ...(entry.aliases ?? []),
        entry.plainMeaning,
        entry.lifeExample,
        entry.rigorousNote,
        entry.confusedWith ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(kw);
    });
  }, [category, keyword]);

  return (
    <div className="content-container">
      <div className="view-header-bar">
        <button type="button" className="secondary-btn" onClick={onBack}>
          <ArrowLeft size={18} />
          <span>返回学习章节</span>
        </button>
      </div>

      <section className="chapter-hero" style={{ borderLeftColor: 'var(--brand-primary)' }}>
        <div className="chapter-meta-row">
          <span className="subject-badge">
            不懂就查 · 共收录 {GLOSSARY_ENTRIES.length} 个核心抽象词
          </span>
        </div>
        <h1 className="chapter-title">
          <BookA
            size={26}
            style={{ verticalAlign: 'middle', marginRight: 8, color: 'var(--brand-primary)' }}
          />
          计量大白话名词词典
        </h1>
        <p className="chapter-tagline">
          看书、刷题遇到“量值、包含因子、方和根、均匀分布、鉴别阈、偏倚、计量确认”这些抽象词发懵？直接在这里搜一下，或者在课文里点带<strong>青色虚线</strong>的词，马上用大白话+严谨要点讲透！
        </p>

        {/* 搜索框 */}
        <div className="glossary-search-box">
          <Search size={20} className="glossary-search-icon" />
          <input
            type="text"
            className="text-input glossary-search-input"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="输入看不懂的词，比如：不确定度、分辨力、方和根、En、偏倚..."
            aria-label="搜索计量名词"
          />
          {keyword && (
            <button
              type="button"
              className="glossary-clear-btn"
              aria-label="清空搜索"
              onClick={() => setKeyword('')}
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* 分类筛选 */}
        <div className="cheat-filter-row" role="tablist" aria-label="名词分类">
          {GLOSSARY_CATEGORIES.map((cat) => {
            const count =
              cat.id === 'all'
                ? GLOSSARY_ENTRIES.length
                : GLOSSARY_ENTRIES.filter((e) => e.category === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={category === cat.id}
                className={`cheat-filter-chip ${category === cat.id ? 'active' : ''}`}
                onClick={() => setCategory(cat.id)}
              >
                {cat.label}（{count}）
              </button>
            );
          })}
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="empty-state-card">
          <h2 style={{ margin: '0 0 8px' }}>没搜到包含「{keyword}」的词条</h2>
          <p style={{ margin: '0 0 16px', color: 'var(--text-secondary)' }}>
            试着缩短关键词（比如搜“误差”、“分布”、“标准”、“确认”），或者点下面恢复查看全部词条。
          </p>
          <button
            type="button"
            className="secondary-btn"
            onClick={() => {
              setKeyword('');
              setCategory('all');
            }}
          >
            查看全部 {GLOSSARY_ENTRIES.length} 个词条
          </button>
        </div>
      ) : (
        <div className="glossary-list">
          {filtered.map((entry) => (
            <article key={entry.id} className="glossary-card">
              <header className="glossary-card-head">
                <h2 className="glossary-term-title">{entry.term}</h2>
                <span className="paper-subject-mini">{entry.categoryLabel}</span>
              </header>

              <div className="glossary-card-body">
                <div className="term-box plain">
                  <div className="term-box-head">
                    <span>一句话说人话</span>
                  </div>
                  <p>{entry.plainMeaning}</p>
                </div>

                <div className="term-box example">
                  <div className="term-box-head">
                    <Lightbulb size={16} />
                    <span>生活例子秒懂</span>
                  </div>
                  <p>{entry.lifeExample}</p>
                </div>

                <div className="term-box rigorous">
                  <div className="term-box-head">
                    <ShieldCheck size={16} />
                    <span>考场严谨要点</span>
                  </div>
                  <p>{entry.rigorousNote}</p>
                </div>

                {entry.confusedWith && (
                  <div className="term-box warn">
                    <div className="term-box-head">
                      <AlertCircle size={16} />
                      <span>千万别和它搞混</span>
                    </div>
                    <p>{entry.confusedWith}</p>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
