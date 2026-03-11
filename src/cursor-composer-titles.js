'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { CURSOR_WORKSPACE_STORAGE_DIR } = require('./config');

const CURSOR_WS = CURSOR_WORKSPACE_STORAGE_DIR;

/**
 * Build a map of composerId -> name from Cursor's workspace state.vscdb files.
 * Cursor stores composer data in composer.composerData (JSON) with allComposers[].composerId and .name.
 */
function getCursorComposerTitles() {
  const map = new Map();
  if (!fs.existsSync(CURSOR_WS)) return map;

  const dirs = fs.readdirSync(CURSOR_WS);
  for (const d of dirs) {
    const vscdb = path.join(CURSOR_WS, d, 'state.vscdb');
    if (!fs.existsSync(vscdb)) continue;
    try {
      const out = execSync(
        `sqlite3 ${JSON.stringify(vscdb)} "SELECT value FROM ItemTable WHERE key='composer.composerData'"`,
        { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
      );
      if (!out || !out.trim()) continue;
      const data = JSON.parse(out.trim());
      const composers = data.allComposers;
      if (!Array.isArray(composers)) continue;
      for (const c of composers) {
        const id = c.composerId;
        const name = c.name;
        if (id && name && typeof name === 'string' && name.trim()) {
          map.set(id, name.trim());
        }
      }
    } catch (_) {
      // Skip invalid/corrupt db or parse errors
    }
  }
  return map;
}

/**
 * Return a Set of composerIds that were created from the background/cloud agent
 * (createdFromBackgroundAgent). Used to filter cursor-online mode to only those.
 */
function getCursorOnlineComposerIds() {
  const set = new Set();
  if (!fs.existsSync(CURSOR_WS)) return set;

  const dirs = fs.readdirSync(CURSOR_WS);
  for (const d of dirs) {
    const vscdb = path.join(CURSOR_WS, d, 'state.vscdb');
    if (!fs.existsSync(vscdb)) continue;
    try {
      const out = execSync(
        `sqlite3 ${JSON.stringify(vscdb)} "SELECT value FROM ItemTable WHERE key='composer.composerData'"`,
        { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
      );
      if (!out || !out.trim()) continue;
      const data = JSON.parse(out.trim());
      const composers = data.allComposers;
      if (!Array.isArray(composers)) continue;
      for (const c of composers) {
        if (c.composerId && c.createdFromBackgroundAgent) {
          set.add(c.composerId);
        }
      }
    } catch (_) {}
  }
  return set;
}

module.exports = { getCursorComposerTitles, getCursorOnlineComposerIds };
