import { Client } from '@modelcontextprotocol/client';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { callTool, connectProcess } from './mcp-client';

const require = createRequire(import.meta.url);
export const sampleOrigin = 'http://127.0.0.1:4187';
const pageUrl = sampleOrigin + '/';
const legacyClient = () => new Client({ name: 'lab6-browser-qa', version: '1.0.0' });

async function toolText(client: Client, name: string, args: Record<string, unknown> = {}, timeout?: number) {
  const result = await callTool(client, name, args, timeout);
  const text = 'content' in result && Array.isArray(result.content)
    ? result.content.map((item: { type?: string; text?: string }) => item.type === 'text' ? item.text : '').join('\n') : '';
  if (result.isError) throw new Error(name + ': ' + text.slice(0, 450));
  return text.replace(/([?&](?:token|key|signature|code|access_token)=)[^'"\s&]+/gi, '$1[redacted]').slice(0, 8_000);
}

export async function inspectLayout() {
  const cli = resolve(dirname(require.resolve('@playwright/mcp/package.json')), 'cli.js');
  const client = await connectProcess(legacyClient(), { command: process.execPath, args: [
    cli, '--headless', '--isolated', '--block-service-workers', '--no-webmcp', '--browser', 'chrome',
    '--allowed-origins', sampleOrigin, '--viewport-size', '1280x900', '--timeout-navigation', '8000',
  ] });
  try {
    await toolText(client, 'browser_navigate', { url: pageUrl });
    const desktop = await toolText(client, 'browser_snapshot');
    await toolText(client, 'browser_resize', { width: 375, height: 800 });
    const mobile = await toolText(client, 'browser_snapshot');
    return { desktop, mobile };
  } finally {
    await client.close();
  }
}

export async function inspectRuntime() {
  const cli = resolve(dirname(require.resolve('chrome-devtools-mcp/package.json')),
    'out/Default/gen/src/bin/chrome-devtools-mcp.js');
  const client = await connectProcess(legacyClient(), {
    command: process.execPath,
    args: [cli, '--headless', '--isolated', '--no-usage-statistics', '--no-performance-crux',
      '--no-javascript-evaluation', '--no-source-maps', '--redactNetworkHeaders',
      '--allowedUrlPattern=' + pageUrl + '*', '--viewport=1280x900'],
    env: { CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS: '1' },
  });
  try {
    const pages = await toolText(client, 'new_page', { url: pageUrl, timeout: 8_000 });
    const id = pages.split('\n').find((line) => line.includes(pageUrl))?.match(/^\s*(\d+):/)?.[1];
    if (!id) throw new Error('DevTools did not report the local sample page ID.');
    const pageId = Number(id);
    const loadTrace = await toolText(client, 'performance_start_trace',
      { pageId, reload: true, autoStop: true, ignoreCache: true }, 30_000);
    const network = await toolText(client, 'list_network_requests', { pageId, pageSize: 30 });
    const localResources = [...network.matchAll(/^reqid=\d+ GET (http:\/\/127\.0\.0\.1:4187\/\S*) \[/gm)]
      .map(([, value]) => value).filter((value): value is string => Boolean(value)).slice(0, 8);
    const responseHeaders = await Promise.all(localResources.map(async (url) => {
      const response = await fetch(url, { method: 'HEAD', redirect: 'error', signal: AbortSignal.timeout(3_000) });
      return { url, status: response.status, contentLength: response.headers.get('content-length'),
        accessControlAllowOrigin: response.headers.get('access-control-allow-origin') };
    }));

    await toolText(client, 'performance_start_trace', { pageId, reload: true, autoStop: false }, 30_000);
    const snapshot = await toolText(client, 'take_snapshot', { pageId });
    const like = snapshot.match(/uid=([\w-]+) button "Like post by Community Desk"/)?.[1];
    if (like) await toolText(client, 'click', { pageId, uid: like });
    const interactionTrace = await toolText(client, 'performance_stop_trace', { pageId }, 30_000);
    const console = await toolText(client, 'list_console_messages', { pageId, types: ['error', 'warn'], pageSize: 20 });
    return { loadTrace, interactionTrace, network, console, responseHeaders, attemptedInteraction: Boolean(like),
      note: 'Loopback sample evidence. Header details come from HEAD probes of the listed local requests. Report INP only when measured.' };
  } finally {
    await client.close();
  }
}
