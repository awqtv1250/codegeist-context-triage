// Pure scoring engine — no Forge imports, unit-testable with plain Node.
// Input: normalized issue context. Output: risk score, verdict, reasons, next actions.

const PRIORITY_WEIGHT = { Highest: 30, High: 22, Medium: 12, Low: 5, Lowest: 2 };

export function scoreIssue(ctx, now = Date.now()) {
  const reasons = [];
  const actions = [];
  let score = 0;

  const priority = ctx.priority || 'Medium';
  const pw = PRIORITY_WEIGHT[priority] ?? 12;
  score += pw;
  if (pw >= 22) reasons.push(`${priority} priority issue`);

  const ageDays = ctx.created ? Math.max(0, (now - Date.parse(ctx.created)) / 86400000) : 0;
  if (ageDays > 30) { score += 18; reasons.push(`Open ${Math.floor(ageDays)} days — stale`); actions.push('Re-triage: confirm this is still wanted, or close it.'); }
  else if (ageDays > 14) { score += 10; reasons.push(`Open ${Math.floor(ageDays)} days`); }
  else if (ageDays > 7) { score += 5; reasons.push(`Open ${Math.floor(ageDays)} days`); }

  const staleDays = ctx.updated ? Math.max(0, (now - Date.parse(ctx.updated)) / 86400000) : 0;
  if (staleDays > 7 && ctx.statusCategory !== 'done') {
    score += 14; reasons.push(`No update in ${Math.floor(staleDays)} days`);
    actions.push('Ping the assignee for a status update or unblock note.');
  }

  if (ctx.duedate) {
    const dueIn = (Date.parse(ctx.duedate) - now) / 86400000;
    if (dueIn < 0) { score += 25; reasons.push(`Overdue by ${Math.ceil(-dueIn)} day(s)`); actions.push('Renegotiate the due date or escalate today.'); }
    else if (dueIn <= 2) { score += 16; reasons.push('Due within 2 days'); actions.push('Confirm scope fits the deadline; cut nice-to-haves.'); }
    else if (dueIn <= 7) { score += 8; reasons.push('Due within a week'); }
  } else if (pw >= 22) {
    score += 6; reasons.push('High priority with no due date'); actions.push('Set a due date so the risk is visible on the board.');
  }

  if (!ctx.assignee) {
    score += 15; reasons.push('Unassigned');
    actions.push('Assign an owner — unassigned high-priority work does not move.');
  }

  const blockers = (ctx.links || []).filter((l) => l.type === 'Blocks' && l.direction === 'inward' && l.statusCategory !== 'done');
  if (blockers.length) {
    score += Math.min(24, blockers.length * 12);
    reasons.push(`Blocked by ${blockers.map((b) => b.key).join(', ')}`);
    actions.push(`Chase blocker ${blockers[0].key} before starting more work here.`);
  }

  if ((ctx.descriptionLength ?? 0) < 80) {
    score += 8; reasons.push('Thin description (<80 chars)');
    actions.push('Add acceptance criteria — vague issues bounce back in review.');
  }
  if (!(ctx.labels || []).length) { score += 3; reasons.push('No labels'); }
  if ((ctx.commentCount ?? 0) === 0 && ageDays > 3) { score += 5; reasons.push('No discussion yet'); }

  if (ctx.statusCategory === 'done') score = Math.min(score, 5);

  score = Math.max(0, Math.min(100, Math.round(score)));
  const verdict = ctx.statusCategory === 'done' ? 'Done'
    : score >= 65 ? 'At risk — act today'
    : score >= 40 ? 'Watch closely'
    : score >= 20 ? 'On track'
    : 'Healthy';
  if (!actions.length) actions.push('No action needed — keep the current cadence.');

  return { score, verdict, reasons, actions, ageDays: Math.floor(ageDays), staleDays: Math.floor(staleDays) };
}
