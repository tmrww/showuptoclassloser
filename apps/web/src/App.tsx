import { useEffect, useState } from 'react';
import { createClient, type Session } from '@supabase/supabase-js';
import { hc } from 'hono/client';
import type { AppType } from '@app/api';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

const supabase =
  SUPABASE_URL && SUPABASE_ANON_KEY ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

type TestResult = {
  endpoint: string;
  status: number | string;
  ok: boolean;
  body: unknown;
};

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<TestResult[]>([]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) {
      setAuthError('Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in apps/web/.env');
      return;
    }
    setAuthError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
  }

  async function handleLogout() {
    if (!supabase) return;
    await supabase.auth.signOut();
  }

  async function runStep(
    list: TestResult[],
    endpoint: string,
    fn: () => Promise<Response>,
  ): Promise<unknown> {
    try {
      const res = await fn();
      const text = await res.text();
      let body: unknown = text;
      try {
        body = text ? JSON.parse(text) : null;
      } catch {
        // plain text response
      }
      list.push({ endpoint, status: res.status, ok: res.ok, body });
      setResults([...list]);
      return body;
    } catch (err) {
      list.push({
        endpoint,
        status: 'ERR',
        ok: false,
        body: err instanceof Error ? err.message : String(err),
      });
      setResults([...list]);
      return null;
    }
  }

  async function testAllEndpoints() {
    setRunning(true);
    const list: TestResult[] = [];
    setResults([]);

    const token = session?.access_token;
    const client = hc<AppType>(API_URL, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

    await runStep(list, 'GET /', () => client.index.$get());

    const me = (await runStep(list, 'GET /users/me', () => client.users.me.$get())) as {
      id?: string;
    } | null;

    await runStep(list, 'PATCH /users/me', () =>
      client.users.me.$patch({ json: { displayName: 'TestUser' } }),
    );

    if (me?.id) {
      await runStep(list, 'GET /users/:id', () =>
        client.users[':id'].$get({ param: { id: me.id! } }),
      );
    }

    const group = (await runStep(list, 'POST /groups', () =>
      client.groups.$post({ json: { name: 'Test Group' } }),
    )) as { id?: string } | null;

    if (group?.id) {
      const groupId = group.id;

      await runStep(list, 'GET /groups/:id', () =>
        client.groups[':id'].$get({ param: { id: groupId } }),
      );

      const createdClass = (await runStep(list, 'POST /groups/:id/classes', () =>
        client.groups[':id'].classes.$post({
          param: { id: groupId },
          json: { name: 'CS 101' },
        }),
      )) as { id?: string } | null;

      await runStep(list, 'GET /groups/:id/classes', () =>
        client.groups[':id'].classes.$get({ param: { id: groupId }, query: {} }),
      );

      if (me?.id) {
        await runStep(list, 'GET /groups/:id/classes?userId=...', () =>
          client.groups[':id'].classes.$get({
            param: { id: groupId },
            query: { userId: me.id },
          }),
        );
      }

      if (createdClass?.id) {
        await runStep(list, 'POST /groups/:id/uploads', () =>
          client.groups[':id'].uploads.$post({
            param: { id: groupId },
            json: { course: createdClass.id!, url: 'https://example.com/lecture.jpg' },
          }),
        );
      }

      await runStep(list, 'GET /groups/:id/uploads', () =>
        client.groups[':id'].uploads.$get({ param: { id: groupId }, query: {} }),
      );

      if (me?.id) {
        await runStep(list, 'GET /groups/:id/uploads?userId=...', () =>
          client.groups[':id'].uploads.$get({
            param: { id: groupId },
            query: { userId: me.id },
          }),
        );
      }

      const invite = (await runStep(list, 'POST /groups/:id/invites', () =>
        client.groups[':id'].invites.$post({
          param: { id: groupId },
          json: { remainingUses: 2 },
        }),
      )) as { code?: string } | null;

      await runStep(list, 'GET /groups/:id/invites', () =>
        client.groups[':id'].invites.$get({ param: { id: groupId } }),
      );

      if (invite?.code) {
        await runStep(list, 'GET /join/:code', () =>
          client.join[':code'].$get({ param: { code: invite.code! } }),
        );
        await runStep(list, 'POST /join/:code', () =>
          client.join[':code'].$post({ param: { code: invite.code! } }),
        );
      }
    }

    setRunning(false);
  }

  return (
    <main style={{ maxWidth: 720, margin: '2rem auto', fontFamily: 'monospace' }}>
      <h1>API Endpoint Tester</h1>

      <section style={{ border: '1px solid #ccc', padding: '1rem', marginBottom: '1rem' }}>
        <h2>Login (Supabase Email + Password)</h2>
        {!supabase && (
          <p style={{ color: 'red' }}>
            Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in apps/web/.env
          </p>
        )}
        {session ? (
          <div>
            <p>
              Signed in as <strong>{session.user.email}</strong> (id: {session.user.id})
            </p>
            <button type="button" onClick={handleLogout}>
              Sign Out
            </button>
          </div>
        ) : (
          <form onSubmit={handleLogin} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit">Sign In</button>
          </form>
        )}
        {authError && <p style={{ color: 'red' }}>{authError}</p>}
      </section>

      <section>
        <button type="button" onClick={testAllEndpoints} disabled={running}>
          {running ? 'Running...' : 'Test All Endpoints'}
        </button>

        <ul style={{ listStyle: 'none', padding: 0, marginTop: '1rem' }}>
          {results.map((r, i) => (
            <li
              key={i}
              style={{
                border: '1px solid #ddd',
                padding: '0.5rem',
                marginBottom: '0.5rem',
                borderLeft: `4px solid ${r.ok ? 'green' : 'red'}`,
              }}
            >
              <div>
                <strong>{r.endpoint}</strong> — Status: <code>{r.status}</code>
              </div>
              <pre style={{ margin: '0.25rem 0 0', whiteSpace: 'pre-wrap' }}>
                {JSON.stringify(r.body, null, 2)}
              </pre>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

export default App;
