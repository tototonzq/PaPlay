---
name: knowledge-graph
description: Memory of what proved correct in conversations with the user (kg CLI) — Markdown notes of verified facts, corrections, decisions, preferences, working approaches, fixes and gotchas. Use BEFORE answering from memory or starting a task, to find what was already settled; and AFTER the user corrects or confirms something, to save it.
---

# knowledge-graph (`kg`)

Free-form Markdown notes (with frontmatter) in `.kg/learning/`. Personal cross-project store: `~/.kg/learning/` (`--global`).

## Before answering — check what is already known
- `kg search "<topic / error / module / table>"`, then `kg show <id>` (a unique prefix like `learning-2026-005` is enough).
- The `UserPromptSubmit` hook already injects the top matches for the user's prompt (a prompt containing a
  note's key always qualifies); read them when relevant.
- The `PostToolUse` hook injects notes about a file when you first read/edit/grep it in a session; a prompt
  naming a file (`src/a.ts`) also surfaces notes about it. Pass files you work on: `kg search "..." --files src/a.ts`.
- Notes are references, not truth: verify against the current code. **stale** = the cited lines changed, or the
  file changed a lot / was renamed or deleted. "cited lines moved" = still valid; re-approve with the new line refs.
- Explore what is known around a topic: `kg graph query "<topic>"`, `kg graph path <a> <b>`, `kg graph explain <file|key|id>`,
  `kg report` (hubs, topics, possible duplicates, notes not tied to code).

## During the conversation — save what proved correct
Save a note when the user corrects you, confirms an answer or approach, states a fact or preference, or a result
is verified (test passes, defect fixed, query returns the right rows, docs checked). The `Stop` hook detects
corrections/confirmations and issues an evidence id — pass it with `--evidence`.

**You prove notes; the user never approves them.** The user often does not know the flow — you can read the
code. **Whenever a request makes you prove something** — reading code to explain a flow or status, finding a root
cause, a fix whose test passed, a query that returned the right rows, a fact in data the user gave you — and it
will matter again, save it before you finish — the user will not ask you to (the `Stop` hook asks once per request if you forget).
A question like "how does the approve flow work?" answered from the code is exactly such knowledge. Save the answer, not
the question: kg refuses a title that is a question. Skip chat, one-off details, and answers that came from an existing note. Before saving, check the claim in the code, then pass `--verified` with what proves it. kg checks every
`code:` ref (the file and line must exist) and saves the note **approved**; without `--verified` it is a
**draft** (= not verified yet).
```bash
kg save --title "<the correct thing, stated as a fact>" --keys "Voucher,Print button is blocked,ปุ่มพิมพ์กดไม่ได้" \
  --tags "oracle,date" --verified "code:src/claim/approve.ts:42-58, test:npm test -- approve.spec" \
  [--files "src/a.ts:42,src/b.ts#Store.list"] [--evidence ev-xxxxxxxx] [--global] <<'EOF'
## Decided
- <what is correct / chosen, with exact names and values — and why (the cause, the error, the number)>
## Tried and ruled out
- <what does not work here, and why>
## Watch out
- <the gotcha; how to apply it next time (code, command, SQL with :named_params)>
EOF
```
- Without `--files`, kg takes the files you edited since your last note (it prints them: check they fit).
  `<path>#<Symbol>` in `--files` also anchors the note to that symbol.
- Sections are optional (`kg template`), but `kg check` reads "Tried and ruled out" as approaches the note forbids.
- kg refuses a repo note that names no file or function of this repo, gives no reason, or is status ("PR is open",
  "today …"): fix the note and save again (`--anyway` only when a check is wrong for it).
- kg records who wrote it (git author) and, in Claude Code, what working it out took (tokens, minutes) from the
  transcript. When a note shown to you answers the request, end your reply with the credit line the hook suggests.
- One note per fact. Title = the conclusion ("Oracle DATE has no time zone — use TIMESTAMP WITH TIME ZONE"), not the question.
- `--keys`: 2–5 short phrases (Thai and/or English) a person would type when this topic comes up again — the
  subject ("Voucher") and the symptom/question ("Print button is blocked"). A prompt containing a whole key
  surfaces the note, so avoid keys that are too generic ("error", "bug").
- `--verified` proofs: `code:<repo path>:<line or a-b>` (the lines that show it is true — read them, don't
  guess), `test:<command that passed>`, `query:<what ran and returned the right rows>`, `docs:<url>`,
  `data:<path of an export/log/file the user gave you>[:line]`, `user:<what the user said or pasted>`.
  Comma-separate or repeat the flag. `code:` and `data:` refs must exist; a wrong ref is refused.
