import type { Book, Run } from '../../paginated/types';

type Style = { bold?: boolean; italic?: boolean; heading?: Run['heading'] };

const WORD = /\w/;

/** Reads Markdown into styled text. Links and images become their text; HTML tags are dropped. */
export function parseMarkdown(source: string): Book {
  const text = source.replace(/^﻿/, '').replace(/\r\n?/g, '\n').replace(/^---\n[\s\S]*?\n---\n/, '');
  const runs: Run[] = [];
  let pendingBreaks = 0;

  const push = (value: string, style: Style) => {
    if (!value) return;
    const prefix = runs.length ? '\n'.repeat(pendingBreaks) : '';
    pendingBreaks = 0;
    const last = runs[runs.length - 1];
    if (last && prefix) last.text += prefix;
    if (last && last.bold === style.bold && last.italic === style.italic && last.heading === style.heading) {
      last.text += value;
    } else {
      runs.push({ text: value, ...(style.bold && { bold: true }), ...(style.italic && { italic: true }), ...(style.heading && { heading: style.heading }) });
    }
  };

  let fence: string | null = null;
  let previousBlank = true;

  for (const line of text.split('\n')) {
    const fenceMatch = /^\s*(```+|~~~+)/.exec(line);
    if (fenceMatch) {
      if (fence === null) fence = fenceMatch[1][0];
      else if (fenceMatch[1][0] === fence) fence = null;
      pendingBreaks = Math.max(pendingBreaks, 2);
      continue;
    }
    if (fence !== null) {
      pendingBreaks = Math.max(pendingBreaks, 1);
      push(line, {});
      continue;
    }

    if (!line.trim()) {
      previousBlank = true;
      pendingBreaks = Math.max(pendingBreaks, 2);
      continue;
    }
    // Horizontal rules and table separators.
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line) || /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(line)) {
      previousBlank = false;
      continue;
    }

    let content = line;
    const style: Style = {};
    const heading = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(content);
    if (heading) {
      content = heading[2];
      style.heading = heading[1].length <= 2 ? 1 : 2;
      style.bold = true;
    } else {
      content = content.replace(/^\s*(>\s?)+/, '');
      const bullet = /^(\s*)[-*+]\s+(\[[ xX]\]\s+)?(.*)$/.exec(content);
      const numbered = /^(\s*)(\d+)[.)]\s+(.*)$/.exec(content);
      if (bullet) content = `${'  '.repeat(Math.floor(bullet[1].length / 2))}• ${bullet[3]}`;
      else if (numbered) content = `${'  '.repeat(Math.floor(numbered[1].length / 2))}${numbered[2]}. ${numbered[3]}`;
      else if (content.includes('|') && /^\s*\|.*\|\s*$/.test(content)) {
        content = content.trim().slice(1, -1).split('|').map((cell) => cell.trim()).join('   ');
      } else if (/^( {4}|\t)/.test(content) && previousBlank) content = content.replace(/^( {4}|\t)/, '');
    }

    // Consecutive lines of one paragraph are joined; a list item or heading starts a new line.
    const startsBlock = previousBlank || heading || /^\s*([•]|\d+\.)\s/.test(content) || style.heading;
    pendingBreaks = Math.max(pendingBreaks, startsBlock ? (previousBlank || heading ? 2 : 1) : 0);
    if (!startsBlock && runs.length) {
      pendingBreaks = 0;
      push(' ', {});
    }
    inline(content, style, push);
    if (heading) pendingBreaks = 2;
    previousBlank = false;
  }

  if (!runs.length) throw new Error('This file is empty.');
  return { chapters: [[{ kind: 'text', runs }]] };
}

/** Handles `**bold**`, `*italic*`, `_italic_`, `` `code` ``, links, images and escapes. */
function inline(raw: string, base: Style, push: (text: string, style: Style) => void) {
  const value = raw
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1')
    .replace(/<\/?[a-zA-Z][^>]*>/g, '')
    .replace(/<(https?:\/\/[^>]+)>/g, '$1');

  let bold = false;
  let italic = false;
  let buffer = '';
  const flush = () => {
    push(buffer, { ...base, ...((bold || base.bold) && { bold: true }), ...(italic && { italic: true }) });
    buffer = '';
  };

  for (let i = 0; i < value.length; i++) {
    const char = value[i];
    if (char === '\\' && i + 1 < value.length) {
      buffer += value[++i];
    } else if (char === '`') {
      const end = value.indexOf('`', i + 1);
      if (end === -1) buffer += char;
      else {
        buffer += value.slice(i + 1, end);
        i = end;
      }
    } else if ((char === '*' || char === '_') && value[i + 1] === char) {
      if (char === '_' && (WORD.test(value[i - 1] ?? '') || WORD.test(value[i + 2] ?? '')) && !bold) {
        buffer += char + char;
      } else {
        flush();
        bold = !bold;
      }
      i++;
    } else if (char === '*' || char === '_') {
      const intraword = WORD.test(value[i - 1] ?? '') && WORD.test(value[i + 1] ?? '');
      if (char === '_' && intraword) buffer += char;
      else if (char === '*' && value[i + 1] === ' ' && !italic) buffer += char;
      else {
        flush();
        italic = !italic;
      }
    } else if (char === '~' && value[i + 1] === '~') {
      i++;
    } else {
      buffer += char;
    }
  }
  flush();
}
