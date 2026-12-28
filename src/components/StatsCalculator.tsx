import { useState } from 'react';
import { Calculator, Sparkles, AlertCircle } from 'lucide-react';
import { calculateMeasurementStats, formatNum } from '../utils/statistics';

const PRESET_DATASETS = [
  {
    label: '卡尺测 5 次（教材经典）',
    data: '10.02, 10.04, 10.00, 10.03, 10.01',
  },
  {
    label: '电子秤称 4 次',
    data: '100.1, 100.3, 100.2, 100.2',
  },
  {
    label: '温度计读 6 次',
    data: '20.1, 20.3, 20.2, 20.0, 20.2, 20.4',
  },
];

export function StatsCalculator() {
  const [inputText, setInputText] = useState(PRESET_DATASETS[0].data);
  const [submittedText, setSubmittedText] = useState(PRESET_DATASETS[0].data);

  const result = calculateMeasurementStats(submittedText);

  const handleCalculate = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSubmittedText(inputText);
  };

  const applyPreset = (data: string) => {
    setInputText(data);
    setSubmittedText(data);
  };

  return (
    <section className="tool-card" aria-label="基础计算演练器">
      <header className="tool-header">
        <div className="tool-badge">
          <Sparkles size={15} />
          <span>傻瓜式交互小工具 · 一步步算给你看</span>
        </div>
        <h3 className="tool-title">「基础计算演练器」（平均值与实验标准偏差）</h3>
        <p className="tool-desc">
          输入几个重复测量值（用空格或逗号隔开），一键算出算术平均值、单次实验标准偏差 s(x) 和 A 类不确定度 s(x̄)，把每一步手算过程全摊开！
        </p>
      </header>

      <div className="tool-body">
        <div className="preset-row">
          <span className="preset-label">点一组例题直接算：</span>
          {PRESET_DATASETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className="preset-chip"
              onClick={() => applyPreset(p.data)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleCalculate} style={{ marginBottom: 18 }}>
          <div className="field-group" style={{ marginBottom: 12 }}>
            <label htmlFor="stats-input" className="field-label">
              输入测量数据（至少 2 个数字，用空格、逗号或回车隔开都行）
            </label>
            <textarea
              id="stats-input"
              className="textarea-input"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="例如：10.02, 10.04, 10.00, 10.03, 10.01"
            />
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="submit" className="primary-btn">
              <Calculator size={19} />
              <span>一键计算并看手算步骤</span>
            </button>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => {
                setInputText('');
              }}
            >
              清空重输
            </button>
          </div>
        </form>

        {!result.valid ? (
          <div className="tool-error-box">
            <AlertCircle size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            {result.error}
          </div>
        ) : (
          <div>
            <div className="stats-summary-grid">
              <div className="stat-metric-box highlight">
                <div className="stat-metric-label">算术平均值 x̄（共 {result.count} 次）</div>
                <div className="stat-metric-value" data-testid="stats-mean">
                  {formatNum(result.mean, 5)}
                </div>
                <div className="stat-metric-sub">
                  总和 {formatNum(result.sum, 5)} ÷ {result.count}
                </div>
              </div>

              <div className="stat-metric-box highlight">
                <div className="stat-metric-label">单次实验标准偏差 s(x)</div>
                <div className="stat-metric-value" data-testid="stats-std">
                  {formatNum(result.stdDevSingle, 5)}
                </div>
                <div className="stat-metric-sub">分母除以 n−1 = {result.count - 1} 再开方</div>
              </div>

              <div className="stat-metric-box">
                <div className="stat-metric-label">平均值标准偏差 s(x̄) / u_A</div>
                <div className="stat-metric-value" data-testid="stats-std-mean">
                  {formatNum(result.stdDevMean, 5)}
                </div>
                <div className="stat-metric-sub">s(x) ÷ √{result.count}（A类不确定度）</div>
              </div>

              <div className="stat-metric-box">
                <div className="stat-metric-label">极差 R（最大 − 最小）</div>
                <div className="stat-metric-value">{formatNum(result.range, 5)}</div>
                <div className="stat-metric-sub">
                  {formatNum(result.max, 4)} − {formatNum(result.min, 4)}
                </div>
              </div>
            </div>

            <div className="worked-box">
              <h4 className="worked-title">大白话 4 步手算过程（拿计算器照着按就行）</h4>
              <div className="worked-steps" style={{ marginBottom: 14 }}>
                <div className="worked-step-card">
                  <div className="worked-step-head">第 1 步：算平均值 x̄</div>
                  <p className="worked-step-action" style={{ marginBottom: 4 }}>
                    把这 {result.count} 个数全加起来等于 <strong>{formatNum(result.sum, 6)}</strong>，再除以次数{' '}
                    <strong>{result.count}</strong>，得到平均值{' '}
                    <strong>{formatNum(result.mean, 6)}</strong>。
                  </p>
                </div>

                <div className="worked-step-card">
                  <div className="worked-step-head">第 2 步：每个数减平均值（残差），再平方加总</div>
                  <p className="worked-step-action" style={{ marginBottom: 10 }}>
                    看下面这张明细表，把最后一列的残差平方全部加起来，总和等于{' '}
                    <strong>{formatNum(result.sumOfSquares, 8)}</strong>。
                  </p>
                  <div className="simple-table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>序号</th>
                          <th>测得值 xᵢ</th>
                          <th>残差 vᵢ = xᵢ − x̄</th>
                          <th>残差平方 vᵢ²</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.rows.map((row) => (
                          <tr key={row.index}>
                            <td>第 {row.index} 次</td>
                            <td>
                              <strong>{formatNum(row.value, 5)}</strong>
                            </td>
                            <td>
                              {row.residual > 1e-12 ? '+' : ''}
                              {formatNum(row.residual, 5)}
                            </td>
                            <td>{formatNum(row.squaredResidual, 8)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="worked-step-card">
                  <div className="worked-step-head">
                    第 3 步：除以 (n − 1) 再开根号 → 得单次实验标准偏差 s(x)
                  </div>
                  <p className="worked-step-action" style={{ marginBottom: 4 }}>
                    牢记贝塞尔公式分母要减 1！这里 n = {result.count}，所以除以{' '}
                    <strong>{result.count - 1}</strong>：
                    <br />
                    {formatNum(result.sumOfSquares, 8)} ÷ {result.count - 1} ={' '}
                    {formatNum(result.variance, 8)}，再按开根号键 √ ≈{' '}
                    <strong>{formatNum(result.stdDevSingle, 5)}</strong>。
                  </p>
                </div>

                <div className="worked-step-card">
                  <div className="worked-step-head">
                    第 4 步：再除以 √n → 得平均值标准偏差 s(x̄)（即 A 类不确定度 u_A）
                  </div>
                  <p className="worked-step-action" style={{ marginBottom: 0 }}>
                    用上一步的 {formatNum(result.stdDevSingle, 5)} ÷ √{result.count}（约{' '}
                    {formatNum(Math.sqrt(result.count), 4)}） ≈{' '}
                    <strong>{formatNum(result.stdDevMean, 5)}</strong>。
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
