// claude-session.mjs — run one headless Claude session with a named model and keep a record of what it really used.
//
// The latest Claude Code CLI, through npx, signed in with the person's own plan (never an API key). No fallback model:
// when a plan limit is reached the result says `limited` and nothing else is tried. The session sees user settings only,
// no MCP servers, no subagents and no memory, so a run is the same wherever it is started from: it doesn't read what an
// earlier session noted about the project (a grader must not know what the author hopes for) and leaves no notes behind.
// The CLI's own transcript is off: a session that looks at pages saves up to 90 MB of pictures, and `out` has every word.
import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, createWriteStream, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LIMIT = /hit your (?:session|weekly|usage|5-hour) limit|rate_limit_error|usage limit (?:exceeded|reached)|out of extra usage/i;
/** Never inherited: a key would change who pays, an alias would change who works. */
const NOT_INHERITED = ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_MODEL', 'ANTHROPIC_DEFAULT_HAIKU_MODEL', 'ANTHROPIC_DEFAULT_SONNET_MODEL',
  'ANTHROPIC_DEFAULT_OPUS_MODEL', 'CLAUDE_CODE_SUBAGENT_MODEL', 'CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT', 'CLAUDE_EFFORT', 'NODE_OPTIONS'];

/**
 * @param {{ model: string, prompt: string, out: string, effort?: string, tools?: string, turns?: number, label?: string, web?: boolean }} options
 *   `out` keeps the whole conversation (private, git-ignored folders only); `tools` is the list the session may use unasked;
 *   `web` lets it search the web, for a job about published things only.
 * @returns {Promise<{ ok: boolean, limited: boolean, text: string, models: Record<string, number>, minutes: number, cost: number, week?: number }>}
 *   `models` is what the provider says it used, with the cost of each; `week` is the share of the weekly plan limit used.
 */
export function claudeSession({ model, prompt, out, effort, tools = 'Read,Grep,Glob', turns = 200, label = '', web = false }) {
  mkdirSync(dirname(out), { recursive: true });
  const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !NOT_INHERITED.includes(k))), CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' };
  const args = ['--yes', '@anthropic-ai/claude-code@latest', '--print', '--verbose', '--model', model, '--no-session-persistence', '--setting-sources', 'user',
    '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}', '--output-format', 'stream-json', '--max-turns', String(turns),
    '--allowedTools', tools, '--disallowedTools', `Agent,Task,Workflow,${web ? '' : 'WebSearch,'}WebFetch,Skill`, ...(effort ? ['--effort', effort] : [])];
  const started = Date.now();
  return new Promise((done) => {
    const child = spawn('npx', args, { cwd: ROOT, env, stdio: ['pipe', 'pipe', 'pipe'] });
    const file = createWriteStream(out, { mode: 0o600 });
    let [buffer, err, result, usage, replies, switched] = ['', '', null, null, [], ''];
    child.stdout.on('data', (d) => {
      buffer += d;
      for (let i = buffer.indexOf('\n'); i >= 0; i = buffer.indexOf('\n')) {
        const line = buffer.slice(0, i);
        buffer = buffer.slice(i + 1);
        // the pages a session looks at are on disk already; in the log they would take up to 27 MB
        file.write(`${line.replace(/"(data|base64)":"[A-Za-z0-9+/=]{4000,}"/g, '"$1":"(picture taken out)"')}\n`);
        try {
          const e = JSON.parse(line);
          if (e.type === 'result') [result, replies] = [e, [...replies, e.result ?? '']];
          if (e.type === 'rate_limit_event') usage = e.rate_limit_info ?? e;
          // When a filter of the provider declines a message, the CLI goes on with an older model by itself. Nobody asked for that one.
          if (e.type === 'system' && /fallback/.test(e.subtype ?? '') && e.fallback_model && !switched) {
            switched = `${e.original_model} was declined (${e.api_refusal_category ?? e.trigger ?? 'no reason given'}), and the session would have gone on with ${e.fallback_model}. Stopped: no other model is used`;
            endAll(child.pid);
          }
        } catch { /* not a JSON line */ }
      }
    });
    child.stderr.on('data', (d) => (err += d));
    child.stdin.on('error', () => {});
    child.stdin.end(prompt);
    child.on('close', (code) => {
      file.end();
      const others = Object.keys(result?.modelUsage ?? {}).filter((m) => !m.startsWith(model) && !m.startsWith('claude-haiku'));   // the CLI's own small chores are done by Haiku
      if (others.length) switched ||= `${others.join(', ')} did part of the work instead of ${model}`;
      const failed = !result || result.is_error || code !== 0 || !!switched;
      const row = {
        at: new Date().toISOString(),
        label,
        asked: model,
        models: Object.fromEntries(Object.entries(result?.modelUsage ?? {}).map(([m, u]) => [m, Number((u.costUSD ?? 0).toFixed(3))])),
        ok: !failed,
        code,
        ...(switched ? { switched } : {}),
        limited: failed && !switched && LIMIT.test(`${result?.result ?? ''} ${err}`),
        turns: result?.num_turns,
        minutes: Number(((Date.now() - started) / 60000).toFixed(1)),
        cost: Number((result?.total_cost_usd ?? 0).toFixed(3)),
        week: usage?.unifiedWindows?.seven_day?.utilization,
      };
      mkdirSync(dirname(logFile()), { recursive: true });
      appendFileSync(logFile(), `${JSON.stringify(row)}\n`);
      // A session that started a search in the background answers twice: its answer, then a note once the search ends.
      done({ ...row, text: replies.findLast((t) => jsonIn(t)) ?? result?.result ?? '', err: switched || err.slice(-2000) });
    });
  });
}

/** A process and everything it started: npx, the CLI, and what that runs. */
function endAll(pid) {
  let below = [];
  try { below = execFileSync('pgrep', ['-P', String(pid)], { encoding: 'utf8' }).split('\n').filter(Boolean); } catch { /* it started nothing */ }
  below.forEach(endAll);
  try { process.kill(Number(pid), 'SIGTERM'); } catch { /* gone already */ }
}

const logFile = () => process.env.ORLY_SESSION_LOG ?? join(ROOT, '.orly-work', 'sessions.jsonl');

/** The share of the week's plan that is used, as the last session of any process here saw it. What is older than three hours
 *  may be from before the week began again, so it says nothing. */
export function weekUsed(now = Date.now()) {
  const rows = existsSync(logFile()) ? readFileSync(logFile(), 'utf8').trim().split('\n').slice(-60) : [];
  for (const line of rows.reverse()) {
    let row;
    try { row = JSON.parse(line); } catch { continue; }
    if (now - Date.parse(row.at) > 3 * 3600e3) return 0;
    if (typeof row.week === 'number') return row.week;
  }
  return 0;
}

/** The JSON object in a session's reply, or null. */
export function jsonIn(text) {
  try {
    return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  } catch {
    return null;
  }
}
