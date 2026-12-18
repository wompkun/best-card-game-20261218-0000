// Retake the four deterministic screenshots: serves game/ locally, renders each
// ?shot= state in headless Chromium at 1280x720, converts to JPEG (<=256 KiB).
// Usage: node tools/shots.mjs   (CHROME=/path/to/chrome to override the binary)
import { createServer } from 'node:http';
import { readFile, mkdir, stat } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const run = promisify(execFile); // async: the local server must stay responsive
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const shots = JSON.parse(await readFile(join(root, 'shots.json'), 'utf8'));
const chrome = process.env.CHROME
  || join(homedir(), '.cache/ms-playwright/chromium-1148/chrome-linux/chrome');
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  try {
    const file = join(root, 'game', path === '/' ? 'index.html' : path);
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
await mkdir(join(root, 'screenshots'), { recursive: true });

for (const shot of shots) {
  const png = join(root, 'screenshots', shot.name.replace(/\.jpg$/, '.png'));
  const jpg = join(root, 'screenshots', shot.name);
  await run(chrome, [
    '--headless', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--no-first-run', '--hide-scrollbars', '--user-data-dir=/tmp/arus-rempah-chrome',
    '--window-size=1280,720',
    `--screenshot=${png}`, `http://127.0.0.1:${port}/index.html${shot.query}`,
  ], { stdio: 'pipe', timeout: 30000 });
  await run('python3', ['-c', `
from PIL import Image
import sys
im = Image.open(sys.argv[1]).convert('RGB').resize((1280, 720))
for q in (88, 82, 76, 70, 62):
    im.save(sys.argv[2], 'JPEG', quality=q)
    import os
    if os.path.getsize(sys.argv[2]) <= 262144:
        break
`, png, jpg]);
  await run('rm', [png]);
  const { size } = await stat(jpg);
  console.log(`${shot.name}: ${size} bytes`);
}
server.close();
