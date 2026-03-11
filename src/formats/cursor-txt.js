'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Parse Cursor .txt transcript format.
 * Format: "user:\n<content>\n\nassistant:\n<content>" with [Tool call] / [Tool result] blocks.
 * Multiple "assistant:" blocks can follow one "user:" block (continuation).
 */
function parseCursorTxt(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const blocks = splitByBlocks(raw);
  const interchanges = [];

  for (const block of blocks) {
    if (block.role === 'user' && block.content) {
      interchanges.push({
        human: { content: block.content },
        agent: [],
      });
    } else if (block.role === 'assistant' && interchanges.length > 0) {
      const last = interchanges[interchanges.length - 1];
      const agentParts = parseAssistantBlock(block.content);
      last.agent.push(...agentParts);
    }
  }

  const base = path.basename(filePath, '.txt');
  return {
    source_type: 'cursor',
    source_path: filePath,
    conversation_id: base,
    started_at: null,
    interchanges,
  };
}

function splitByBlocks(raw) {
  const re = /^(user|assistant):\s*$/gim;
  const matches = [];
  let m;
  while ((m = re.exec(raw)) !== null) {
    matches.push({ role: m[1].toLowerCase(), index: m.index });
  }
  const blocks = [];
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index;
    const end = matches[i + 1] ? matches[i + 1].index : raw.length;
    let content = raw.slice(start, end);
    const firstLineEnd = content.indexOf('\n');
    content = firstLineEnd >= 0 ? content.slice(firstLineEnd + 1).trim() : '';
    blocks.push({ role: matches[i].role, content });
  }
  return blocks;
}

function parseAssistantBlock(content) {
  const parts = [];
  const lines = content.split('\n');
  let i = 0;
  let buf = [];

  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith('[Tool call]') || line.startsWith('[Tool result]')) {
      if (buf.length > 0) {
        parts.push({ type: 'text', content: buf.join('\n').trim() });
        buf = [];
      }
      const block = [line];
      i++;
      while (i < lines.length && !lines[i].match(/^(user|assistant):\s*$/)) {
        block.push(lines[i]);
        i++;
      }
      const type = line.includes('Tool call') ? 'tool_call' : 'tool_result';
      parts.push({ type, content: block.join('\n') });
    } else {
      buf.push(line);
      i++;
    }
  }
  if (buf.length > 0) {
    parts.push({ type: 'text', content: buf.join('\n').trim() });
  }
  return parts;
}

module.exports = { parseCursorTxt };
