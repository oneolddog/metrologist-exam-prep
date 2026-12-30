import type { PastPaperSet, QuizOption, QuizQuestion, SubjectId } from '../types';
import { SUBJECT1_PAST_PAPERS } from './pastPapersS1';
import { SUBJECT2_PAST_PAPERS } from './pastPapersS2';
import { BLINDSPOT_PAST_PAPER } from './pastPapersBlindspot';
import { COMPLETE_SYLLABUS_PAPER } from './pastPapersComplete';
import { FINAL_SPRINT_PAPER } from './pastPapersFinal';

export const BUILTIN_PAST_PAPERS: PastPaperSet[] = [
  ...SUBJECT1_PAST_PAPERS,
  ...SUBJECT2_PAST_PAPERS,
  BLINDSPOT_PAST_PAPER,
  COMPLETE_SYLLABUS_PAPER,
  FINAL_SPRINT_PAPER,
];

export const PAST_PAPER_JSON_TEMPLATE = `{
  "subjectId": "subject1",
  "yearLabel": "2024 真题导入",
  "title": "2024 年科目一真题回忆卷（自建）",
  "description": "我从网上整理的真题回忆卷，方便反复刷题。",
  "questions": [
    {
      "type": "single",
      "sourceTag": "recall",
      "sourceLabel": "2024 真题回忆",
      "stem": "《计量标准考核证书》的有效期一般为几年？",
      "options": [
        { "key": "A", "text": "2 年" },
        { "key": "B", "text": "3 年" },
        { "key": "C", "text": "4 年" },
        { "key": "D", "text": "5 年" }
      ],
      "correctAnswers": ["C"],
      "plainExplanation": "硬性期限题：计量标准考核证书有效期 4 年，届满前 6 个月申请复查。",
      "pitfallTip": "记住口诀：四年有效，半年复查！",
      "examPoint": "计量标准考核有效期"
    },
    {
      "type": "multiple",
      "sourceTag": "recall",
      "sourceLabel": "2024 真题回忆",
      "stem": "以下哪些属于我国法定计量单位？",
      "options": [
        { "key": "A", "text": "吨（t）" },
        { "key": "B", "text": "市斤" },
        { "key": "C", "text": "升（L）" },
        { "key": "D", "text": "小时（h）" }
      ],
      "correctAnswers": ["A", "C", "D"],
      "plainExplanation": "吨、升、小时是国家选定的合法非 SI 单位；市斤是非法定单位不能选。",
      "pitfallTip": "别把日常口语里的市斤、公斤选进去！",
      "examPoint": "法定计量单位"
    }
  ]
}`;

const VALID_KEYS = new Set(['A', 'B', 'C', 'D', 'E']);

