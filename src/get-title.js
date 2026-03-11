'use strict';

const fs = require('fs');
const path = require('path');

const MAX_TITLE_LEN = 55;

/**
 * Derive a short title from the first user message in a transcript.
 * For jsonl: first line, user message content.
 * For txt: first user block content.
 */
function getTitleFromTranscript(filePath) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const ext = path.extname(filePath);

    if (ext === '.jsonl') {
      const firstLine = raw.split('\n')[0];
      if (!firstLine) return null;
      const obj = JSON.parse(firstLine);
      if (obj.role !== 'user') return null;
      const content = obj.message?.content || obj.content || [];
      let text = extractText(content);
      text = pickBestFirstLine(text) || text;
      return sanitizeTitle(text);
    }

    if (ext === '.txt') {
      const match = raw.match(/^user:\s*\n([\s\S]*?)(?=^assistant:\s*$|^user:\s*$)/im);
      if (!match) return null;
      let text = match[1].trim();
      text = pickBestFirstLine(text) || text;
      return sanitizeTitle(text);
    }
  } catch (_) {}
  return null;
}

function extractText(content) {
  if (!Array.isArray(content)) return '';
  for (const c of content) {
    if (c.type === 'text' && c.text) return c.text;
  }
  return '';
}

function sanitizeTitle(text) {
  if (!text || typeof text !== 'string') return '';
  let t = text
    .replace(/<user_query>\s*/gi, '')
    .replace(/\s*<\/user_query>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (t.length > MAX_TITLE_LEN) {
    t = t.slice(0, MAX_TITLE_LEN - 3) + '...';
  }
  return t || null;
}

/** Prefer first line that looks like a topic; skip tags, paths, noise. */
function pickBestFirstLine(text) {
  if (!text) return null;
  const lines = text.split(/\n/).map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    if (/^<[\w_]+>$/i.test(line)) continue;
    let cleaned = line.replace(/^[\d]+\|\s*/, '').replace(/^#+\s*/, '').replace(/^\[\w+\]\s*/, '').trim();
    if (cleaned.length < 5) continue;
    if (/^https?:\/\/\S+$/.test(cleaned)) continue;
    if (/^\/[\w\-\/.]+\s*$/.test(cleaned) || (cleaned.startsWith('/') && cleaned.length > 50)) continue;
    return cleaned;
  }
  return lines[0] || null;
}

/**
 * Attempt to derive title and return both result and reason for debug.
 */
function getTitleFromTranscriptWithReason(filePath) {
  const result = getTitleFromTranscript(filePath);
  if (result) return { title: result, reason: 'ok' };
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const ext = path.extname(filePath);
    if (ext === '.jsonl') {
      const firstLine = raw.split('\n')[0];
      if (!firstLine) return { title: null, reason: 'empty file' };
      const obj = JSON.parse(firstLine);
      if (obj.role !== 'user')
        return { title: null, reason: 'first line not user message' };
      const content = obj.message?.content || obj.content || [];
      let text = extractText(content);
      text = pickBestFirstLine(text) || text;
      const sanitized = sanitizeTitle(text);
      if (!sanitized)
        return { title: null, reason: 'first user content filtered (path/tags/noise)' };
      return { title: null, reason: 'unexpected' };
    }
    if (ext === '.txt') {
      const match = raw.match(/^user:\s*\n([\s\S]*?)(?=^assistant:\s*$|^user:\s*$)/im);
      if (!match) return { title: null, reason: 'no user block found' };
      let text = match[1].trim();
      text = pickBestFirstLine(text) || text;
      const sanitized = sanitizeTitle(text);
      if (!sanitized)
        return { title: null, reason: 'first user content filtered (path/tags/noise)' };
      return { title: null, reason: 'unexpected' };
    }
  } catch (e) {
    return { title: null, reason: `parse error: ${e.message}` };
  }
  return { title: null, reason: 'unknown format' };
}

/**
 * Get conversation stats for debug: line count and interchange count.
 */
function getTranscriptStats(filePath) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const ext = path.extname(filePath);
    const lines = raw.split('\n').filter(Boolean);
    let interchanges = 0;

    if (ext === '.jsonl') {
      for (const line of lines) {
        try {
          const obj = JSON.parse(line);
          if (obj.role === 'user') interchanges++;
        } catch (_) {}
      }
    } else if (ext === '.txt') {
      const userBlocks = raw.match(/^user:\s*$/gim) || [];
      interchanges = userBlocks.length;
    }

    return { lines: lines.length, interchanges };
  } catch (_) {
    return { lines: 0, interchanges: 0 };
  }
}

module.exports = { getTitleFromTranscript, getTitleFromTranscriptWithReason, getTranscriptStats };
