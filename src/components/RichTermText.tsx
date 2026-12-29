import { Fragment } from 'react';
import { GLOSSARY_MATCH_TOKENS, type GlossaryEntry } from '../data/glossary';

interface RichTermTextProps {
  text: string;
  onSelectTerm: (entry: GlossaryEntry) => void;
}

/**
 * 将正文中的抽象计量术语自动渲染为带温和虚线下划线的“点词即查”按钮。
 * 为保持版面清爽不眼花，同一段文字中同一个词条只高亮第一次出现。
 */
export function RichTermText({ text, onSelectTerm }: RichTermTextProps) {
  if (!text) return null;

  const matchedEntryIds = new Set<string>();
  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    let bestIndex = -1;
    let bestToken: (typeof GLOSSARY_MATCH_TOKENS)[number] | null = null;

    for (const token of GLOSSARY_MATCH_TOKENS) {
      if (matchedEntryIds.has(token.entry.id)) continue;
      const idx = text.indexOf(token.keyword, cursor);
      if (idx === -1) continue;
      if (
        bestIndex === -1 ||
        idx < bestIndex ||
        (idx === bestIndex && token.keyword.length > (bestToken?.keyword.length ?? 0))
      ) {
        bestIndex = idx;
        bestToken = token;
      }
    }

    if (bestIndex === -1 || !bestToken) {
      nodes.push(<Fragment key={`t-${cursor}`}>{text.slice(cursor)}</Fragment>);
      break;
    }

    if (bestIndex > cursor) {
      nodes.push(<Fragment key={`p-${cursor}`}>{text.slice(cursor, bestIndex)}</Fragment>);
    }

    const chosen = bestToken;
    matchedEntryIds.add(chosen.entry.id);
    nodes.push(
      <button
        key={`g-${bestIndex}-${chosen.entry.id}`}
        type="button"
        className="inline-term-btn"
        title={`点击查看「${chosen.entry.term}」的大白话解释`}
        onClick={() => onSelectTerm(chosen.entry)}
      >
        {chosen.keyword}
        <span className="inline-term-q" aria-hidden="true">
          ?
        </span>
      </button>
    );

    cursor = bestIndex + chosen.keyword.length;
  }

  return <>{nodes}</>;
}
