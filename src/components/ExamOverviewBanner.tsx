import { useState } from 'react';
import { Calendar, Clock, ChevronDown, ChevronUp, Info, CheckCircle2 } from 'lucide-react';

export function ExamOverviewBanner() {
  const [expanded, setExpanded] = useState(true);

  return (
    <section className="exam-overview-card no-print" aria-label="二级注册计量师考试时间与科目说明">
      <div className="exam-overview-header">
        <div className="exam-overview-title-wrap">
          <span className="exam-overview-icon">
            <Calendar size={20} />
          </span>
          <div>
            <h2 className="exam-overview-title">二级注册计量师 · 考试时间与科目一眼看懂</h2>
            <p className="exam-overview-sub">
              每年 6 月中旬考 1 天 · 共 2 科全为选择题（无主观大题）· 每科 100 分满分 / 60 分及格 · 成绩 2 年滚动
            </p>
          </div>
        </div>

        <button
          type="button"
          className="exam-overview-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
        >
          <span>{expanded ? '收起须知' : '展开看考试安排'}</span>
          {expanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
        </button>
      </div>

      {expanded && (
        <div className="exam-overview-body">
          <div className="exam-subjects-grid">
            <div className="exam-subject-box s1">
              <div className="exam-time-chip">
                <Clock size={15} />
                <span>上午 09:00 – 11:30（2.5 小时）</span>
              </div>
              <h3>第一科：《计量法律法规及综合知识》</h3>
              <p className="exam-subject-desc">
                <strong>考什么（大白话）：</strong>
                前半部分考《计量法》、强检清单、法定单位、注册/CMA/CNAS/授权和实验室安全；后半部分考误差、不确定度、数据修约和计量基础概念。
              </p>
              <div className="exam-subject-meta">
                <span>题型：全客观题（单选 + 多选）</span>
                <span>通关秘诀：记清硬数字 + 口诀 + 单位避坑，最容易拿高分！</span>
              </div>
            </div>

            <div className="exam-subject-box s2">
              <div className="exam-time-chip">
                <Clock size={15} />
                <span>下午 14:00 – 16:30（2.5 小时）</span>
              </div>
              <h3>第二科：《计量专业实务与案例分析》</h3>
              <p className="exam-subject-desc">
                <strong>考什么（大白话）：</strong>
                别被“案例分析”吓到！<strong>二级没有手写问答题，全部是选择题！</strong>
                主要考电子秤/压力表/卡尺等仪器特性、检定校准流程、原始记录改错、建标/比对审核，以及套路固定的不确定度与标准偏差计算。
              </p>
              <div className="exam-subject-meta">
                <span>题型：全客观题（单选 + 多选 + 案例选择题）</span>
                <span>通关秘诀：背熟 5 步计算模板 + 现场找错 8 大雷区，稳稳过 60 分！</span>
              </div>
            </div>
          </div>

          <div className="exam-rules-strip">
            <div className="exam-rule-item">
              <CheckCircle2 size={16} style={{ color: 'var(--brand-primary)', flexShrink: 0 }} />
              <span>
                <strong>考试月份：</strong>通常在每年 <strong>6 月中旬</strong>（报名一般在 4 月前后，具体日期以中国人事考试网当年通知为准）。
              </span>
            </div>
            <div className="exam-rule-item">
              <CheckCircle2 size={16} style={{ color: 'var(--brand-primary)', flexShrink: 0 }} />
              <span>
                <strong>成绩滚动：</strong>两科成绩实行<strong>连续 2 年滚动有效</strong>（今年先过 1 科，明年过另 1 科照样拿证，心理压力小一半！）。
              </span>
            </div>
            <div className="exam-rule-item">
              <Info size={16} style={{ color: 'var(--warn-primary)', flexShrink: 0 }} />
              <span>
                <strong>编写依据：</strong>
                本系统紧扣官方统编教材<strong>《二级注册计量师基础知识及专业实务（第 5 版）》</strong>及国家核心计量规范，按零基础易懂顺序重编为 10 大章，学完即可覆盖两科核心必考点！
              </span>
            </div>
            <div className="exam-rule-item">
              <Info size={16} style={{ color: 'var(--warn-primary)', flexShrink: 0 }} />
              <span>
                <strong>多选保分：</strong>每科满分的 <strong>60%（60 分）</strong>即合格。多选题错选/多选 0 分，少选且全对每项得 0.5 分——拿不准宁可少选！
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
