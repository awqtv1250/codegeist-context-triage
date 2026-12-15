# Context Triage — Codegeist 2026

**Category: Apps for Software Teams.** A Jira issue panel that scores delivery
risk from the issue's connected context — priority, age, staleness, due date,
assignee, blocking links, description quality, discussion — and turns it into
a 0–100 risk score, plain-language reasons, concrete next actions, and a
trend versus the last check (snapshots in Forge storage).

No paid Forge LLM / Rovo calls: the scoring engine is deterministic and
explainable (`src/resolvers/scoring.js`, pure JS, unit-tested), so running
cost is zero and every point of the score can be justified to a judge.

## Architecture

- `manifest.yml` — `jira:issuePanel` module (UI Kit, `render: native`),
  resolver function, scopes `read:jira-work` + `storage:app`.
- `src/frontend/index.jsx` — UI Kit panel (@forge/react + @forge/bridge invoke).
- `src/resolvers/index.js` — fetches issue fields via Jira REST as the user,
  normalizes context, scores, stores snapshot history (last 10) in Forge storage.
- `src/resolvers/scoring.js` — pure scoring engine.
- `test/scoring.test.js` — `npm test` (node --test, no Forge account needed).

## Install / deploy (user steps, free)

1. Create a free Atlassian account + Cloud Developer License site (Jira).
   Stop if any step asks for a credit card — the developer license is free.
2. `npm install -g @forge/cli` then `forge login` (email + API token from
   id.atlassian.com — never paste the token in chat).
3. In this folder: `forge register` (fills `app.id` in manifest.yml),
   `npm install`, `forge lint`, `forge deploy`, `forge install` and pick the
   dev Jira site.
4. Open any Jira issue → Context Triage panel. Seed demo issues: one healthy,
   one overdue/unassigned/blocked.
5. Developer console → app → Distribution → enable sharing → copy the
   installation link for judges.
6. Register on Devpost, submit before 2026-12-22 12:00 PT
   (2026-12-23 04:00 Asia/Shanghai): installation link + instructions,
   public YouTube demo <5 min, category, explanation (see SUBMISSION.md).
