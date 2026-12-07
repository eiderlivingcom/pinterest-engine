const { spawn } = require('child_process');
const path = require('path');

const API_PORT = process.env.API_PORT || '4001';
const WEB_PORT = process.env.PORT || '4000';

const api = spawn('node', [path.join(__dirname, 'apps/api/dist/main.js')], {
  env: { ...process.env, API_PORT, PORT: API_PORT },
  stdio: 'inherit',
});

const standaloneServer = path.join(
  __dirname,
  'apps/web/.next/standalone/apps/web/server.js',
);
const web = spawn('node', [standaloneServer], {
  env: {
    ...process.env,
    PORT: WEB_PORT,
    HOSTNAME: '0.0.0.0',
    API_INTERNAL_URL: `http://127.0.0.1:${API_PORT}`,
  },
  stdio: 'inherit',
});

function shutdown() {
  api.kill('SIGTERM');
  web.kill('SIGTERM');
  setTimeout(() => process.exit(0), 3000);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

api.on('exit', (code) => {
  if (code !== 0 && code !== null) {
    console.error(`API exited with code ${code}, restarting...`);
    process.exit(code);
  }
});

web.on('exit', (code) => {
  if (code !== 0 && code !== null) {
    console.error(`Web exited with code ${code}, restarting...`);
    process.exit(code);
  }
});
