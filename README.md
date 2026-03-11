# AI Convo Retro (Composite Agentic Gate Example)

Standalone tool that turns Codex/Cursor transcripts into structured retrospectives. The core design is a deterministic pipeline with three enforced agentic gates.

**What’s a CAG?** A Composite Agentic Gate is a checkpoint where the pipeline stops and hands off to an AI agent (or human): the gate gives context, asks for a decision or artifact, and tells you exactly how to re-enter the flow. That turns messy, judgment-heavy summarization into a repeatable workflow instead of one-off dumps. **Read more:** [The Compound Agentic Workflow — How AI agents can solve messy real-world problems](https://medium.com/constant-total-amazement/the-compound-agentic-workflow-how-ai-agents-can-solve-messy-real-world-problems-25561e482876).

**About this repo.** This code was extracted from a private monorepo, sanitized, and AI-ported to demonstrate a CAG example. It may be usable—you’re welcome to use it under the MIT license—but it is not intended (yet) as a ready-to-use, production tool.

## Why This Is a CAG Example

This repo demonstrates a full Composite Agentic Gate loop:

1. Deterministic code extracts and chunks a conversation.
2. The flow hard-stops at a gate.
3. An agent mutates code/data artifacts.
4. The exact rerun command resumes the deterministic flow.

Without these gates, you only get raw transcript dumps. With gates, you get a repeatable, high-quality retrospective workflow.

## Run with an AI Agent (Primary)

The point of this repo is to run the retrospective flow with an AI agent. You do one-time setup, then the agent runs the pipeline and handles each gate (name, chunk summaries, final retro) for you.

**Agent runner:** This is configured for **Codex**. Have Codex installed and logged in so it can run in this repo. To use another agent (Cursor, Claude, etc.), the gate output and flow are the same—port the runner; it should work with minimal changes.

**Codex setup (brief):** Install the Codex CLI, log in, and ensure it can execute in this directory. The primary flow uses `make agent-extract-convo`, which spawns Codex to do the full loop. Once Codex is ready, you’re set.

**One-time setup (you):**

```bash
make install
cp .env.example .env   # optional
```

Requirements: Node.js 18+. Optional: `sqlite3` CLI (Cursor title / `cursor-online` metadata). **Codex CLI is required for the primary agent flow.**

**Run the flow with your agent:** From this repo, run:

```bash
make agent-extract-convo MODE=cursor
# or
make agent-extract-convo MODE=codex
# or
make agent-extract-convo MODE=cursor-online
```

The make target picks a conversation, extracts it, and spawns Codex to resolve each gate (name → chunk summaries → final retrospective). When a gate stops, Codex gets the context, does the mutation (e.g. write a chunk summary), and the script reruns until the flow completes. That’s it—your agent turns a transcript into a structured retrospective.

**Optional config:** Environment variables (e.g. `RETROS_DIR`, `CODEX_SESSIONS_DIRS`, `CURSOR_PROJECTS_DIR`) are read by scripts; `make` auto-loads `.env`. Path lists use `:` on macOS/Linux.

**Supported inputs:** Codex session JSON, Cursor transcript `.txt` or `.jsonl`, Cursor online mode (`MODE=cursor-online`).

## Manual Building Blocks (If You Run Steps Yourself)

If you prefer to run each gate by hand instead of using `make agent-extract-convo`:

```bash
make list-convos MODE=cursor
make extract-convo MODE=cursor CONVO_ID=<id>
make resolve-name CONVO_ID=<id> SLUG=<slug>
make resolve-chunk CONVO_ID=<id> CHUNK=<N>
make cat-summaries CONVO_ID=<id>
make validate-retrospective CONVO_ID=<id>
```

## The Three Gates

| Gate | Stop Condition | Gate Output/Context | Required Mutation | Exact Re-entry |
|---|---|---|---|---|
| CAG #1 Naming | Extraction complete, folder still temporary | First chunk + folder metadata | Provide descriptive slug | `make resolve-name CONVO_ID=<id> SLUG=<slug>` |
| CAG #2 Chunk Journal (loop) | Next `chunk_NNN.md` has no summary file yet | Current chunk markdown + instructions | Write `chunks/chunk_NNN_summary.md` | `make resolve-chunk CONVO_ID=<id> CHUNK=<N>` |
| CAG #3 Final Retrospective | All chunks summarized, final retro missing/unvalidated | Concatenated summaries + `meta.json` timeline | Write `final_retrospective.md` (100–500 words) | `make validate-retrospective CONVO_ID=<id>` |

Detailed flow doc: [`docs/AGENTIC-FLOW.md`](docs/AGENTIC-FLOW.md)

Agent entrypoint used by the scripted flow: [`AGENTS-AI-CONVO-RETRO.md`](AGENTS-AI-CONVO-RETRO.md)

## Minimal Smoke Test

Run extraction against a local sample transcript:

```bash
make extract-convo MODE=cursor SOURCE_PATH=samples/minimal-cursor.txt
```

This should create a folder under `retros/` with `meta.json`, `raw.json`, and chunk files.

## Project Layout

```text
bin/
  extract.js                # deterministic extraction + chunk generation
  resolve-name.js           # CAG #1 resolver
  resolve-chunk.js          # CAG #2 resolver
  validate-retrospective.js # CAG #3 validator
  pick-convo.sh             # interactive picker
src/
  discover.js               # transcript discovery
  config.js                 # standalone path configuration
  formats/                  # codex/cursor parsers
docs/
  AGENTIC-FLOW.md           # gate contract and operator flow
  CHUNK-JOURNAL-INSTRUCTIONS.md
  FINAL-RETROSPECTIVE-INSTRUCTIONS.md
```

## Output Structure

```text
retros/YYYY-MM-DD_{codex|cursor}_{slug}/
  meta.json
  README.md
  raw.json
  chunks/
    chunk_001.md
    chunk_001_summary.md
  final_retrospective.md
```

## License

MIT. See [`LICENSE`](LICENSE).
