# Final Retrospective Instructions (CAG #3)

You have read the concatenated summaries of all chunks of an AI agentic conversation. Your task is to write the **final retrospective** — a short, plain-English TLDR, not an academic analysis.

## Length

**100–500 words.** Stay in that range.

## Tone

- **Plain language.** Talk like you're telling a colleague what happened over coffee.
- **Outside perspective.** Step back and say what really went on, not a blow-by-blow transcript.
- **Short bites.** Small paragraphs or bullet points. No giant blocks of text.
- **Little asides.** Mention small glitches in passing — e.g., "Playwright binaries never showed up in the agent sandbox, couldn't get past that" — but keep the main thread clear.
- **Avoid:** PhD-level analysis, stilted process language, dense academic prose.

## What to cover

1. **Conversation timeline (brief).** Use `meta.json` in the retro folder: `started_at`, `last_activity_at`, `span_days`. Say when the conversation started, how many days it spanned, and—if the chunk summaries suggest a long gap (e.g. they came back to it later)—mention that in one line (e.g. "Started Feb 19; spanned 3 days with a break in between").
2. **What they set out to do.** One sentence. The starting ask.
3. **What actually happened.** The main thread: first phase, then it pivoted to X, then Y. If there were distinct "stories" (e.g., build PoC → fix the tool → run it → update docs), say so briefly.
4. **Pivots and why.** When the goal changed, say what triggered it.
5. **Blockers and wins.** What got stuck (e.g., agent couldn't run the PoC at all), what worked anyway (human ran it, got results).
6. **Bottom line.** Did it mostly work? What's still broken or left hanging?

## Example (PythonLab sandbox escape session)

> **Timeline:** Started Feb 26; spanned 2 days (came back to finish docs).
>
> **What they wanted:** Run a browser PoC for a PythonLab sandbox escape, get evidence, confirm if it was real.
>
> **What happened:** Started with the new pen-test helper tool. The tool needed fixes along the way — they fixed it as they went. *Small aside: Playwright binaries never worked in the agent sandbox, so the agent couldn't actually run the PoC. Big blocker for future automation.* Human ran it manually in the end and got the result. Proof of concept built. Mostly worked.
>
> Once the PoC was done, the ask changed: update all the downstream docs (BugCrowd, threat model, README, Slack, JIRA) based on what they found and how bad the vuln was. That became a big doc rewrite — threat model tabs, style matching, tone fixes.
>
> **Three stories:** (1) Get the PoC working and fix the tool. (2) Run it and get evidence. (3) Update the security narrative and docs.
>
> **Bottom line:** PoC worked. Docs got updated. Agent still can't run Playwright in this setup — that's a gap going forward.

## Timeline data

The retro folder's `meta.json` includes:

- **started_at** — When the conversation started (creation date from source, or file creation when not available).
- **last_activity_at** — Last activity (e.g. file last-modified of the transcript).
- **span_days** — Number of days between start and last activity.

Use these for the brief timeline line. If the chunk summaries show a clear "came back after a break" moment, mention it (e.g. "Spanned 5 days; they returned to it after a gap to finish the docs.").

## Output

Write to `final_retrospective.md` in the retro folder. Then run:

```
make validate-retrospective CONVO_ID=<id>
```

Validation checks word count (100–500) and updates the README.
