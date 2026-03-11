#!/usr/bin/env node
'use strict';

const path = require('path');
const { discoverCodex, discoverCursor, getRetroedIds } = require('../src/discover');
const {
  getTitleFromTranscript,
  getTitleFromTranscriptWithReason,
  getTranscriptStats,
} = require('../src/get-title');
const { getCursorComposerTitles, getCursorOnlineComposerIds } = require('../src/cursor-composer-titles');
const { RETROS_DIR, CONVOS_TO_LIST } = require('../src/config');

const MODE = (process.env.MODE || 'cursor').toLowerCase();
const UNRETROED_ONLY = process.env.UNRETROED_ONLY !== '0' && process.env.UNRETROED_ONLY !== 'false';
const LIMIT = parseInt(process.env.LIMIT || CONVOS_TO_LIST, 10);
const INCLUDE_TITLES = process.env.INCLUDE_TITLES !== '0';
const DEBUG = process.env.DEBUG === '1' || process.env.DEBUG === 'true';

let convos = [];
if (MODE === 'codex') {
  convos = discoverCodex();
} else if (MODE === 'cursor-online') {
  const allCursor = discoverCursor();
  const onlineIds = getCursorOnlineComposerIds();
  convos = allCursor.filter((c) => onlineIds.has(c.id));
} else {
  convos = discoverCursor();
}

const retroed = UNRETROED_ONLY ? getRetroedIds(RETROS_DIR) : new Set();
const filtered = convos.filter((c) => !retroed.has(c.id) && !retroed.has(c.path));
const limited = filtered.slice(0, LIMIT);

if (MODE === 'cursor-online' && limited.length === 0) {
  process.stderr.write(
    'No cursor-online (background/cloud agent) conversations with transcripts found. ' +
      'Use MODE=cursor to list all Cursor conversations.\n'
  );
}

if (INCLUDE_TITLES && MODE !== 'codex') {
  const cursorTitles = getCursorComposerTitles();
  for (const c of limited) {
    c.title =
      cursorTitles.get(c.id) ||
      getTitleFromTranscript(c.path) ||
      null;
    if (!c.title) {
      c.title = c.id.slice(0, 8);
      c._debugNoTitle = true;
      if (DEBUG) {
        const stats = getTranscriptStats(c.path);
        const { reason } = getTitleFromTranscriptWithReason(c.path);
        c._debugStats = stats;
        c._debugTranscriptReason = reason;
        c._debugCursorHadTitle = cursorTitles.has(c.id);
      }
    }
  }
}
if (MODE === 'codex') {
  const { parseCodexSession } = require('../src/formats/codex');
  for (const c of limited) {
    try {
      const parsed = parseCodexSession(c.path);
      const first = parsed.interchanges?.[0]?.human?.content;
      c.title = first ? first.slice(0, 55).replace(/\s+/g, ' ').trim() + (first.length > 55 ? '...' : '') : c.id.slice(0, 8);
    } catch (_) {
      c.title = c.id.slice(0, 8);
    }
  }
}

if (process.argv.includes('--json')) {
  const out = limited.map((c) => {
    const o = { ...c };
    delete o._debugNoTitle;
    delete o._debugStats;
    delete o._debugTranscriptReason;
    delete o._debugCursorHadTitle;
    return o;
  });
  console.log(JSON.stringify(out, null, 2));
} else {
  for (const c of limited) {
    const date = (c.createdAt || c.mtime) ? (c.createdAt || c.mtime).toISOString().slice(0, 10) : '?';
    const title = c.title || c.id.slice(0, 8);
    console.log(`${c.id}\t${date}\t${c.path}\t${title}`);
    if (DEBUG && c._debugNoTitle && c._debugStats) {
      const s = c._debugStats;
      const viable =
        s.lines >= 3 && s.interchanges >= 1
          ? 'likely real conversation'
          : s.lines < 3
            ? 'very short, possibly internal/debug'
            : 'no completed exchanges';
      process.stderr.write(
        `  [DEBUG ${c.id.slice(0, 8)}] lines=${s.lines} interchanges=${s.interchanges} (${viable})\n`
      );
      process.stderr.write(
        `    Cursor title in state.vscdb: ${c._debugCursorHadTitle ? 'yes' : 'no'}\n`
      );
      process.stderr.write(
        `    Transcript-derived title: ${c._debugTranscriptReason || 'N/A'}\n`
      );
    }
  }
}
