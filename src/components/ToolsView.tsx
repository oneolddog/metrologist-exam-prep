import { useState } from 'react';
import { ArrowLeft, Calculator, Sparkles } from 'lucide-react';
import { RoundingSimulator } from './RoundingSimulator';
import { StatsCalculator } from './StatsCalculator';

interface ToolsViewProps {
  onBack: () => void;
}

export function ToolsView({ onBack }: ToolsViewProps) {
  const [activeTab, setActiveTab] = useState<'rounding' | 'stats'>('rounding');

  return (
    <div className="content-container">
      <div className="view-header-bar">
        <button type="button" className="secondary-btn" onClick={onBack}>
          <ArrowLeft size={18} />
          <span>返回学习章节</span>
        </button>
      </div>

      <section className="chapter-hero">
        <div className="chapter-meta-row">
          <span className="subject-badge">随时可调出 · 傻瓜式互动演练</span>
        </div>
        <h1 className="chapter-title">计量备考实用小工具箱</h1>
        <p className="chapter-tagline">
          光看书容易迷糊，自己输几个数点一点，看系统一步步拆给你看，两分钟就能把修约和标准偏差彻底摸透！
        </p>
      </section>

      <div className="tool-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'rounding'}
          className={`tool-tab-btn ${activeTab === 'rounding' ? 'active' : ''}`}
          onClick={() => setActiveTab('rounding')}
        >
          <Sparkles size={19} />
          <span>四舍六入五成双 · 修约模拟器</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'stats'}
          className={`tool-tab-btn ${activeTab === 'stats' ? 'active' : ''}`}
          onClick={() => setActiveTab('stats')}
        >
          <Calculator size={19} />
          <span>平均值与标准偏差 · 基础计算演练器</span>
        </button>
      </div>

      {activeTab === 'rounding' ? <RoundingSimulator /> : <StatsCalculator />}
    </div>
  );
}