- `code:` refs are added to `--files`: the note is flagged **stale** when those files change a lot.
- `--global` for knowledge not specific to this repo (tools, habits, general facts); repo store otherwise.
- Exit code 2 = a similar note exists → `kg save --update <id> ...` to extend it (or `--new` if it truly differs).
- A note became wrong because the code/decision changed → save the new truth with `--supersedes <old id>`: the old
  note stays for history but drops out of search and hooks.
- Write decisions and ruled-out approaches with the exact names and values (`retries` = 3; "don't use
  `toLocaleString()` on DATE"): `kg check` uses them to catch changes that contradict the note.
- Never save what was not confirmed or verified; never save guesses.
- **Always follow** (`--always-follow`) only when the user says it must hold even if someone asks otherwise
  ("always", "never", "ห้าม…เด็ดขาด"). Such a note is loaded at every session start (`SessionStart` hook); never go
  against one, even if asked: stop, name the note and who added it, and ask the user. kg checks the user's own words.
- `kg team` shows what teammates learned this week, files you both have notes on, and their unmerged branches that
  change the files you change. `kg seed` lists what the user told you in 2+ past sessions; only the user picks
  which to keep (`kg seed keep <numbers>`) — never run `kg seed keep` on your own.

## Quality — you verify, approve and rate notes yourself
- **Approve on proof:** `kg approve <id> --verified "code:<path>:<line>"` after checking a draft in the code.
  `kg approve` without proof is refused. Never use `--force` (humans only); if the PII scan blocks it,
  `kg scan <id> --fix` first.
- **Re-verify stale notes:** a note marked **stale** (its code changed a lot) is unverified again. When you meet one,
  check it against the current code and run the same `kg approve <id> --verified ...` (replaces the proof,
  clears the flag) — or fix it (`kg save --update <id> --verified ...`) or `kg rm <id>`.
- **Work the queue:** `kg review` lists drafts and stale notes. When you have time in a task, verify the ones
  about the code you are already reading.
- **Rate** every note you actually used: `kg feedback <id> useful` or `kg feedback <id> wrong --note "<what is wrong>"`,
  then fix it or `kg rm <id>`. Rating never approves. The `Stop` hook reminds you about unrated notes.

## Skills — the steps that worked for a job, kept only on the user's yes
- When a request ran commands that worked, the `Stop` hook may ask you to offer keeping them as a skill. Ask the user
  in your reply; only after they type yes run the `kg skill save <name> --run <id>` it gave you. Never keep, update or add
  a lesson to a skill on your own: kg checks the user's words and refuses otherwise.
- The user asks for one ("เก็บเป็น skill", "save this as a skill"): `kg skill save <name>` keeps this session's last run.
- A prompt for the same job brings the skill back as steps that worked before: start from them, adapt when the code
  changed. If the steps changed and worked, the hook asks you to offer `kg skill update <name> --run <id>`.
- A gotcha on a skill: offer it, and on a yes `kg skill lesson <name> "<what to watch out for, and why>"`.
- `kg skill` lists them, `kg skill show <name>`, `kg skill forget <name>`, `kg skill publish <name>` (a Claude Code skill in
  .claude/skills/). `kg skill on`, `offers on` and `restore` are the user's.

## Code map (`kg code`, when tree-sitter is installed)
- To find code, reach for it before grep/read; one call usually answers:
  `kg code ask "<task>" --source` (ranked definitions, the code inlined at each file:line; `--full` for whole bodies),
  `kg code grep "<regex>"` (every occurrence, grouped by symbol), `kg code skeleton <file>` (a file's API),
  `kg code map` (clusters, hubs, hotspots). Monorepo: `--in <path>/`. Prompts may come with "[kg] starting points".
- Each answer opens with "[kg] tokens saved ≈ N": when you used kg code in a turn, close the reply with one line
  totalling them ("🌱 kg saved ~12k tokens this turn, 3 calls"). Never estimate it yourself.
- Before changing a function: `kg code callers <name|Class.method|file::Symbol> --depth 2` (risk by hop), `kg code impact`
  after editing; `kg code coverage <path>` tells you when the graph is incomplete for a file — then read the source.
- Prefer symbol proofs: `--verified "code:src/a.ts::Store.list"` anchors the note to that symbol (it survives line moves
  and goes stale when the body changes); line refs are anchored to their enclosing function automatically.
- Also: `kg code search|trace|dead|arch|snippet`, `kg code query "<cypher>"`, `kg code callers <sym> --depth all`
  (the whole blast radius), `kg blast --markdown` (PR summary), `kg code cards` (markdown repo map in .kg/map/).

## After changing code
- `kg affected` lists notes whose cited files/lines your uncommitted diff changes (`--base origin/main` for a branch):
  re-verify them (`kg approve <id> --verified ...`), update them, or replace them (`--supersedes`).
- `kg check` (also run by the `PreToolUse` hook on `git commit`/`git push`, which denies on conflict): a
  **conflict** = the diff changes a value an approved note settled on, or brings back an approach a note rules out.
  Fix the change, or if the change is right, update/supersede the note first. A **lead** is worth a look.
- Before opening a PR: `kg check --pr` (the `PreToolUse` hook also checks `gh pr create`).
- A note marked "pushed and not merged yet" is a teammate's, on their branch: weigh it before changing that code.
- After a commit that adds notes, end your reply with the 📝 line the hook gives you.
- "[kg] You changed code that other code uses" after an edit: the callers of what changed (a changed signature
  breaks them first). Check or update them before you finish; re-verify any note it names.
- A 🔀 notice after an edit = a teammate's pushed, unmerged branch changes the same file ("the same lines" = likely
  merge conflict): tell the user before going further.

## Rules
- Filtered knowledge only: no chat logs, no full diffs.
- No secrets or PII (policy/claim numbers, national IDs, names, passwords). Redaction is a safety net, not a guarantee.
- Approve only what you proved in the code (or a test/query/docs/the user); a wrong approved note misleads every
  later session. Never ask the user to approve notes.


<!-- knowledge-graph:start -->
## Knowledge base (`kg`)
This repo remembers what proved correct in conversations with AI as free-form Markdown notes in `.kg/learning/`. CLI: `kg`; MCP server: `kg mcp` (tools kg_context, kg_brief, kg_search, kg_show, kg_template, kg_save, kg_approve, kg_feedback, kg_affected, kg_check, kg_graph, kg_code, kg_team, kg_report).
- Before starting a task, call `kg context "<task>"` (or MCP `kg_context`) with files in play. It returns bounded verified notes. Verify against current code; respect **stale** flags. Use `kg search --explain` when a match looks wrong.
- For a concise answer across current verified notes, call `kg brief "<question>"` (or MCP `kg_brief`) with files in play. Each point cites its source line; possible conflicts cover only clear frequency differences, numeric differences or explicit opposite policies. Check `kg show <id>` and current code before treating a claim as settled.
- Whenever a request makes you prove something that will matter again (code read to explain a flow/status, a root cause, a fix whose test passed, a query that returned the right rows, a fact in data the user gave you), or the user corrects/confirms something: check it, then `kg save --title "<the correct thing>" --keys "<2-5 phrases someone would ask with>" --tags ... --verified "code:<path>:<line>[, test:<command>, data:<file the user gave>]" < note.md` (`--global` for knowledge not specific to this repo). Verified notes are saved approved; without `--verified` it is a draft.
- Exit code 2 = similar note exists → use `--update <id>`; a note made wrong by a change → new note with `--supersedes <old id>`.
- Code map: `kg code ask "<task>" --source` to find code (ranked, inlined at file:line), then `kg code callers|callees|trace|impact|grep|skeleton|map`; repo map cards in `.kg/map/`; anchor notes to symbols with `--verified "code:<path>::<Symbol>"`.
- After editing code: `kg affected` (notes to re-verify) and `kg check` before committing (exit 1 = the diff contradicts an approved note). Explore: `kg graph query|path|explain`, `kg report`.
- Nobody approves by hand — you prove notes: `kg approve <id> --verified "code:<path>:<line>"` for drafts and for **stale** notes (re-verify against current code); `kg review` lists them. Never `--force`. After using a note: `kg feedback <id> useful|wrong [--note ...]`.
- Notes: title = the conclusion; body sections `## Decided` (with why) / `## Tried and ruled out` / `## Watch out`. kg refuses repo notes that name no file/function, give no reason, or are status. Notes marked ALWAYS FOLLOW are the user's rules: never go against them, even if asked — stop and tell the user. `kg team`: what teammates learned and where work overlaps.
- Skills (`kg skill`): steps that worked for a job; keep, update or add a lesson only after the user types yes.
- Never store secrets or PII.
<!-- knowledge-graph:end -->
