import { useState } from 'react';
import { Calculator, Sparkles, AlertCircle } from 'lucide-react';
import { roundHalfToEven } from '../utils/rounding';

interface RoundingPreset {
  label: string;
  value: string;
  decimals: number;
}

const PRESETS: RoundingPreset[] = [
  { label: '12.345（留2位·偶舍）', value: '12.345', decimals: 2 },
  { label: '12.355（留2位·奇进）', value: '12.355', decimals: 2 },
  { label: '12.345001（留2位·五后非零）', value: '12.345001', decimals: 2 },
  { label: '15.4456（留1位·防连续修约）', value: '15.4456', decimals: 1 },
  { label: '12.05（留1位·0算双数）', value: '12.05', decimals: 1 },
  { label: '-3.65（留1位·负数修约）', value: '-3.65', decimals: 1 },
];

export function RoundingSimulator() {
  const [inputVal, setInputVal] = useState('12.345');
  const [decimals, setDecimals] = useState(2);
  const [submittedVal, setSubmittedVal] = useState('12.345');
  const [submittedDecimals, setSubmittedDecimals] = useState(2);

  const result = roundHalfToEven(submittedVal, submittedDecimals);

  const handleCalculate = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSubmittedVal(inputVal);
    setSubmittedDecimals(decimals);
  };

  const applyPreset = (preset: RoundingPreset) => {
    setInputVal(preset.value);
    setDecimals(preset.decimals);
    setSubmittedVal(preset.value);
    setSubmittedDecimals(preset.decimals);
  };

  return (
    <section className="tool-card" aria-label="四舍六入五成双修约模拟器">
      <header className="tool-header">
        <div className="tool-badge">
          <Sparkles size={15} />
          <span>傻瓜式交互小工具 · 边试边懂</span>
        </div>
        <h3 className="tool-title">「四舍六入五成双」修约模拟器</h3>
        <p className="tool-desc">
          随便输一个数字，或者直接点下面的考场真题例子，马上看修约结果和大白话拆解！
        </p>
      </header>

      <div className="tool-body">
        <div className="preset-row">
          <span className="preset-label">点一个常见考题试试：</span>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className="preset-chip"
              onClick={() => applyPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <form className="tool-controls-grid" onSubmit={handleCalculate}>
          <div className="field-group">
            <label htmlFor="rounding-input" className="field-label">
              第 1 步：输入要修约的数字
            </label>
            <input
              id="rounding-input"
              type="text"
              inputMode="decimal"
              className="text-input"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="例如：12.345"
            />
          </div>

          <div className="field-group">
            <label htmlFor="rounding-decimals" className="field-label">
              第 2 步：保留几位小数
            </label>
            <select
              id="rounding-decimals"
              className="select-input"
              value={decimals}
              onChange={(e) => {
                const next = Number(e.target.value);
                setDecimals(next);
                setSubmittedVal(inputVal);
                setSubmittedDecimals(next);
              }}
            >
              <option value={0}>保留整数（0 位小数）</option>
              <option value={1}>保留 1 位小数（0.1）</option>
              <option value={2}>保留 2 位小数（0.01）</option>
              <option value={3}>保留 3 位小数（0.001）</option>
              <option value={4}>保留 4 位小数（0.0001）</option>
            </select>
          </div>

          <button type="submit" className="primary-btn">
            <Calculator size={19} />
            <span>一键修约</span>
          </button>
        </form>

        {!result.valid ? (
          <div className="tool-error-box">
            <AlertCircle size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            {result.error}
          </div>
        ) : (
          <div className="rounding-result-panel">
            <div className="rounding-headline">
              <div className="visual-digits" aria-label="数字拆解">
                {result.visualParts && (
                  <>
                    {result.visualParts.sign && <span>{result.visualParts.sign}</span>}
                    <span className="digit-kept" title="拟保留部分">
                      {result.visualParts.kept}
                    </span>
                    {result.visualParts.firstDropped && (
                      <span className="digit-first-drop" title="拟舍弃的第 1 位（关键位）">
                        {result.visualParts.firstDropped}
                      </span>
                    )}
                    {result.visualParts.restDropped && (
                      <span className="digit-rest-drop" title="后面的尾数">
                        {result.visualParts.restDropped}
                      </span>
                    )}
                  </>
                )}
                <span className="rounding-arrow">→</span>
              </div>

              <div className="rounding-final-value" data-testid="rounding-output">
                {result.rounded}
              </div>
            </div>

            {result.visualParts?.firstDropped && (
              <div className="digit-legend">
                <span>
                  <strong style={{ color: 'var(--brand-primary)' }}>绿底</strong> = 准备留下的位数
                </span>
                <span>
                  <strong style={{ color: 'var(--warn-primary)' }}>橙底</strong> = 紧挨着要舍掉的第 1 位（重点看它！）
                </span>
                {result.visualParts.restDropped && (
                  <span>
                    <strong style={{ color: 'var(--text-muted)' }}>划线</strong> = 更后面的尾数
                  </span>
                )}
              </div>
            )}

            <div className="rule-tag-pill">命中规则：{result.ruleTag}</div>
            <p style={{ margin: '4px 0 0', fontWeight: 600 }}>{result.plainExplanation}</p>

            {result.continuousTrapTip && (
              <div className="trap-callout">{result.continuousTrapTip}</div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
