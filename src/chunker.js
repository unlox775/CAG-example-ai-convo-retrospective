'use strict';

const { interchangeToMarkdown } = require('./to-markdown');

/**
 * Split interchanges into chunks. Each chunk is at least one interchange.
 * Never split in the middle of an interchange.
 * @param {object} parsed - Parsed conversation with interchanges
 * @param {number} maxBytes - Max bytes per chunk (e.g. 30KB for Cursor, 100KB for Codex)
 */
function chunkConversation(parsed, maxBytes) {
  const interchanges = parsed.interchanges || [];
  const chunks = [];
  let current = [];
  let currentSize = 0;

  let globalIdx = 0;
  for (const ic of interchanges) {
    const md = interchangeToMarkdown(ic, globalIdx);
    const size = Buffer.byteLength(md, 'utf8');

    if (current.length > 0 && currentSize + size > maxBytes) {
      const chunkMd = current.map((c, i) => interchangeToMarkdown(c, globalIdx - current.length + i)).join('');
      chunks.push({ interchanges: [...current], sizeBytes: currentSize, markdown: chunkMd });
      current = [];
      currentSize = 0;
    }
    current.push(ic);
    currentSize += size;
    globalIdx++;
  }
  if (current.length > 0) {
    const chunkMd = current.map((c, i) => interchangeToMarkdown(c, globalIdx - current.length + i)).join('');
    chunks.push({ interchanges: current, sizeBytes: currentSize, markdown: chunkMd });
  }
  return chunks;
}

module.exports = { chunkConversation };
