# Agentic Flow (CAG Contract)

This project is a deterministic pipeline with enforced agentic checkpoints.

## Deterministic Backbone

1. Discover transcripts (`src/discover.js`)
2. Parse source format (`src/formats/*`)
3. Chunk into context-safe markdown (`src/chunker.js`)
4. Write retro workspace (`bin/extract.js`)
5. Enforce gate transitions (`bin/resolve-name.js`, `bin/resolve-chunk.js`, `bin/validate-retrospective.js`)

The deterministic code decides when the flow can continue. The agent only performs the gated mutation.

## Gate Contracts

### CAG #1: Naming Gate

- Condition to continue: Retro folder has a stable slug.
- Failing condition: Folder is still temporary (`YYYY-MM-DD_<mode>_<id-prefix>`).
- Context payload: First chunk (`chunks/chunk_001.md`) and folder metadata.
- Mutation: Provide a slug (data mutation in `meta.json` + folder rename).
- Re-entry command:

```bash
make resolve-name CONVO_ID=<id> SLUG=<slug>
```

### CAG #2: Chunk Journal Gate (loop)

- Condition to continue: `chunk_NNN_summary.md` exists for the current chunk.
- Failing condition: Summary file is missing for the next unresolved chunk.
- Context payload: `chunks/chunk_NNN.md` and [`docs/CHUNK-JOURNAL-INSTRUCTIONS.md`](CHUNK-JOURNAL-INSTRUCTIONS.md).
- Mutation: Write `chunks/chunk_NNN_summary.md` (data mutation).
- Re-entry command:

```bash
make resolve-chunk CONVO_ID=<id> CHUNK=<N>
```

When all chunks are resolved, deterministic code advances to CAG #3.

### CAG #3: Final Retrospective Gate

- Condition to continue: `final_retrospective.md` exists and passes validator (100-500 words).
- Failing condition: File missing or word count out of bounds.
- Context payload: Concatenated chunk summaries + `meta.json` timeline fields.
- Mutation: Write or revise `final_retrospective.md` (data mutation).
- Re-entry command:

```bash
make validate-retrospective CONVO_ID=<id>
```

Validation updates status in folder `README.md` and records results in `meta.json`.

## How The Scripted Agent Uses This

`make agent-extract-convo MODE=...`:

1. Picks an unretroed conversation.
2. Runs deterministic extract.
3. Invokes Codex with [`AGENTS-AI-CONVO-RETRO.md`](../AGENTS-AI-CONVO-RETRO.md).
4. Agent follows gate instructions and issues the exact re-entry commands.

This makes the loop enforceable: no hidden state, no vague "next steps", always a concrete mutation plus resume command.
