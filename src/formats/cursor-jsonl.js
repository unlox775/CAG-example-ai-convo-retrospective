'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Parse Cursor .jsonl transcript format.
 * Each line: { role: "user"|"assistant", message: { content: [{ type: "text", text: "..." }] } }
 */
function parseCursorJsonl(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const lines = raw.split('\n').filter(Boolean);
  const interchanges = [];
  let currentHuman = null;
  let currentAgent = [];

  function flush() {
    if (currentHuman && currentAgent.length > 0) {
      interchanges.push({ human: currentHuman, agent: currentAgent });
    }
    currentHuman = null;
    currentAgent = [];
  }

  for (const line of lines) {
    let obj;
    try {
      obj = JSON.parse(line);
    } catch {
      continue;
    }
    const role = obj.role;
    const content = obj.message?.content || obj.content || [];
    const text = extractText(content);

    if (role === 'user') {
      flush();
      if (text) currentHuman = { content: text, raw: obj };
    } else if (role === 'assistant') {
      if (text) {
        currentAgent.push({ type: 'text', content: text, raw: obj });
      }
    }
  }
  flush();

  const dir = path.dirname(filePath);
  const base = path.basename(dir); // folder name is usually the UUID
  return {
    source_type: 'cursor',
    source_path: filePath,
    conversation_id: base,
    started_at: null,
    interchanges,
  };
}

function extractText(content) {
  if (!Array.isArray(content)) return '';
  for (const c of content) {
    if (c.type === 'text' && c.text) return c.text;
  }
  return '';
}

module.exports = { parseCursorJsonl };
