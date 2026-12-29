import { useState } from 'react';
import {
  ArrowLeft,
  Flame,
  Hash,
  Tag,
  ClipboardCheck,
  Sparkles,
  Printer,
} from 'lucide-react';
import {
  HARD_NUMBERS,
  CODE_AND_BADGE_ITEMS,
  QUICK_CHECK_LISTS,
  MASTER_MNEMONICS,
} from '../data/cheatsheet';

interface CheatsheetViewProps {
  onBack: () => void;
  onStartMock: () => void;
}

type CheatTab = 'all' | 'numbers' | 'codes' | 'lists' | 'mnemonics';

export function CheatsheetView({ onBack, onStartMock }: CheatsheetViewProps) {
  const [filter, setFilter] = useState<CheatTab>('all');

  return (
    <div className="content-container">
      <div className="view-header-bar no-print">
        <button type="button" className="secondary-btn" onClick={onBack}>
          <ArrowLeft size={18} />
          <span>返回学习章节</span>
        </button>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="secondary-btn"
            onClick={() => window.print()}
          >
            <Printer size={18} />
            <span>打印一页纸背诵</span>
          </button>
          <button type="button" className="primary-btn" onClick={onStartMock}>
            <Sparkles size={18} />
            <span>背完去测 20 题模拟卷</span>
          </button>
        </div>
      </div>

      <section className="chapter-hero" style={{ borderLeftColor: 'var(--warn-primary)' }}>
        <div className="chapter-meta-row">
          <span
            className="subject-badge"
            style={{
              background: 'var(--warn-soft)',
              color: 'var(--warn-primary)',
              borderColor: 'var(--warn-border)',
            }}
          >
            考前一周冲刺专用 · 一页纸浓缩精华
          </span>
        </div>
        <h1 className="chapter-title">
          <Flame
            size={26}
            style={{ verticalAlign: 'middle', marginRight: 8, color: 'var(--warn-primary)' }}
          />
          考前高频速记卡
        </h1>
        <p className="chapter-tagline">
          把全书最爱考的硬性数字、时间期限、JJG/JJF 代号、强检清单、非法定单位黑名单和 12 条救命口诀全摊在一页纸上，进考场前翻两遍就能稳稳捞分！
        </p>

        <div className="cheat-filter-row no-print" role="tablist" aria-label="速记内容筛选">
          {[
            { id: 'all', label: '全部一页看' },
            { id: 'numbers', label: '硬性数字与期限' },
            { id: 'codes', label: '代号·标识·三类证书' },
            { id: 'lists', label: '强检与错单位清单' },
            { id: 'mnemonics', label: '12 条压轴口诀' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              className={`cheat-filter-chip ${filter === tab.id ? 'active' : ''}`}
              onClick={() => setFilter(tab.id as CheatTab)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* 一、硬性数字与时间期限 */}
      {(filter === 'all' || filter === 'numbers') && (
        <section className="cheat-section-card">
          <header className="cheat-section-head">
            <Hash size={21} style={{ color: 'var(--brand-primary)' }} />
            <h2>一、必背硬性数字与时间期限（看见直接选！）</h2>
          </header>
          <div className="cheat-numbers-grid">
            {HARD_NUMBERS.map((item, idx) => (
              <div key={idx} className="cheat-number-tile">
                <div className="cheat-big-value">{item.value}</div>
                <div className="cheat-tile-label">{item.label}</div>
                <div className="cheat-tile-note">{item.note}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 二、JJG / JJF 代号、三色标识、三类证书 */}
      {(filter === 'all' || filter === 'codes') && (
        <section className="cheat-section-card">
          <header className="cheat-section-head">
            <Tag size={21} style={{ color: 'var(--info-primary)' }} />
            <h2>二、JJG / JJF 代号、三色标签与三类证书速查</h2>
          </header>
          <div className="cheat-codes-grid">
            {CODE_AND_BADGE_ITEMS.map((item, idx) => (
              <div key={idx} className={`cheat-code-tile tone-${item.tone}`}>
                <div className="cheat-code-pill">{item.code}</div>
                <div className="cheat-code-meaning">{item.meaning}</div>
                <div className="cheat-code-tip">{item.tip}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 三、强检清单 & 错单位黑名单 */}
      {(filter === 'all' || filter === 'lists') && (
        <section className="cheat-section-card">
          <header className="cheat-section-head">
            <ClipboardCheck size={21} style={{ color: 'var(--brand-primary)' }} />
            <h2>三、强检高频清单 & 法定单位常见错误黑名单</h2>
          </header>

          <div className="do-dont-grid">
            <div className="do-box">
              <h4>高频强制检定器具（看见直接认！）</h4>
              <ul>
                {QUICK_CHECK_LISTS.mandatoryList.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </div>

            <div className="dont-box">
              <h4>法定计量单位考场黑名单（见了就判错！）</h4>
              <ul>
                {QUICK_CHECK_LISTS.illegalUnitTraps.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* 四、全书 12 条压轴速记口诀 */}
      {(filter === 'all' || filter === 'mnemonics') && (
        <section className="cheat-section-card">
          <header className="cheat-section-head">
            <Sparkles size={21} style={{ color: 'var(--warn-primary)' }} />
            <h2>四、全书 12 条压轴速记口诀（考前大声顺两遍！）</h2>
          </header>
          <div className="mnemonic-wall">
            {MASTER_MNEMONICS.map((item, idx) => (
              <div key={idx} className="mnemonic-wall-item">
                <div className="mnemonic-wall-meta">
                  <span className="mnemonic-wall-ch">{item.chapter}</span>
                  <span className="mnemonic-wall-topic">{item.topic}</span>
                </div>
                <div className="mnemonic-wall-rhyme">{item.rhyme}</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