export function parseCustomPastPaperJson(
  rawText: string
): { ok: true; paper: PastPaperSet } | { ok: false; error: string } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, error: '请先粘贴真题 JSON 内容，或点击“从文件导入”。' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      ok: false,
      error: 'JSON 格式有语法错误（比如少了引号、逗号或大括号），请对照上方标准模板检查后再试。',
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: '最外层应该是一个大括号 { ... } 包起来的套卷对象。' };
  }

  const obj = parsed as Record<string, unknown>;
  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  if (!title) {
    return { ok: false, error: '缺少套卷标题（"title" 字段不能为空）。' };
  }

  const subjectId: SubjectId = obj.subjectId === 'subject2' ? 'subject2' : 'subject1';
  const subjectName =
    subjectId === 'subject1'
      ? '科目一：《计量法律法规及综合知识》'
      : '科目二：《计量专业实务与案例分析》';

  const yearLabel =
    typeof obj.yearLabel === 'string' && obj.yearLabel.trim()
      ? obj.yearLabel.trim()
      : '用户导入卷';

  const description =
    typeof obj.description === 'string' && obj.description.trim()
      ? obj.description.trim()
      : '用户通过 JSON 手动导入的真题练习卷。';

  if (!Array.isArray(obj.questions) || obj.questions.length === 0) {
    return { ok: false, error: '缺少题目列表（"questions" 必须是至少包含 1 道题的数组）。' };
  }

  const paperId = `custom-paper-${Date.now()}`;
  const validQuestions: QuizQuestion[] = [];

  for (let i = 0; i < obj.questions.length; i++) {
    const rawQ = obj.questions[i] as Record<string, unknown> | null;
    if (!rawQ || typeof rawQ !== 'object') {
      return { ok: false, error: `第 ${i + 1} 道题格式不对，应该是一个对象。` };
    }

    const type = rawQ.type === 'multiple' ? 'multiple' : 'single';
    const stem = typeof rawQ.stem === 'string' ? rawQ.stem.trim() : '';
    if (!stem) {
      return { ok: false, error: `第 ${i + 1} 道题缺少题干（"stem" 字段）。` };
    }

    if (!Array.isArray(rawQ.options) || rawQ.options.length < 2) {
      return { ok: false, error: `第 ${i + 1} 道题至少需要 2 个选项（"options" 数组）。` };
    }

    const options: QuizOption[] = [];
    const optKeySet = new Set<string>();
    for (let j = 0; j < rawQ.options.length; j++) {
      const opt = rawQ.options[j] as Record<string, unknown> | null;
      const key = typeof opt?.key === 'string' ? opt.key.trim().toUpperCase() : '';
      const text = typeof opt?.text === 'string' ? opt.text.trim() : '';
      if (!VALID_KEYS.has(key) || !text) {
        return {
          ok: false,
          error: `第 ${i + 1} 道题的第 ${j + 1} 个选项格式不对（key 需为 A-E，且 text 不能为空）。`,
        };
      }
      optKeySet.add(key);
      options.push({ key: key as QuizOption['key'], text });
    }

    if (!Array.isArray(rawQ.correctAnswers) || rawQ.correctAnswers.length === 0) {
      return { ok: false, error: `第 ${i + 1} 道题缺少正确答案（"correctAnswers" 数组）。` };
    }

    const correctAnswers: QuizOption['key'][] = [];
    for (const ans of rawQ.correctAnswers) {
      const k = typeof ans === 'string' ? ans.trim().toUpperCase() : '';
      if (!optKeySet.has(k)) {
        return {
          ok: false,
          error: `第 ${i + 1} 道题的正确答案 "${k}" 不在选项列表中。`,
        };
      }
      correctAnswers.push(k as QuizOption['key']);
    }

    if (type === 'single' && correctAnswers.length !== 1) {
      return { ok: false, error: `第 ${i + 1} 道题是单选题，只能有 1 个正确答案。` };
    }
    if (type === 'multiple' && correctAnswers.length < 2) {
      return { ok: false, error: `第 ${i + 1} 道题是多选题，至少需要 2 个正确答案。` };
    }

    const sourceTag =
      rawQ.sourceTag === 'recall' || rawQ.sourceTag === 'simulated'
        ? rawQ.sourceTag
        : 'custom';

    validQuestions.push({
      id: `${paperId}-q${i + 1}`,
      chapterId:
        typeof rawQ.chapterId === 'string' && /^ch([1-9]|10)$/.test(rawQ.chapterId)
          ? rawQ.chapterId
          : subjectId === 'subject1'
            ? 'ch1'
            : 'ch5',
      type,
      stem,
      options,
      correctAnswers,
      plainExplanation:
        typeof rawQ.plainExplanation === 'string' && rawQ.plainExplanation.trim()
          ? rawQ.plainExplanation.trim()
          : '该题为用户自行导入真题，暂未填写解析。',
      pitfallTip:
        typeof rawQ.pitfallTip === 'string' && rawQ.pitfallTip.trim()
          ? rawQ.pitfallTip.trim()
          : undefined,
      examPoint:
        typeof rawQ.examPoint === 'string' && rawQ.examPoint.trim()
          ? rawQ.examPoint.trim()
          : '导入真题',
      sourceTag,
      sourceLabel:
        typeof rawQ.sourceLabel === 'string' && rawQ.sourceLabel.trim()
          ? rawQ.sourceLabel.trim()
          : '用户自行导入真题',
    });
  }

  return {
    ok: true,
    paper: {
      id: paperId,
      subjectId,
      subjectName,
      yearLabel,
      title,
      description,
      paperSourceNote: '由您手动通过 JSON 导入并保存在本机浏览器中。',
      isCustom: true,
      questions: validQuestions,
    },
  };
}
