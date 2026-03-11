'use strict';

/**
 * Convert a parsed conversation (standard interchange format) to markdown.
 * Used for chunk files. Clearly annotates human vs agent, tools, edits.
 */
function interchangeToMarkdown(interchange, index) {
  const parts = [];
  parts.push(`## Interchange ${index + 1}\n`);
  parts.push(`### Human\n\n${interchange.human?.content || '(no content)'}\n`);
  parts.push(`### Agent\n\n`);
  for (const a of interchange.agent || []) {
    if (a.type === 'text') {
      parts.push(a.content + '\n\n');
    } else if (a.type === 'reasoning') {
      parts.push(`*[Reasoning, ${a.duration_ms}ms]*\n\n`);
    } else if (a.type === 'function_call') {
      const name = a.name || 'unknown';
      const args = typeof a.arguments === 'object' ? JSON.stringify(a.arguments, null, 2) : String(a.arguments || '');
      parts.push(`**[Tool: ${name}]**\n\`\`\`\n${args.slice(0, 2000)}\n\`\`\`\n\n`);
    } else if (a.type === 'function_output' || a.type === 'tool_result') {
      parts.push(`*[Tool output]*\n\`\`\`\n${String(a.output || a.content || '').slice(0, 3000)}\n\`\`\`\n\n`);
    } else if (a.type === 'tool_call') {
      parts.push(a.content + '\n\n');
    } else {
      parts.push(a.content + '\n\n');
    }
  }
  return parts.join('');
}

function conversationToMarkdown(parsed) {
  const parts = [];
  parts.push(`# Conversation: ${parsed.source_type} / ${parsed.conversation_id}\n\n`);
  if (parsed.started_at) parts.push(`Started: ${parsed.started_at}\n\n`);
  for (let i = 0; i < (parsed.interchanges || []).length; i++) {
    parts.push(interchangeToMarkdown(parsed.interchanges[i], i));
  }
  return parts.join('');
}

module.exports = { interchangeToMarkdown, conversationToMarkdown };
