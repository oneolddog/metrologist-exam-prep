import type { ChapterData, QuizQuestion, SubjectId } from '../types';
import { SUBJECT1_CHAPTERS } from './chaptersPart1';
import { SUBJECT2_CHAPTERS } from './chaptersPart2';
import { EXTRA_CHAPTERS } from './chaptersExtra';

const ch8 = EXTRA_CHAPTERS.find((c) => c.id === 'ch8')!;
const ch9 = EXTRA_CHAPTERS.find((c) => c.id === 'ch9')!;
const ch10 = EXTRA_CHAPTERS.find((c) => c.id === 'ch10')!;

const ch4ToCh6 = SUBJECT2_CHAPTERS.filter((c) => c.id !== 'ch7');
const ch7Final = SUBJECT2_CHAPTERS.find((c) => c.id === 'ch7')!;

// 按学习逻辑排成清晰的 10 章体系（科目一 4 章 + 科目二 6 章），同时完整保留原有 ch1-ch7 ID 以兼容已保存的本地学习进度
const RAW_ORDERED_CHAPTERS: ChapterData[] = [
  ...SUBJECT1_CHAPTERS,
  ch8,
  ...ch4ToCh6,
  ch9,
  ch10,
  ch7Final,
];

export const CHAPTERS: ChapterData[] = RAW_ORDERED_CHAPTERS.map((ch, idx) => ({
  ...ch,
  chapterNumber: idx + 1,
  lessons: ch.lessons.map((lesson, lIdx) => ({
    ...lesson,
    number: `${idx + 1}.${lIdx + 1}`,
  })),
}));

export const SUBJECTS: { id: SubjectId; code: string; name: string; chapterIds: string[] }[] = [
  {
    id: 'subject1',
    code: '科目一',
    name: '《计量法律法规及综合知识》',
    chapterIds: CHAPTERS.filter((c) => c.subjectId === 'subject1').map((c) => c.id),
  },
  {
    id: 'subject2',
    code: '科目二',
    name: '《计量专业实务与案例分析》',
    chapterIds: CHAPTERS.filter((c) => c.subjectId === 'subject2').map((c) => c.id),
  },
];

export const ALL_QUESTIONS_BY_ID: Record<
  string,
  QuizQuestion & { chapterTitle: string; chapterNumber: number }
> = CHAPTERS.reduce(
  (acc, chapter) => {
    for (const q of chapter.quiz) {
      acc[q.id] = {
        ...q,
        chapterTitle: chapter.title,
        chapterNumber: chapter.chapterNumber,
      };
    }
    return acc;
  },
  {} as Record<string, QuizQuestion & { chapterTitle: string; chapterNumber: number }>
);

export function getChapterById(id: string): ChapterData {
  return CHAPTERS.find((c) => c.id === id) ?? CHAPTERS[0];
}
