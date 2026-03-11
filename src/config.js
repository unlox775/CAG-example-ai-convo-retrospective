'use strict';

const path = require('path');
const os = require('os');
const fs = require('fs');

const HOME = os.homedir();
const RETRO_ROOT = path.resolve(__dirname, '..');
const RETROS_DIR = resolvePath(process.env.RETROS_DIR || path.join(RETRO_ROOT, 'retros'));
const CHUNK_MAX_BYTES_CURSOR = 30 * 1024; // 30KB — Cursor chunks
const CHUNK_MAX_BYTES_CODEX = 100 * 1024; // 100KB — Codex chunks (more detail per interchange)
const parsedConvosToList = parseInt(process.env.CONVOS_TO_LIST || '20', 10);
const CONVOS_TO_LIST = Number.isFinite(parsedConvosToList) && parsedConvosToList > 0 ? parsedConvosToList : 20;

const CODEX_PATHS = parsePathList(process.env.CODEX_SESSIONS_DIRS, [
  path.join(HOME, '.codex', 'sessions'),
]);

const CURSOR_BASE = resolvePath(process.env.CURSOR_PROJECTS_DIR || path.join(HOME, '.cursor', 'projects'));
const CURSOR_WORKSPACE_STORAGE_DIR = resolvePath(
  process.env.CURSOR_WORKSPACE_STORAGE_DIR ||
    path.join(HOME, 'Library', 'Application Support', 'Cursor', 'User', 'workspaceStorage')
);
const CURSOR_TRANSCRIPT_DIRS = parsePathList(process.env.CURSOR_TRANSCRIPT_DIRS, []);

function getCursorTranscriptPaths() {
  if (CURSOR_TRANSCRIPT_DIRS.length > 0) {
    return CURSOR_TRANSCRIPT_DIRS.filter((p) => fs.existsSync(p));
  }

  const projectsDir = CURSOR_BASE;
  if (!fs.existsSync(projectsDir)) return [];
  const projects = fs.readdirSync(projectsDir);
  const out = [];
  for (const p of projects) {
    const transcriptsDir = path.join(projectsDir, p, 'agent-transcripts');
    if (fs.existsSync(transcriptsDir)) {
      out.push(transcriptsDir);
    }
  }
  return out;
}

function resolvePath(p) {
  if (!p) return p;
  const cleaned = String(p).trim().replace(/^['"]|['"]$/g, '');
  const expanded = cleaned === '~' ? HOME : cleaned.startsWith('~/') ? path.join(HOME, cleaned.slice(2)) : cleaned;
  return path.resolve(expanded);
}

function parsePathList(raw, defaults) {
  if (!raw || !raw.trim()) {
    return defaults.map(resolvePath);
  }

  const delimiter = raw.includes(path.delimiter) ? path.delimiter : ',';
  return raw
    .split(delimiter)
    .map((p) => p.trim())
    .filter(Boolean)
    .map(resolvePath);
}

module.exports = {
  RETRO_ROOT,
  RETROS_DIR,
  CHUNK_MAX_BYTES_CURSOR,
  CHUNK_MAX_BYTES_CODEX,
  CONVOS_TO_LIST,
  CODEX_PATHS,
  CURSOR_BASE,
  CURSOR_WORKSPACE_STORAGE_DIR,
  CURSOR_TRANSCRIPT_DIRS,
  getCursorTranscriptPaths,
};
