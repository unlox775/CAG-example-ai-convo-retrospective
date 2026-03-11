# Chunk Journal Instructions (CAG #2)

You are summarizing one chunk of an AI agentic conversation for a retrospective. Your output becomes a journal entry that will later be concatenated with other chunk summaries to produce the final retrospective.

## Your task

Read the chunk markdown file you are given. Write a **chunk journal entry** that captures:

1. **For each interchange** (human request → agent response):
   - What the human asked or requested
   - What the agent did (steps, tool calls, edits)
   - Whether the human expressed clarification, correction, or distress ("no no no", "that's wrong", "do this instead")
   - Any apparent emotion or frustration in the human's messages

2. **Intent shifts**: Note when the human's stated intent seems to change or refine—e.g., they started asking for X and later clarified they meant Y.

3. **Agent confusion**: If the agent appears to have misunderstood or gone off track, note it.

4. **Concise format**: Journal entries should be dense but readable. Use bullets or short paragraphs. The concatenated summaries must fit in context for the final retrospective step.

## Output

Write your chunk journal entry to the specified file (e.g. `chunks/chunk_001_summary.md`). The format is free-form markdown. Include a header like `# Chunk N Summary` and then your analysis.

## When done

After writing the file, run:

```
make resolve-chunk CONVO_ID=<id> CHUNK=<N>
```

If this was the last chunk, the script will trigger the final retrospective gate. Otherwise, it will present the next chunk.
