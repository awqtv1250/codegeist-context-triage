import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';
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

  return { ctx, ...result, trend: null, checks: 1 };
});

export const handler = resolver.getDefinitions();
