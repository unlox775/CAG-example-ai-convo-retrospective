'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Parse a Codex session JSON file into the standard interchange format.
 * Codex format: { session: { timestamp, id, instructions }, items: [...] }
 * Items: user messages (role: user, content with input_text), reasoning, function_call, function_call_output, assistant messages.
 */
function parseCodexSession(filePath) {
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const session = raw.session || {};
  const items = raw.items || [];
  const interchanges = [];
  let currentHuman = null;
  let currentAgent = [];

  function flushAgent() {
    if (currentHuman && currentAgent.length > 0) {
      interchanges.push({
        human: currentHuman,
        agent: currentAgent,
      });
    }
    currentHuman = null;
    currentAgent = [];
  }

  for (const item of items) {
    if (item.role === 'user' && item.type === 'message') {
      flushAgent();
      const text = extractTextFromContent(item.content);
      if (text) {
        currentHuman = { content: text, raw: item };
      }
    } else if (item.type === 'message' && item.role === 'assistant') {
      const text = extractTextFromContent(item.content);
      if (text) currentAgent.push({ type: 'text', content: text, raw: item });
    } else if (item.type === 'reasoning') {
      // Skip or summarize - we could add a brief "[reasoning]" marker
      currentAgent.push({ type: 'reasoning', duration_ms: item.duration_ms, raw: item });
    } else if (item.type === 'function_call') {
      const args = safeParseJson(item.arguments);
      const name = item.name || 'unknown';
      currentAgent.push({
        type: 'function_call',
        name,
        arguments: args,
        status: item.status,
        raw: item,
      });
    } else if (item.type === 'function_call_output') {
      const out = safeParseJson(item.output);
      const text = out && out.output ? truncate(out.output, 2000) : JSON.stringify(item.output || '').slice(0, 2000);
      currentAgent.push({
        type: 'function_output',
        output: text,
        raw: item,
      });
    }
  }
  flushAgent();

  return {
    source_type: 'codex',
    source_path: filePath,
    conversation_id: session.id || path.basename(filePath, '.json').replace(/^rollout-\d{4}-\d{2}-\d{2}-/, ''),
    started_at: session.timestamp || null,
    interchanges,
  };
}

function extractTextFromContent(content) {
  if (!content || !Array.isArray(content)) return '';
  for (const c of content) {
    if (c.type === 'input_text' && c.text) return c.text;
    if (c.type === 'text' && c.text) return c.text;
  }
  return '';
}

function safeParseJson(s) {
  if (!s) return null;
  try {
    return typeof s === 'string' ? JSON.parse(s) : s;
  } catch {
    return null;
  }
}

function truncate(s, max) {
  if (!s || s.length <= max) return s;
  return s.slice(0, max) + '\n[... truncated]';
}

module.exports = { parseCodexSession };
