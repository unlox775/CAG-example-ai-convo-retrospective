'use strict';

const fs = require('fs');
const path = require('path');
const { CODEX_PATHS, getCursorTranscriptPaths } = require('./config');

/**
 * Find all Codex session files (recursively under sessions dir).
 */
function discoverCodex() {
  const found = [];
  for (const base of CODEX_PATHS) {
    if (!fs.existsSync(base)) continue;
    walk(base, (fp) => {
      if (fp.endsWith('.json')) {
        try {
          const j = JSON.parse(fs.readFileSync(fp, 'utf8'));
          if (j.session && j.items) {
            const stat = fs.statSync(fp);
            found.push({
              type: 'codex',
              path: fp,
              id: j.session.id || path.basename(fp, '.json').replace(/^rollout-\d{4}-\d{2}-\d{2}-/, ''),
              mtime: stat.mtime,
              createdAt: stat.birthtime && stat.birthtime.getTime() ? stat.birthtime : null,
            });
          }
        } catch (_) {}
      }
    });
  }
  return found.sort((a, b) => b.mtime - a.mtime);
}

/**
 * Find all Cursor transcripts (.txt and folder-with-.jsonl).
 */
function discoverCursor() {
  const found = [];
  for (const dir of getCursorTranscriptPaths()) {
    const entries = fs.readdirSync(dir);
    for (const e of entries) {
      const full = path.join(dir, e);
      const stat = fs.statSync(full);
      if (stat.isFile() && e.endsWith('.txt')) {
        found.push({
          type: 'cursor',
          path: full,
          id: path.basename(e, '.txt'),
          mtime: stat.mtime,
          createdAt: stat.birthtime && stat.birthtime.getTime() ? stat.birthtime : null,
        });
      } else if (stat.isDirectory()) {
        const jsonl = path.join(full, e + '.jsonl');
        if (fs.existsSync(jsonl)) {
          const jstat = fs.statSync(jsonl);
          found.push({
            type: 'cursor',
            path: jsonl,
            id: e,
            mtime: jstat.mtime,
            createdAt: jstat.birthtime && jstat.birthtime.getTime() ? jstat.birthtime : null,
          });
        }
      }
    }
  }
  return found.sort((a, b) => b.mtime - a.mtime);
}

function walk(dir, fn) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, fn);
    else fn(full);
  }
}

/**
 * Get already-retroed conversation IDs from retros dir.
 */
function getRetroedIds(retrosDir) {
  const ids = new Set();
  if (!fs.existsSync(retrosDir)) return ids;
  const entries = fs.readdirSync(retrosDir);
  for (const e of entries) {
    const metaPath = path.join(retrosDir, e, 'meta.json');
    if (fs.existsSync(metaPath)) {
      try {
        const m = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
        if (m.conversation_id) ids.add(m.conversation_id);
        if (m.source_path) ids.add(m.source_path);
      } catch (_) {}
    }
  }
  return ids;
}

module.exports = { discoverCodex, discoverCursor, getRetroedIds };
