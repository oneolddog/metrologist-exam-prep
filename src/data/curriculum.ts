import type { ChapterData, QuizQuestion, SubjectId } from '../types';
import { SUBJECT1_CHAPTERS } from './chaptersPart1';
import { SUBJECT2_CHAPTERS } from './chaptersPart2';

export const CHAPTERS: ChapterData[] = [...SUBJECT1_CHAPTERS, ...SUBJECT2_CHAPTERS];

export const SUBJECTS: { id: SubjectId; code: string; name: string; chapterIds: string[] }[] = [
  {
    id: 'subject1',
    code: '科目一',
    name: '《计量法律法规及综合知识》',
    chapterIds: SUBJECT1_CHAPTERS.map((c) => c.id),
  },
  {
    id: 'subject2',
    code: '科目二',
    name: '《计量专业实务与案例分析》',
    chapterIds: SUBJECT2_CHAPTERS.map((c) => c.id),
  },
];

export const ALL_QUESTIONS_BY_ID: Record<string, QuizQuestion & { chapterTitle: string; chapterNumber: number }> =
  CHAPTERS.reduce(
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
