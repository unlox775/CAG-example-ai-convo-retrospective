# How to Run AI Convo Retro (Agent Instructions)

**You were invoked by `make agent-extract-convo MODE=...`.** Read this file, then follow the composite agentic flow.

## What you're doing

You are generating a **retrospective** of an AI agentic conversation (Codex, Cursor, or Cursor online). The flow has three Composite Agentic Gates:

1. **CAG #1 (Naming)**: Name the conversation → folder gets renamed.
2. **CAG #2 (Chunk journal, per chunk)**: Summarize each chunk → write `chunk_NNN_summary.md`, run `make resolve-chunk`.
3. **CAG #3 (Final retrospective)**: Synthesize all chunk summaries → write `final_retrospective.md`, run `make validate-retrospective`.

## Flow overview

```
extract → CAG #1 (name) → CAG #2 (chunk 1) → CAG #2 (chunk 2) → ... → CAG #3 (final) → validate
```

## Commands you run

The prompt that invoked you told you the `CONVO_ID`, `RETRO_DIR`, and `MODE`. Use these:

```bash
# After CAG #1: you propose a slug. The human or script runs:
make resolve-name CONVO_ID=<id> SLUG=<slug>

# After each CAG #2 chunk: you write chunks/chunk_NNN_summary.md, then:
make resolve-chunk CONVO_ID=<id> CHUNK=<N>

# After CAG #3: you write final_retrospective.md, then:
make validate-retrospective CONVO_ID=<id>
```

## CAG #1: Naming gate

**Purpose**: Get a short, descriptive slug for the conversation folder.

**Information provided**: The first chunk (or a summary of the first few interchanges). The folder will be prefixed with `YYYY-MM-DD_codex_` or `YYYY-MM-DD_cursor_`; you only provide the slug part.

**Instructions**: Read the first chunk. Propose a slug (lowercase, hyphens, e.g. `news-check-cag-classification`). Output the slug. The script will rename the folder and continue.

**When done**: The human runs `make resolve-name CONVO_ID=<id> SLUG=<your-slug>`.

## CAG #2: Chunk journal gate

**Purpose**: Summarize one chunk into a journal entry.

**Information provided**: Path to `chunks/chunk_NNN.md`.

**Instructions**: Read `docs/CHUNK-JOURNAL-INSTRUCTIONS.md`. Write `chunks/chunk_NNN_summary.md`. Run `make resolve-chunk CONVO_ID=<id> CHUNK=<N>`.

**When done**: After writing the file and running the command, the script will either present the next chunk or move to CAG #3 (if this was the last chunk).

## CAG #3: Final retrospective gate

**Purpose**: Write the full retrospective from all chunk summaries.

**Information provided**: Concatenated content of all `chunk_*_summary.md` files, plus `meta.json` in the retro folder (for timeline: `started_at`, `last_activity_at`, `span_days`).

**Instructions**: Read `docs/FINAL-RETROSPECTIVE-INSTRUCTIONS.md`. Write `final_retrospective.md` (100–500 words, plain-English TLDR). Run `make validate-retrospective CONVO_ID=<id>`.

**When done**: Validation updates README status. The retro is complete.

## Process flow (for Codex)

When Codex is invoked, it receives a prompt that describes this flow. It should:

1. Read this file (AGENTS-AI-CONVO-RETRO.md)
2. Run the extraction if not already done (or the human has run it)
3. Process CAG #1: read first chunk, propose slug, tell human to run `make resolve-name`
4. Loop CAG #2: for each chunk, read it, write summary, run `make resolve-chunk`
5. When all chunks done: read combined summaries, write `final_retrospective.md`, run `make validate-retrospective`
