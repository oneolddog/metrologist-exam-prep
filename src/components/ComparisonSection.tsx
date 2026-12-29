import { ShieldCheck, Scale } from 'lucide-react';
import type { ComparisonTableData, ExamStrategyCard } from '../types';
import type { GlossaryEntry } from '../data/glossary';
import { RichTermText } from './RichTermText';

interface ComparisonSectionProps {
  tables: ComparisonTableData[];
  strategy?: ExamStrategyCard;
  onSelectTerm: (entry: GlossaryEntry) => void;
}

export function ComparisonSection({ tables, strategy, onSelectTerm }: ComparisonSectionProps) {
  return (
    <div className="comparison-stack">
      {tables.map((table) => (
        <article key={table.id} className="comparison-card">
          <header className="comparison-head">
            <h2 className="comparison-title">
              <Scale
                size={20}
                style={{ verticalAlign: 'middle', marginRight: 8, color: 'var(--brand-primary)' }}
              />
              {table.title}
            </h2>
            <p className="comparison-sub">{table.subtitle}</p>
          </header>

          <div className="comparison-metaphor">
            生活打比方：<RichTermText text={table.metaphor} onSelectTerm={onSelectTerm} />
          </div>

          <div className="comparison-table-box">
            <div className="table-scroll-hint">← 手机端可左右滑动查看完整对比 →</div>
            <div className="simple-table-wrap">
              <table className="cmp-table">
                <thead>
                  <tr>
                    {table.headers.map((head, idx) => (
                      <th key={idx}>{head}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      <td>{row.dimension}</td>
                      <td>
                        <RichTermText text={row.left} onSelectTerm={onSelectTerm} />
                      </td>
                      <td>
                        <RichTermText text={row.right} onSelectTerm={onSelectTerm} />
                      </td>
                      {table.headers.length === 4 && (
                        <td>
                          <RichTermText text={row.extra ?? ''} onSelectTerm={onSelectTerm} />
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="comparison-takeaway">{table.takeaway}</div>
        </article>
      ))}

      {strategy && (
        <article className="strategy-card">
          <header className="strategy-header">
            <h2 className="strategy-title">
              <ShieldCheck size={22} />
              <span>{strategy.title}</span>
            </h2>
          </header>
          <div className="strategy-body">
            <p style={{ margin: 0 }}>{strategy.ruleSummary}</p>
            <div className="golden-formula-box">{strategy.goldenFormula}</div>

            <div className="do-dont-grid">
              <div className="do-box">
                <h4>稳妥拿分这样做：</h4>
                <ul>
                  {strategy.doList.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="dont-box">
                <h4>考场千万别这样：</h4>
                <ul>
                  {strategy.dontList.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <h3 style={{ margin: '0 0 10px', fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                考场高频“一看就要警惕”的陷阱字眼清单
              </h3>
              <div className="trap-words-list">
                {strategy.trapWords.map((tw, idx) => (
                  <div key={idx} className="trap-word-row">
                    <span className="trap-word-badge">{tw.word}</span>
                    <span>
                      <RichTermText text={tw.tip} onSelectTerm={onSelectTerm} />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}
