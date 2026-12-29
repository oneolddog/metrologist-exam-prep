export type SubjectId = 'subject1' | 'subject2';

export type QuestionType = 'single' | 'multiple';

export interface WorkedStep {
  stepNumber: number;
  title: string;
  action: string;
  calculatorHint?: string;
  result: string;
}

export interface WorkedExample {
  title: string;
  scenario: string;
  dataText: string;
  steps: WorkedStep[];
  conclusion: string;
}

export interface KeyPointItem {
  label: string;
  detail: string;
  tone?: 'neutral' | 'good' | 'warn';
}

export interface LessonMiniTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface LessonCardData {
  id: string;
  number: string;
  title: string;
  plainTalk: string;
  example: string;
  officialTerm: string;
  pitfalls: string[];
  mnemonic: string;
  keyPoints?: KeyPointItem[];
  miniTable?: LessonMiniTable;
  workedExample?: WorkedExample;
}

export interface ComparisonRow {
  dimension: string;
  left: string;
  right: string;
  extra?: string;
}

export interface ComparisonTableData {
  id: string;
  title: string;
  subtitle: string;
  metaphor: string;
  headers: [string, string, string] | [string, string, string, string];
  rows: ComparisonRow[];
  takeaway: string;
}

export interface ExamStrategyCard {
  id: string;
  title: string;
  ruleSummary: string;
  goldenFormula: string;
  doList: string[];
  dontList: string[];
  trapWords: { word: string; tip: string }[];
}

export interface QuizOption {
  key: 'A' | 'B' | 'C' | 'D' | 'E';
  text: string;
}

export interface QuizQuestion {
  id: string;
  chapterId: string;
  type: QuestionType;
  stem: string;
  options: QuizOption[];
  correctAnswers: ('A' | 'B' | 'C' | 'D' | 'E')[];
  plainExplanation: string;
  examPoint: string;
}

export interface ChapterData {
  id: string;
  chapterNumber: number;
  subjectId: SubjectId;
  subjectName: string;
  title: string;
  shortTitle: string;
  tagline: string;
  estimatedMinutes: number;
  embeddedTool?: 'rounding' | 'stats';
  lessons: LessonCardData[];
  comparisonTables?: ComparisonTableData[];
  examStrategy?: ExamStrategyCard;
  quiz: QuizQuestion[];
}

export interface MistakeRecord {
  questionId: string;
  chapterId: string;
  wrongAnswers: string[];
  wrongCount: number;
  lastWrongAt: number;
}

export type FontSizeMode = 'normal' | 'large';

export type ActiveView = 'chapter' | 'cheatsheet' | 'mock' | 'mistakes' | 'tools';
