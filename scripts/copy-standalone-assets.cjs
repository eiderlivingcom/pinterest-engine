const { cpSync, existsSync } = require('fs');
const path = require('path');

const webDir = path.join(__dirname, '..', 'apps', 'web');
const standaloneWeb = path.join(webDir, '.next', 'standalone', 'apps', 'web');

if (!existsSync(standaloneWeb)) {
  console.log('No standalone build found, skipping asset copy');
  process.exit(0);
}

const staticSrc = path.join(webDir, '.next', 'static');
const staticDst = path.join(standaloneWeb, '.next', 'static');
if (existsSync(staticSrc)) {
  cpSync(staticSrc, staticDst, { recursive: true });
  console.log('Copied .next/static to standalone');
}

const publicSrc = path.join(webDir, 'public');
const publicDst = path.join(standaloneWeb, 'public');
if (existsSync(publicSrc)) {
  cpSync(publicSrc, publicDst, { recursive: true });
  console.log('Copied public/ to standalone');
}

console.log('Standalone assets ready');
