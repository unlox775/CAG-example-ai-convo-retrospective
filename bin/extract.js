#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { parseCodexSession } = require('../src/formats/codex');
const { parseCursorTxt } = require('../src/formats/cursor-txt');
const { parseCursorJsonl } = require('../src/formats/cursor-jsonl');
const { chunkConversation } = require('../src/chunker');
const { CHUNK_MAX_BYTES_CURSOR, CHUNK_MAX_BYTES_CODEX } = require('../src/config');
const { conversationToMarkdown } = require('../src/to-markdown');
const { RETROS_DIR, RETRO_ROOT } = require('../src/config');

const MODE = (process.env.MODE || 'cursor').toLowerCase();
const CONVO_ID = process.env.CONVO_ID;
const SOURCE_PATH = process.env.SOURCE_PATH;

if (!CONVO_ID && !SOURCE_PATH) {
  console.error('Usage: CONVO_ID=<id> or SOURCE_PATH=<path> MODE=codex|cursor node bin/extract.js');
  process.exit(1);
}

function findSourcePath() {
  if (SOURCE_PATH && fs.existsSync(SOURCE_PATH)) return SOURCE_PATH;
  const { discoverCodex, discoverCursor } = require('../src/discover');
  const all = MODE === 'codex' ? discoverCodex() : discoverCursor();
  const match = all.find((c) => c.id === CONVO_ID || c.path === SOURCE_PATH);
  return match ? match.path : null;
}

const srcPath = findSourcePath();
if (!srcPath) {
  console.error('Conversation not found:', CONVO_ID || SOURCE_PATH);
  process.exit(1);
}

let parsed;
if (MODE === 'codex') {
  parsed = parseCodexSession(srcPath);
} else {
  if (srcPath.endsWith('.jsonl')) {
    parsed = parseCursorJsonl(srcPath);
  } else {
    parsed = parseCursorTxt(srcPath);
  }
}

const maxChunkBytes = parsed.source_type === 'codex' ? CHUNK_MAX_BYTES_CODEX : CHUNK_MAX_BYTES_CURSOR;
const chunks = chunkConversation(parsed, maxChunkBytes);
let startedAt = parsed.started_at ? new Date(parsed.started_at) : null;
let lastActivityAt = null;
try {
  const st = fs.statSync(parsed.source_path);
  if (!startedAt) startedAt = (st.birthtime && st.birthtime.getTime()) ? st.birthtime : st.mtime;
  lastActivityAt = st.mtime;
} catch (_) {}
if (!startedAt) startedAt = new Date();
if (!lastActivityAt) lastActivityAt = startedAt;
const dateStr = startedAt.toISOString().slice(0, 10);
const spanDays = Math.max(0, Math.ceil((lastActivityAt - startedAt) / (24 * 60 * 60 * 1000)));
const prefix = `${dateStr}_${MODE === 'codex' ? 'codex' : 'cursor'}`;
const tempFolder = path.join(RETROS_DIR, `${prefix}_${parsed.conversation_id.slice(0, 8)}`);
fs.mkdirSync(tempFolder, { recursive: true });

const chunksDir = path.join(tempFolder, 'chunks');
fs.mkdirSync(chunksDir, { recursive: true });

const meta = {
  source_type: parsed.source_type,
  source_path: parsed.source_path,
  conversation_id: parsed.conversation_id,
  started_at: startedAt.toISOString(),
  last_activity_at: lastActivityAt.toISOString(),
  span_days: spanDays,
  mode: MODE,
  temp_folder: path.basename(tempFolder),
  chunk_count: chunks.length,
};
fs.writeFileSync(path.join(tempFolder, 'meta.json'), JSON.stringify(meta, null, 2));

const raw = {
  ...parsed,
  chunks: chunks.map((c, i) => ({
    index: i + 1,
    interchange_count: c.interchanges.length,
    size_bytes: c.sizeBytes,
  })),
};
fs.writeFileSync(path.join(tempFolder, 'raw.json'), JSON.stringify(raw, null, 2), 'utf8');

for (let i = 0; i < chunks.length; i++) {
  const num = String(i + 1).padStart(3, '0');
  const chunkPath = path.join(chunksDir, `chunk_${num}.md`);
  const header = `# Chunk ${i + 1} of ${chunks.length}\n\nSource: ${parsed.source_type} / ${parsed.conversation_id}\n\n`;
  fs.writeFileSync(chunkPath, header + chunks[i].markdown, 'utf8');
}

const initialDesc = parsed.interchanges[0]?.human?.content?.slice(0, 200) || '(no content)';
const readme = `# ${prefix}_${parsed.conversation_id.slice(0, 8)}

**Status:** Extracted — awaiting CAG #1 (naming)

**Description:** ${initialDesc}...

**Chunks:** ${chunks.length}
`;
fs.writeFileSync(path.join(tempFolder, 'README.md'), readme);

console.log(JSON.stringify({
  ok: true,
  temp_folder: tempFolder,
  folder_basename: path.basename(tempFolder),
  conversation_id: parsed.conversation_id,
  chunk_count: chunks.length,
  meta,
}, null, 2));
