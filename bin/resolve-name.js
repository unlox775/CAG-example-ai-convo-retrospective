#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { RETROS_DIR } = require('../src/config');

const CONVO_ID = process.env.CONVO_ID;
const SLUG = process.env.SLUG;

if (!CONVO_ID || !SLUG) {
  console.error('Usage: CONVO_ID=<id> SLUG=<slug> node bin/resolve-name.js');
  process.exit(1);
}

const safeSlug = SLUG.replace(/[^a-z0-9-]/gi, '-').replace(/-+/g, '-').toLowerCase();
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

const oldPath = path.join(RETROS_DIR, match);
const meta = JSON.parse(fs.readFileSync(path.join(oldPath, 'meta.json'), 'utf8'));
const dateStr = meta.started_at ? new Date(meta.started_at).toISOString().slice(0, 10) : match.slice(0, 10);
const prefix = meta.mode === 'codex' ? 'codex' : 'cursor';
const newName = `${dateStr}_${prefix}_${safeSlug}`;
const newPath = path.join(RETROS_DIR, newName);

if (oldPath !== newPath) {
  fs.renameSync(oldPath, newPath);
}

meta.slug = safeSlug;
meta.named_at = new Date().toISOString();
fs.writeFileSync(path.join(newPath, 'meta.json'), JSON.stringify(meta, null, 2));

const readmePath = path.join(newPath, 'README.md');
let readme = fs.existsSync(readmePath) ? fs.readFileSync(readmePath, 'utf8') : '';
readme = readme.replace(/\*\*Status:\*\*.*/, `**Status:** Named — ready for CAG #2 (chunk journal)`);
readme = readme.replace(/^# .+/, `# ${newName}`);
fs.writeFileSync(readmePath, readme);

console.log(JSON.stringify({
  ok: true,
  new_folder: newPath,
  new_name: newName,
  slug: safeSlug,
}, null, 2));
