#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { RETROS_DIR } = require('../src/config');

const CONVO_ID = process.env.CONVO_ID;
const CHUNK = parseInt(process.env.CHUNK || '0', 10);

if (!CONVO_ID || !CHUNK) {
  console.error('Usage: CONVO_ID=<id> CHUNK=<N> node bin/resolve-chunk.js');
  process.exit(1);
}

const entries = fs.readdirSync(RETROS_DIR);
const match = entries.find((e) => {
  const metaPath = path.join(RETROS_DIR, e, 'meta.json');
  if (!fs.existsSync(metaPath)) return false;
  const m = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  const mid = m.conversation_id || '';
  return mid === CONVO_ID || mid.startsWith(CONVO_ID) || CONVO_ID.startsWith(mid) || e.includes(CONVO_ID) || mid.includes(CONVO_ID);
});

if (!match) {
  console.error('Retro folder not found for CONVO_ID:', CONVO_ID);
  process.exit(1);
}

const retroDir = path.join(RETROS_DIR, match);
const chunksDir = path.join(retroDir, 'chunks');
const summaryPath = path.join(chunksDir, `chunk_${String(CHUNK).padStart(3, '0')}_summary.md`);

if (!fs.existsSync(summaryPath)) {
  console.error('Chunk summary not found:', summaryPath);
  process.exit(1);
}

const meta = JSON.parse(fs.readFileSync(path.join(retroDir, 'meta.json'), 'utf8'));
meta.chunks_completed = meta.chunks_completed || 0;
if (CHUNK > meta.chunks_completed) {
  meta.chunks_completed = CHUNK;
}
meta.last_chunk_at = new Date().toISOString();
fs.writeFileSync(path.join(retroDir, 'meta.json'), JSON.stringify(meta, null, 2));

const totalChunks = meta.chunk_count || fs.readdirSync(chunksDir).filter((f) => f.match(/^chunk_\d+\.md$/)).length;
const readmePath = path.join(retroDir, 'README.md');
let readme = fs.existsSync(readmePath) ? fs.readFileSync(readmePath, 'utf8') : '';
readme = readme.replace(/\*\*Status:\*\*.*/, `**Status:** Chunk journal — ${meta.chunks_completed} of ${totalChunks} chunks done`);
fs.writeFileSync(readmePath, readme);

const allDone = meta.chunks_completed >= totalChunks;

console.log(JSON.stringify({
  ok: true,
  chunk: CHUNK,
  chunks_completed: meta.chunks_completed,
  total_chunks: totalChunks,
  all_done: allDone,
  next_step: allDone ? 'CAG #3: Write final retrospective from concatenated chunk summaries' : `CAG #2: Process chunk ${CHUNK + 1}`,
}, null, 2));
