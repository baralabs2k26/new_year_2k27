import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const WISHES_FILE = path.resolve(DATA_DIR, 'wishes.json');
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');

const MAX_STORED_WISHES = 2500;
const MAX_FROM_LENGTH = 80;
const MAX_MESSAGE_LENGTH = 10000;
const WISH_ID_REGEX = /^[a-zA-Z0-9_-]{6,32}$/;

interface StoredWish {
  from: string;
  message: string;
  createdAt: string;
}

type WishStore = Record<string, StoredWish>;

function ensureStoreFile(): void {
  if (!WISHES_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(WISHES_FILE)) {
    fs.writeFileSync(WISHES_FILE, '{}', 'utf8');
  }
}

function loadWishes(): WishStore {
  try {
    ensureStoreFile();
    const raw = fs.readFileSync(WISHES_FILE, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as WishStore;
    }
    return {};
  } catch {
    return {};
  }
}

function saveWishes(store: WishStore): void {
  ensureStoreFile();
  const keys = Object.keys(store);
  if (keys.length > MAX_STORED_WISHES) {
    const sorted = keys.sort(
      (a, b) =>
        new Date(store[a]?.createdAt ?? 0).getTime() -
        new Date(store[b]?.createdAt ?? 0).getTime()
    );
    const removeCount = keys.length - MAX_STORED_WISHES;
    for (let i = 0; i < removeCount; i++) {
      delete store[sorted[i]];
    }
  }
  const tmpFile = path.resolve(DATA_DIR, `wishes.${process.pid}.tmp`);
  if (!tmpFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp path');
  }
  fs.writeFileSync(tmpFile, JSON.stringify(store), 'utf8');
  fs.renameSync(tmpFile, WISHES_FILE);
}

// Lightweight per-IP rate limit for POST /api/wishes
const postTimestamps = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 20;

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const list = (postTimestamps.get(key) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (list.length >= RATE_MAX_REQUESTS) {
    postTimestamps.set(key, list);
    return false;
  }
  list.push(now);
  postTimestamps.set(key, list);
  return true;
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/wishes', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }

    const body = req.body as { from?: unknown; message?: unknown } | undefined;
    if (!body || typeof body.from !== 'string' || typeof body.message !== 'string') {
      res.status(400).json({ error: 'Both sender name and message are required.' });
      return;
    }

    const from = body.from.trim();
    const message = body.message.trim();

    if (!from) {
      res.status(400).json({ error: 'Please enter your name.' });
      return;
    }
    if (!message) {
      res.status(400).json({ error: 'Please enter your New Year message.' });
      return;
    }
    if (from.length > MAX_FROM_LENGTH) {
      res.status(400).json({ error: `Sender name must be ${MAX_FROM_LENGTH} characters or fewer.` });
      return;
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      res.status(400).json({ error: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.` });
      return;
    }

    const id = crypto.randomBytes(9).toString('base64url');
    const store = loadWishes();
    store[id] = {
      from,
      message,
      createdAt: new Date().toISOString(),
    };
    saveWishes(store);

    res.status(201).json({ id });
  });

  app.get('/api/wishes/:id', (req, res) => {
    const id = String(req.params.id ?? '').trim();
    if (!WISH_ID_REGEX.test(id)) {
      res.status(400).json({ error: 'Invalid wish identifier.' });
      return;
    }
    const store = loadWishes();
    const wish = Object.prototype.hasOwnProperty.call(store, id) ? store[id] : undefined;
    if (!wish) {
      res.status(404).json({ error: 'Wish not found.' });
      return;
    }
    res.json({ from: wish.from, message: wish.message, createdAt: wish.createdAt });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Welcome to 2K27 server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
