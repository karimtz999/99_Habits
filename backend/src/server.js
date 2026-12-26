import os from 'node:os';

import { createApp } from './app.js';
import { getDbFile, initStore, isDemoSeedEnabled } from './store.js';

const PORT = Number(process.env.PORT) || 4000;
const HOST = process.env.HOST || '0.0.0.0';

let dbFile;
try {
  dbFile = initStore();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const app = createApp();
const server = app.listen(PORT, HOST, () => {
  console.log('');
  console.log('  Task Management API is running');
  console.log(`  Local:    http://localhost:${PORT}`);
  console.log(`  Phone:    http://<your-computer-ip>:${PORT}  (use the Wi-Fi address below)`);

  const interfaces = os.networkInterfaces();
  for (const [name, addresses] of Object.entries(interfaces)) {
    for (const address of addresses ?? []) {
      if (address.family === 'IPv4' && !address.internal) {
        console.log(`            http://${address.address}:${PORT}  (${name})`);
      }
    }
  }

  console.log(`  Data:     ${dbFile}`);
  console.log('  Auth:     local sign-in ' + (process.env.NODE_ENV !== 'production' && process.env.ALLOW_LOCAL_LOGIN !== 'false' ? 'enabled' : 'disabled') + ' · Google ' + (process.env.GOOGLE_CLIENT_ID ? 'configured' : 'not configured (set GOOGLE_CLIENT_ID)'));
  console.log(`  Demo seed: ${isDemoSeedEnabled() ? 'enabled (tutorial data only: 10 sample tasks today + 49-day streak history)' : 'disabled'}`);
  console.log('  Accounts: each signed-in user starts with zero tasks.');
  console.log('');
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Stop the other process or start with PORT=4001 npm run dev.`);
  } else {
    console.error('Could not start the API server:', error);
  }
  process.exit(1);
});

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n${signal} received. Closing the API server...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 3000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
