import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import type { Plugin } from 'vite';
import { ROOT } from '../../scripts/lib/themes.mjs';
import { applyEdit, EditError } from './edit.ts';
import { readState } from './state.ts';

/**
 * Serves the theme sources to the UI, writes edits back, and announces changes made elsewhere.
 * A build has no server, so it gets a copy of the theme sources instead.
 */
export function themeFiles(root = ROOT): Plugin {
  return {
    name: 'theme-files',
    generateBundle() {
      const state = readState(root);
      if (state.problems.length) this.error(state.problems.join('\n'));
      this.emitFile({ type: 'asset', fileName: 'state.json', source: JSON.stringify(state) });
    },
    configureServer(server) {
      const watched = ['src', 'test_files', 'package.json'].map((p) => path.join(root, p));
      let timer: NodeJS.Timeout;
      server.watcher.add(watched);
      server.watcher.on('all', (_event, file) => {
        if (!watched.some((w) => file === w || file.startsWith(w + path.sep))) return;
        clearTimeout(timer);
        timer = setTimeout(() => server.ws.send('themes:changed'), 50);
      });

      server.middlewares.use('/api/state', (_req, res) => send(res, 200, readState(root)));

      server.middlewares.use('/api/edit', async (req, res) => {
        try {
          // Requiring JSON makes browsers preflight cross-origin requests, which Vite's CORS policy then rejects.
          if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json') {
            throw new EditError(415, 'Expected a JSON POST request.');
          }
          applyEdit(root, await readJson(req));
          send(res, 200, readState(root));
        } catch (e) {
          if (!(e instanceof EditError)) server.config.logger.error(String(e));
          send(res, e instanceof EditError ? e.status : 500, { error: e instanceof Error ? e.message : String(e) });
        }
      });
    },
  };
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  let text = '';
  for await (const chunk of req.setEncoding('utf8')) text += chunk;
  try {
    return JSON.parse(text);
  } catch {
    throw new EditError(400, 'Malformed JSON.');
  }
}
