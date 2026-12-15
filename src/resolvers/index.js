import Resolver from '@forge/resolver';
import api, { route, storage } from '@forge/api';
import { scoreIssue } from './scoring.js';

const resolver = new Resolver();

function normalize(issue) {
  const f = issue.fields || {};
  const links = (f.issuelinks || []).map((l) => {
    const inward = Boolean(l.inwardIssue);
    const other = l.inwardIssue || l.outwardIssue || {};
    return {
      key: other.key,
      type: l.type?.name,
      direction: inward ? 'inward' : 'outward',
      statusCategory: other.fields?.status?.statusCategory?.key,
    };
  });
  return {
    key: issue.key,
    summary: f.summary,
    priority: f.priority?.name,
    status: f.status?.name,
    statusCategory: f.status?.statusCategory?.key,
    assignee: f.assignee?.displayName || null,
    created: f.created,
    updated: f.updated,
    duedate: f.duedate,
    labels: f.labels || [],
    descriptionLength: JSON.stringify(f.description || '').length,
    commentCount: f.comment?.total ?? 0,
    links,
  };
}

resolver.define('getTriage', async ({ context }) => {
  const issueKey = context.extension.issue.key;
  const res = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,priority,status,assignee,created,updated,duedate,labels,description,comment,issuelinks`
  );
  if (!res.ok) return { error: `Jira returned ${res.status}` };
  const ctx = normalize(await res.json());
  const result = scoreIssue(ctx);

  // Snapshot history in Forge storage so teams see risk trend, not just a number.
  const storeKey = `triage-${issueKey}`;
  const previous = (await storage.get(storeKey)) || [];
  const last = previous[previous.length - 1];
  const trend = last ? result.score - last.score : null;
  const history = [...previous.slice(-9), { at: new Date().toISOString(), score: result.score }];
  await storage.set(storeKey, history);

  return { ctx, ...result, trend, checks: history.length };
});

export const handler = resolver.getDefinitions();
