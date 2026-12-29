import { Compass, Trophy, FileText, Flame, BookMarked } from 'lucide-react';

interface StudyGuideCardProps {
  masteredCount: number;
  totalChapters: number;
  passedPapersCount: number;
  totalPapers: number;
  mistakeCount: number;
  onGoPastPapers: () => void;
  onGoCheatsheet: () => void;
  onGoMock: () => void;
  onGoMistakes: () => void;
}

export function StudyGuideCard({
  masteredCount,
  totalChapters,
  passedPapersCount,
  totalPapers,
  mistakeCount,
  onGoPastPapers,
  onGoCheatsheet,
  onGoMock,
  onGoMistakes,
}: StudyGuideCardProps) {
  let coachTip = '';
  if (masteredCount < totalChapters) {
    coachTip = `当前已完成 ${masteredCount}/${totalChapters} 章基础课。每天稳扎稳打看 1 章大白话 + 做完本页 10 道随堂题并打卡，7 天就能把全书骨架全打通！`;
  } else if (passedPapersCount < Math.min(3, totalPapers)) {
    coachTip = `7 章基础课已经全部打卡啦！下一步去「历年真题」把 5 套卷（尤其是第 5 套高频盲区卷）用模考模式刷到 60% 及格以上，上岸基本十拿九稳！`;
  } else if (mistakeCount > 0) {
    coachTip = `基础和真题都过关啦！现在只剩最后一步：去「错题本」把剩余的 ${mistakeCount} 道错题逐个弄懂移出，再考一套 40 题全真耐力卷过 72 分，稳稳上岸！`;
  } else {
    coachTip = `🎉 章节打卡、真题模考、错题清零全部达标！考前每天翻 10 分钟「考前速记」保手感，进考场稳拿 72 分以上！`;
  }

  return (
    <section className="study-guide-card no-print" aria-label="我的上岸通关看板与3步备考用法">
      <header className="study-guide-head">
        <Trophy size={21} style={{ color: 'var(--brand-primary)' }} />
        <h2>我的「稳过 72 分上岸」通关看板</h2>
      </header>

      <div className="readiness-grid">
        <div className="readiness-tile">
          <div className="readiness-num">
            {masteredCount} / {totalChapters}
          </div>
          <div className="readiness-label">基础章节已学会</div>
        </div>
        <div className="readiness-tile">
          <div className="readiness-num">
            {passedPapersCount} / {totalPapers}
          </div>
          <div className="readiness-label">真题/盲区卷已及格</div>
        </div>
        <div className="readiness-tile">
          <div
            className="readiness-num"
            style={mistakeCount > 0 ? { color: 'var(--danger-primary)' } : undefined}
          >
            {mistakeCount} 题
          </div>
          <div className="readiness-label">待清零错题</div>
        </div>
      </div>

      <div className="coach-advice-box">
        <strong>下一步冲刺建议：</strong>
        <span>{coachTip}</span>
      </div>

      <div className="readiness-quick-links">
        <button type="button" className="secondary-btn backup-sm-btn" onClick={onGoPastPapers}>
          <FileText size={16} />
          <span>刷 5 套真题/盲区卷</span>
        </button>
        <button type="button" className="secondary-btn backup-sm-btn" onClick={onGoCheatsheet}>
          <Flame size={16} />
          <span>背一页纸考前速记</span>
        </button>
        <button type="button" className="secondary-btn backup-sm-btn" onClick={onGoMock}>
          <Trophy size={16} />
          <span>考 40 题全真耐力卷</span>
        </button>
        {mistakeCount > 0 && (
          <button type="button" className="secondary-btn backup-sm-btn" onClick={onGoMistakes}>
            <BookMarked size={16} />
            <span>去清错题本（{mistakeCount}）</span>
          </button>
        )}
      </div>

      <hr className="sidebar-divider" style={{ margin: '18px 0 14px' }} />

      <div className="study-guide-head" style={{ marginBottom: 10 }}>
        <Compass size={19} style={{ color: 'var(--brand-primary)' }} />
        <h3 style={{ margin: 0, fontSize: '0.98rem', color: 'var(--brand-primary)' }}>
          零基础「3 步备考用法」（30 天稳妥上岸节奏）
        </h3>
      </div>

      <ol className="study-guide-steps">
        <li>
          <strong>第 1～10 天：每天看 1 章大白话 + 顺手做 10 道随堂题</strong>
          <span>
            别死背教材定义！先读绿色「说人话」和蓝色「举个例子」听明白，念两遍橙色「速记口诀」，做完 10 道题后点底部大按钮打卡。
          </span>
        </li>
        <li>
          <strong>第 11～22 天：分科刷「历年真题」5 套卷（尤其第 5 套盲区卷）</strong>
          <span>
            先用「背题/练习模式」把安全防护、注册制度、建标 En 验证、0.29d 这些高频考点摸透，再用「模考模式」测试过 60% 及格线。
          </span>
        </li>
        <li>
          <strong>考前 1 周：主攻「考前速记」+ 清空「错题本」+ 考 40 题全真卷</strong>
          <span>
            进考场牢记多选题保分铁律：错选 1 个整题 0 分，少选全对每项 0.5 分——拿不准的选项狠心扔掉，稳拿 72 分以上轻松上岸！
          </span>
        </li>
      </ol>
    </section>
  );
}
