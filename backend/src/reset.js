import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbFile = process.env.DATA_FILE
  ? path.resolve(process.env.DATA_FILE)
  : path.join(__dirname, '..', 'data', 'db.json');
const port = process.env.PORT || 4000;

/**
 * When the backend is already running, ask it to reseed in memory + on disk so
 * there is no need to restart it. Falls back to deleting the data file.
 */
async function tryLiveReset() {
  try {
    const response = await fetch(`http://localhost:${port}/api/dev/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return false;
    const payload = await response.json();
    const streak = payload.streak ? `${payload.streak.currentStreak}-day streak` : 'demo data';
    console.log(`Tutorial data restored on the running backend (10 sample tasks today, ${streak}).`);
    return true;
  } catch {
    return false;
  }
}

if (await tryLiveReset()) {
  process.exit(0);
}

if (fs.existsSync(dbFile)) {
  fs.rmSync(dbFile);
  console.log(`Removed ${dbFile}`);
} else {
  console.log('Nothing to reset. The database file does not exist yet.');
}

console.log('The backend is not running. Start it again to reseed the demo data.');
