# What’s in the Chunk Markdown vs What Cursor Records

## What We Include Today

We read Cursor’s agent transcripts (`.jsonl` in `~/.cursor/projects/*/agent-transcripts/` by default, or custom roots via env config). Each line is one message (user or assistant). For assistant messages we take all `type: "text"` content and include it in the chunk markdown.

**In the chunks you see:**
- Human messages (your prompts, attached files, etc.)
- Assistant text segments, one per jsonl line

## What the Raw Transcript Contains

From inspecting the jsonl:

- Every assistant message uses `content: [{ type: "text", text: "..." }]` — no separate `function_call` / `function_call_result` blocks.
- Tool activity is often embedded as text (e.g. `[Tool call] Read ...\n[Tool result] Read`) when the agent describes it, but that’s inside the text block.
- Each jsonl line is one assistant “turn.” Examples: “Fixing the script to call create_lab_project.py directly”, “Installing Playwright Chromium and re-running the POC”, “Updating references so links point to the files”.

So we **do** include all the text Cursor stores. We are not filtering out tool-related content.

## What’s Missing (The “Agent Flailing” Gap)

The fine-grained flow you see in the UI — “edit this file, edit that file, that didn’t work, let me test this” — is **not** present in the agent-transcript jsonl. Cursor stores:

1. The agent’s **summaries** of what it’s doing (e.g. “Updating the 01_confirm_bug README with the browser POC section”).
2. Occasionally inline `[Tool call]` / `[Tool result]` text when the agent writes that into its own reply.

It does **not** appear to store:
- Each individual tool invocation (e.g. every `search_replace`, `read_file`, `run_terminal_cmd`).
- The full tool execution stream you see live.
- Subagent or internal “thinking” steps.

So the chunk markdown reflects exactly what’s in the transcript. The gap is in what Cursor persists, not in our parsing.

## Obstacles to Including More

1. **Transcript format** – The jsonl only has `type: "text"`. There are no separate `function_call` / `tool_result` blocks to parse.
2. **Granularity** – Each assistant line is a higher-level turn; per-tool granularity is not recorded there.
3. **Other storage** – Cursor has hooks (`preToolUse`, `postToolUse`) and tools like `cursor-session` that can export tool calls. That data may live in other formats or locations, not in the standard agent-transcript jsonl.

## Possible Next Steps

- Use **cursor-session** (or similar) if it exports a format that includes per-tool execution, and add a reader for that.
- Search for other Cursor transcript formats or logs that capture tool execution.
- Keep current behavior and document that retrospectives reflect the summarized transcript, not the full tool stream.
