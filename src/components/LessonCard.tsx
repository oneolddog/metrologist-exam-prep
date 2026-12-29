import { MessageCircle, Lightbulb, AlertTriangle, Calculator, Table2 } from 'lucide-react';
import type { LessonCardData } from '../types';
import type { GlossaryEntry } from '../data/glossary';
import { RichTermText } from './RichTermText';

interface LessonCardProps {
  lesson: LessonCardData;
  onSelectTerm: (entry: GlossaryEntry) => void;
}

export function LessonCard({ lesson, onSelectTerm }: LessonCardProps) {
  return (
    <article className="lesson-card" aria-labelledby={`lesson-title-${lesson.id}`}>
      <header className="lesson-header">
        <span className="lesson-number">{lesson.number}</span>
        <h2 className="lesson-title" id={`lesson-title-${lesson.id}`}>
          {lesson.title}
        </h2>
      </header>

      <div className="lesson-body">
        {/* 第一段：说人话 */}
        <section className="triad-block triad-plain">
          <div className="triad-label">
            <MessageCircle size={17} />
            <span>说人话</span>
          </div>
          <p className="triad-plain-text">
            <RichTermText text={lesson.plainTalk} onSelectTerm={onSelectTerm} />
          </p>
        </section>

        {/* 第二段：举个例子 + 考场正规叫法 */}
        <section className="triad-block triad-example">
          <div className="triad-label">
            <Lightbulb size={17} />
            <span>举个例子</span>
          </div>
          <p className="triad-text">
            <RichTermText text={lesson.example} onSelectTerm={onSelectTerm} />
          </p>
          <div className="official-term-box">
            <span className="official-term-tag">考场规范说法：</span>
            <span>
              <RichTermText text={lesson.officialTerm} onSelectTerm={onSelectTerm} />
            </span>
          </div>
        </section>

        {/* 可选：重点速览小卡 */}
        {lesson.keyPoints && lesson.keyPoints.length > 0 && (
          <div className="keypoints-grid">
            {lesson.keyPoints.map((kp, idx) => (
              <div key={idx} className={`keypoint-item tone-${kp.tone ?? 'neutral'}`}>
                <div className="keypoint-label">{kp.label}</div>
                <div className="keypoint-detail">
                  <RichTermText text={kp.detail} onSelectTerm={onSelectTerm} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 可选：内嵌直白对照表 */}
        {lesson.miniTable && (
          <section className="mini-table-box">
            <h3 className="mini-table-title">
              <Table2 size={19} />
              <span>{lesson.miniTable.title}</span>
            </h3>
            <div className="table-scroll-hint">← 手机端可左右滑动查看完整表格 →</div>
            <div className="simple-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    {lesson.miniTable.headers.map((header, idx) => (
                      <th key={idx}>{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lesson.miniTable.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} style={cIdx === 0 ? { fontWeight: 800 } : undefined}>
                          <RichTermText text={cell} onSelectTerm={onSelectTerm} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 可选：傻瓜手算例题 */}
        {lesson.workedExample && (
          <section className="worked-box">
            <h3 className="worked-title">
              <Calculator size={20} />
              <span>{lesson.workedExample.title}</span>
            </h3>
            <p className="worked-scenario">
              <RichTermText text={lesson.workedExample.scenario} onSelectTerm={onSelectTerm} />
            </p>
            <div className="worked-data-pill">{lesson.workedExample.dataText}</div>
            <div className="worked-steps">
              {lesson.workedExample.steps.map((step) => (
                <div key={step.stepNumber} className="worked-step-card">
                  <div className="worked-step-head">{step.title}</div>
                  <p className="worked-step-action">
                    <RichTermText text={step.action} onSelectTerm={onSelectTerm} />
                  </p>
                  {step.calculatorHint && (
                    <div className="calc-hint">计算器怎么按：{step.calculatorHint}</div>
                  )}
                  <div className="worked-step-result">结果：{step.result}</div>
                </div>
              ))}
            </div>
            <p className="worked-conclusion">{lesson.workedExample.conclusion}</p>
          </section>
        )}

        {/* 第三段：考场避坑 / 速记口诀 */}
        <section className="triad-block triad-pitfall">
          <div className="triad-label">
            <AlertTriangle size={17} />
            <span>考场避坑 / 速记口诀</span>
          </div>
          <ul className="pitfall-list">
            {lesson.pitfalls.map((pitfall, idx) => (
              <li key={idx}>
                <RichTermText text={pitfall} onSelectTerm={onSelectTerm} />
              </li>
            ))}
          </ul>
          <div className="mnemonic-banner">
            <span className="mnemonic-tag">速记口诀</span>
            <span className="mnemonic-text">{lesson.mnemonic}</span>
          </div>
        </section>
      </div>
    </article>
  );
}
