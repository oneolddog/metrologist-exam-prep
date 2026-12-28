export interface RoundingResult {
  valid: boolean;
  error?: string;
  originalNormalized: string;
  rounded: string;
  decimalPlaces: number;
  ruleTag: string;
  plainExplanation: string;
  visualParts?: {
    sign: string;
    kept: string;
    firstDropped: string;
    restDropped: string;
  };
  continuousTrapTip?: string;
}

/**
 * Exact string-based implementation of GB/T 8170-2008 "四舍六入五成双"
 * Avoids IEEE-754 floating-point inaccuracies (like 1.005 * 100 = 100.49999999999999).
 */
export function roundHalfToEven(rawInput: string, decimalPlaces: number): RoundingResult {
  const cleaned = rawInput.trim().replace(/，/g, '').replace(/,/g, '').replace(/\s+/g, '');

  if (!cleaned) {
    return {
      valid: false,
      error: '请先输入一个数字，比如 12.345 或 3.15',
      originalNormalized: '',
      rounded: '',
      decimalPlaces,
      ruleTag: '',
      plainExplanation: '',
    };
  }

  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(cleaned)) {
    return {
      valid: false,
      error: '格式不太对哦，请只输入数字、小数点（可选负号），比如 12.345 或 -0.0450',
      originalNormalized: cleaned,
      rounded: '',
      decimalPlaces,
      ruleTag: '',
      plainExplanation: '',
    };
  }

  const dp = Math.max(0, Math.min(6, Math.floor(decimalPlaces)));
  let sign = '';
  let unsigned = cleaned;
  if (unsigned.startsWith('-')) {
    sign = '-';
    unsigned = unsigned.slice(1);
  } else if (unsigned.startsWith('+')) {
    unsigned = unsigned.slice(1);
  }

  let [intPart, fracPart = ''] = unsigned.split('.');
  intPart = intPart.replace(/^0+(?=\d)/, '') || '0';
  const normalizedDisplay = fracPart.length > 0 ? `${sign}${intPart}.${fracPart}` : `${sign}${intPart}`;

  // If the number already has fewer or equal decimal places, pad zeros and explain
  if (fracPart.length <= dp) {
    const paddedFrac = fracPart.padEnd(dp, '0');
    const roundedValue = dp > 0 ? `${intPart}.${paddedFrac}` : intPart;
    const isZero = /^0(\.0+)?$/.test(roundedValue);
    const finalStr = isZero ? roundedValue : `${sign}${roundedValue}`;

    return {
      valid: true,
      originalNormalized: normalizedDisplay,
      rounded: finalStr,
      decimalPlaces: dp,
      ruleTag: fracPart.length === dp ? '刚好够位数，不用改' : '位数不够，末尾补 0',
      plainExplanation:
        fracPart.length === dp
          ? `这个数本来就刚好有 ${dp} 位小数，不需要舍弃任何数字，直接照抄 ${finalStr} 就行。`
          : `这个数的小数位数还不到 ${dp} 位，不需要修约，直接在末尾补 0 凑够 ${dp} 位小数，写成 ${finalStr}（注意：计量里末尾的 0 代表精度，不能随便省掉！）。`,
      visualParts: {
        sign,
        kept: dp > 0 ? `${intPart}.${paddedFrac}` : intPart,
        firstDropped: '',
        restDropped: '',
      },
    };
  }

  const keptFrac = fracPart.slice(0, dp);
  const droppedStr = fracPart.slice(dp);
  const firstDroppedChar = droppedStr[0];
  const restDroppedStr = droppedStr.slice(1);
  const firstDroppedDigit = Number(firstDroppedChar);
  const hasNonZeroAfterFirst = /[1-9]/.test(restDroppedStr);

  // Combined digits of kept part (without decimal point)
  const keptDigitsStr = intPart + keptFrac;
  const lastKeptDigit = Number(keptDigitsStr[keptDigitsStr.length - 1]);
  const lastKeptIsOdd = lastKeptDigit % 2 === 1;

  let shouldRoundUp = false;
  let ruleTag = '';
  let plainExplanation = '';

  const targetDesc = dp === 0 ? '保留整数' : `保留 ${dp} 位小数`;

  if (firstDroppedDigit <= 4) {
    shouldRoundUp = false;
    ruleTag = '四舍（≤ 4 直接舍去）';
    plainExplanation = `要${targetDesc}，往后看紧挨着的第 1 位要舍掉的数字是「${firstDroppedDigit}」。因为 ${firstDroppedDigit} 小于等于 4，直接咔嚓舍掉，前面不动！`;
  } else if (firstDroppedDigit >= 6) {
    shouldRoundUp = true;
    ruleTag = '六入（≥ 6 必须进 1）';
    plainExplanation = `要${targetDesc}，往后看紧挨着的第 1 位要舍掉的数字是「${firstDroppedDigit}」。因为 ${firstDroppedDigit} 大于等于 6，直接往前一位进 1！`;
  } else {
    // firstDroppedDigit === 5
    if (hasNonZeroAfterFirst) {
      shouldRoundUp = true;
      ruleTag = '五后非零就进一';
      plainExplanation = `要${targetDesc}，第 1 位要舍掉的数字是「5」，但千万别急着看奇偶！先往 5 后面瞄一眼，后面还有「${restDroppedStr}」（里面有不是 0 的数），说明它比正中间还多了一点点，所以不管前面是奇是偶，一律往前一位进 1！`;
    } else if (lastKeptIsOdd) {
      shouldRoundUp = true;
      ruleTag = '五后全零 · 奇进（凑双数）';
      plainExplanation = `要${targetDesc}，第 1 位要舍掉的是「5」，而且 5 后面没有非零数字（正好卡在正中间）。这时候看前面最后一位保留数字是「${lastKeptDigit}」，它是个单数（奇数），按照“奇进偶舍、凑成双数”的规矩，进 1 把它变成双数！`;
    } else {
      shouldRoundUp = false;
      ruleTag = '五后全零 · 偶舍（保双数）';
      plainExplanation = `要${targetDesc}，第 1 位要舍掉的是「5」，而且 5 后面没有非零数字（正好卡在正中间）。这时候看前面最后一位保留数字是「${lastKeptDigit}」，它本来就是双数（偶数，含0），按照“奇进偶舍”的规矩，直接舍去，保住这个双数！`;
    }
  }

  let resultBigInt = BigInt(keptDigitsStr);
  if (shouldRoundUp) {
    resultBigInt += 1n;
  }

  let resultDigits = resultBigInt.toString();
  if (dp > 0 && resultDigits.length <= dp) {
    resultDigits = resultDigits.padStart(dp + 1, '0');
  }

  const finalInt = dp > 0 ? resultDigits.slice(0, resultDigits.length - dp) : resultDigits;
  const finalFrac = dp > 0 ? resultDigits.slice(resultDigits.length - dp) : '';
  const unsignedFinal = dp > 0 ? `${finalInt}.${finalFrac}` : finalInt;
  const isZero = /^0(\.0+)?$/.test(unsignedFinal);
  const finalRounded = isZero ? unsignedFinal : `${sign}${unsignedFinal}`;

  // Detect continuous rounding trap (e.g., 15.4546 -> 15.5 if someone mistakenly rounded step-by-step to 15.455 -> 15.46 -> 15.5)
  let continuousTrapTip: string | undefined;
  if (droppedStr.length >= 2 && firstDroppedDigit === 4 && Number(droppedStr[1]) >= 5) {
    continuousTrapTip = `考场防踩坑提醒：这道题千万别分两步修约！如果先修约一次再修约第二次，很容易把「${firstDroppedDigit}${droppedStr[1]}」错进成 5 再进位。记住：必须一眼看死、一步修约到位！`;
  }

  const keptVisual = dp > 0 ? `${intPart}.${keptFrac}` : intPart;

  return {
    valid: true,
    originalNormalized: normalizedDisplay,
    rounded: finalRounded,
    decimalPlaces: dp,
    ruleTag,
    plainExplanation:
      (sign === '-' ? '（负数的修约先不管负号，按正数修约完再把负号戴回去。）' : '') +
      plainExplanation,
    visualParts: {
      sign,
      kept: keptVisual,
      firstDropped: firstDroppedChar,
      restDropped: restDroppedStr,
    },
    continuousTrapTip,
  };
}
