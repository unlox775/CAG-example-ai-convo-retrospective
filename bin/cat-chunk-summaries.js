#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { RETROS_DIR } = require('../src/config');

const CONVO_ID = process.env.CONVO_ID;

if (!CONVO_ID) {
  console.error('Usage: CONVO_ID=<id> node bin/cat-chunk-summaries.js');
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
  console.error('Retro folder not found');
  process.exit(1);
}

const chunksDir = path.join(RETROS_DIR, match, 'chunks');
const files = fs.readdirSync(chunksDir)
  .filter((f) => f.match(/^chunk_\d+_summary\.md$/))
  .sort();

let out = '';
for (const f of files) {
  const content = fs.readFileSync(path.join(chunksDir, f), 'utf8');
  out += `\n\n--- ${f} ---\n\n${content}`;
}
process.stdout.write(out.trim());
