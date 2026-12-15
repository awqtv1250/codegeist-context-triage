import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Text, Heading, Button, Stack, Lozenge, SectionMessage, Spinner } from '@forge/react';
import { invoke } from '@forge/bridge';

const App = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try { setData(await invoke('getTriage')); }
    catch (e) { setData({ error: String(e) }); }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  if (loading) return <Spinner label="Scoring issue context…" />;
  if (!data || data.error) {
    return (
      <SectionMessage appearance="error" title="Context Triage could not score this issue">
        <Text>{data?.error || 'Unknown error'} — check the app has read access to this project.</Text>
      </SectionMessage>
    );
  }

  const appearance = data.score >= 65 ? 'removed' : data.score >= 40 ? 'moved' : 'success';
  const trendText = data.trend === null ? 'first check'
    : data.trend > 0 ? `▲ ${data.trend} since last check`
    : data.trend < 0 ? `▼ ${-data.trend} since last check` : 'unchanged since last check';

  return (
    <Stack space="space.150">
      <Heading size="medium">Risk {data.score}/100 — {data.verdict}</Heading>
      <Text><Lozenge appearance={appearance}>{data.ctx.key}</Lozenge> {trendText} · {data.checks} check(s) recorded</Text>
      <Heading size="small">Why</Heading>
      {data.reasons.length
        ? data.reasons.map((r) => <Text key={r}>• {r}</Text>)
        : <Text>• Nothing is pushing this issue off track.</Text>}
      <Heading size="small">Next actions</Heading>
      {data.actions.map((a) => <Text key={a}>→ {a}</Text>)}
      <Button appearance="primary" onClick={load}>Re-score now</Button>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
