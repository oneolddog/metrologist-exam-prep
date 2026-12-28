export interface ResidualRow {
  index: number;
  value: number;
  residual: number;
  squaredResidual: number;
}

export interface StatsCalculationResult {
  valid: boolean;
  error?: string;
  values: number[];
  count: number;
  sum: number;
  mean: number;
  min: number;
  max: number;
  range: number;
  sumOfSquares: number;
  variance: number;
  stdDevSingle: number; // s(x)
  stdDevMean: number; // s(x̄) = s(x) / sqrt(n) = u_A
  rows: ResidualRow[];
}

export function parseMeasurementNumbers(raw: string): { values: number[]; invalidTokens: string[] } {
  const tokens = raw
    .replace(/[，、；;|\n\t]+/g, ' ')
    .replace(/,/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const values: number[] = [];
  const invalidTokens: string[] = [];

  for (const token of tokens) {
    if (/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(token)) {
      const num = Number(token);
      if (Number.isFinite(num)) {
        values.push(num);
        continue;
      }
    }
    invalidTokens.push(token);
  }

  return { values, invalidTokens };
}

export function calculateMeasurementStats(raw: string): StatsCalculationResult {
  const { values, invalidTokens } = parseMeasurementNumbers(raw);

  if (invalidTokens.length > 0) {
    return {
      valid: false,
      error: `这几个内容识别不了数字：${invalidTokens.join('、')}。请只输入数字，用空格或逗号隔开。`,
      values: [],
      count: 0,
      sum: 0,
      mean: 0,
      min: 0,
      max: 0,
      range: 0,
      sumOfSquares: 0,
      variance: 0,
      stdDevSingle: 0,
      stdDevMean: 0,
      rows: [],
    };
  }

  if (values.length < 2) {
    return {
      valid: false,
      error: '至少要输入 2 个测量值，才能算实验标准偏差哦（因为公式分母是 n − 1，只有 1 个数没法除以 0）。',
      values,
      count: values.length,
      sum: 0,
      mean: 0,
      min: 0,
      max: 0,
      range: 0,
      sumOfSquares: 0,
      variance: 0,
      stdDevSingle: 0,
      stdDevMean: 0,
      rows: [],
    };
  }

  const count = values.length;
  const sum = values.reduce((acc, v) => acc + v, 0);
  const mean = sum / count;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min;

  const rows: ResidualRow[] = values.map((value, idx) => {
    const residual = value - mean;
    return {
      index: idx + 1,
      value,
      residual,
      squaredResidual: residual * residual,
    };
  });

  const sumOfSquares = rows.reduce((acc, r) => acc + r.squaredResidual, 0);
  const variance = sumOfSquares / (count - 1);
  const stdDevSingle = Math.sqrt(variance);
  const stdDevMean = stdDevSingle / Math.sqrt(count);

  return {
    valid: true,
    values,
    count,
    sum,
    mean,
    min,
    max,
    range,
    sumOfSquares,
    variance,
    stdDevSingle,
    stdDevMean,
    rows,
  };
}

export function formatNum(num: number, maxDecimals = 5): string {
  if (Math.abs(num) < 1e-12) return '0';
  return Number(num.toFixed(maxDecimals)).toString();
}
