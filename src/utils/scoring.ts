import type { QuizQuestion } from '../types';

export type AnswerStatus = 'correct' | 'partial' | 'wrong' | 'unanswered';

export interface QuestionScoreResult {
  status: AnswerStatus;
  earnedScore: number;
  maxScore: number;
}

/**
 * 贴合二级注册计量师真实考试客观题评分规则：
 * - 单选题：每题 1 分，选对得 1 分，选错/未选得 0 分
 * - 多选题：每题 2 分，全对得 2 分；错选或多选任一错误项得 0 分；少选但所选全对，每个正确选项得 0.5 分
 */
export function scoreQuestion(
  question: QuizQuestion,
  selected: string[]
): QuestionScoreResult {
  const maxScore = question.type === 'single' ? 1 : 2;
  if (selected.length === 0) {
    return { status: 'unanswered', earnedScore: 0, maxScore };
  }

  const sortedSel = [...selected].sort();
  const sortedCor = [...question.correctAnswers].sort();

  if (question.type === 'single') {
    const isRight = sortedSel.length === 1 && sortedSel[0] === sortedCor[0];
    return {
      status: isRight ? 'correct' : 'wrong',
      earnedScore: isRight ? 1 : 0,
      maxScore: 1,
    };
  }

  // Multiple choice
  const hasAnyWrong = sortedSel.some((k) => !sortedCor.includes(k as never));
  if (hasAnyWrong) {
    return { status: 'wrong', earnedScore: 0, maxScore: 2 };
  }

  if (sortedSel.length === sortedCor.length) {
    return { status: 'correct', earnedScore: 2, maxScore: 2 };
  }

  // Subset with zero wrong answers -> 0.5 point per correct option selected
  const partialScore = Math.min(1.5, sortedSel.length * 0.5);
  return {
    status: 'partial',
    earnedScore: partialScore,
    maxScore: 2,
  };
}

export function formatScore(score: number): string {
  return Number.isInteger(score) ? String(score) : score.toFixed(1);
}
