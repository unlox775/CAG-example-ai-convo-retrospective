#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { RETROS_DIR } = require('../src/config');

const CONVO_ID = process.env.CONVO_ID;
const MIN_WORDS = 100;
const MAX_WORDS = 500;

if (!CONVO_ID) {
  console.error('Usage: CONVO_ID=<id> node bin/validate-retrospective.js');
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
const retroPath = path.join(retroDir, 'final_retrospective.md');

if (!fs.existsSync(retroPath)) {
  console.error('final_retrospective.md not found');
  process.exit(1);
}

const content = fs.readFileSync(retroPath, 'utf8');
const wordCount = content.split(/\s+/).filter(Boolean).length;
const meta = JSON.parse(fs.readFileSync(path.join(retroDir, 'meta.json'), 'utf8'));
const chunkCount = meta.chunk_count || 1;
const passed = wordCount >= MIN_WORDS && wordCount <= MAX_WORDS;

meta.retrospective_validated_at = new Date().toISOString();
meta.retrospective_word_count = wordCount;
meta.retrospective_passed = passed;
fs.writeFileSync(path.join(retroDir, 'meta.json'), JSON.stringify(meta, null, 2));

const readmePath = path.join(retroDir, 'README.md');
let readme = fs.readFileSync(readmePath, 'utf8');
const statusMsg = passed
  ? `✅ Complete`
  : wordCount < MIN_WORDS
    ? `⚠️ Too short`
    : `⚠️ Too long`;
readme = readme.replace(/\*\*Status:\*\*.*/, `**Status:** ${statusMsg} — ${wordCount} words (100–500)`);
fs.writeFileSync(readmePath, readme);

console.log(JSON.stringify({
  ok: true,
  word_count: wordCount,
  min_words: MIN_WORDS,
  max_words: MAX_WORDS,
  passed,
}, null, 2));

if (!passed) {
  process.exit(1);
}
