import { Compass } from 'lucide-react';

export function StudyGuideCard() {
  return (
    <section className="study-guide-card no-print" aria-label="3步备考用法">
      <header className="study-guide-head">
        <Compass size={21} style={{ color: 'var(--brand-primary)' }} />
        <h2>贴心提示：零基础「3 步备考用法」</h2>
      </header>

      <ol className="study-guide-steps">
        <li>
          <strong>每天看 1 章大白话 + 顺手做 10 道随堂题</strong>
          <span>
            别死背枯燥定义！先看绿色「说人话」和蓝色「举个例子」听明白，再念两遍橙色「速记口诀」，马上做完本页 10 道题并点底部大按钮打卡。
          </span>
        </li>
        <li>
          <strong>考前一周重点翻「考前速记」和「错题本」</strong>
          <span>
            临考不用从头啃书！点顶部「考前速记」一页纸过一遍硬性数字和口诀，把「错题本」里的题逐个弄懂移出，再刷 2～3 套「模拟测验」专补低分章节。
          </span>
        </li>
        <li>
          <strong>考场多选题牢记保分铁律：宁可少选，绝不多选！</strong>
          <span>
            二级计量师多选题错选 1 个整题 0 分，少选但全对每个选项稳拿 0.5 分——遇到拿不准的选项，狠心直接扔掉！
          </span>
        </li>
      </ol>
    </section>
  );
}
