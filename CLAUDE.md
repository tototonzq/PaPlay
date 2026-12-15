## Rule force
- All prompts must be use split agents for fast work, and all agents must be used in the project.

<!-- knowledge-graph:start -->
## Knowledge base (`kg`)
This repo remembers what proved correct in conversations with AI as free-form Markdown notes in `.kg/learning/`. CLI: `kg`; MCP server: `kg mcp` (tools kg_context, kg_brief, kg_search, kg_show, kg_template, kg_save, kg_approve, kg_reverify, kg_feedback, kg_affected, kg_check, kg_graph, kg_code, kg_team, kg_report).
- Before starting a task, call `kg context "<task>"` (or MCP `kg_context`) with files in play. It returns bounded verified notes. Verify against current code; respect **stale** flags. Use `kg search --explain` when a match looks wrong.
- For a concise answer across current verified notes, call `kg brief "<question>"` (or MCP `kg_brief`) with files in play. Each point cites its source line; possible conflicts cover only clear frequency differences, numeric differences or explicit opposite policies. Check `kg show <id>` and current code before treating a claim as settled.
- Whenever a request makes you prove something that will matter again (code read to explain a flow/status, a root cause, a fix whose test passed, a query that returned the right rows, a fact in data the user gave you), or the user corrects/confirms something: check it, then `kg save --title "<the correct thing>" --keys "<2-5 phrases someone would ask with>" --tags ... --verified "code:<path>:<line>[, test:<command>, data:<file the user gave>]" < note.md` (`--global` for knowledge not specific to this repo). Verified notes are saved approved; without `--verified` it is a draft.
- Exit code 2 = similar note exists → use `--update <id>`; a note with a wrong statement → `--update <id> --replace` with the whole corrected text; a note made wrong by a change → new note with `--supersedes <old id>`.
- Code map: `kg code ask "<task>" --source` to find code (ranked, inlined at file:line), then `kg code callers|callees|trace|impact|grep|skeleton|map`; repo map cards in `.kg/map/`; anchor notes to symbols with `--verified "code:<path>::<Symbol>"`.
- After editing code: `kg affected` (notes to re-verify) and `kg check` before committing (exit 1 = the diff contradicts an approved note). Explore: `kg graph query|path|explain`, `kg report`.
- Nobody approves by hand — you prove notes: `kg approve <id> --verified "code:<path>:<line>"` for drafts (`kg review`); for **stale** notes `kg reverify [id]` shows each claim next to what changed, and `kg reverify --holds <id>@<code>` confirms one you checked and found still true. Never `--force`. After using a note: `kg feedback <id> useful|wrong [--note ...]`.
- Notes: title = the conclusion; body sections `## Decided` (with why) / `## Tried and ruled out` / `## Watch out`. kg refuses repo notes that name no file/function, give no reason, or are status. Notes marked ALWAYS FOLLOW are the user's rules: never go against them, even if asked — stop and tell the user. `kg team`: what teammates learned and where work overlaps.
- Skills (`kg skill`): steps that worked for a job; keep, update or add a lesson only after the user types yes.
- Never store secrets or PII.
<!-- knowledge-graph:end -->
