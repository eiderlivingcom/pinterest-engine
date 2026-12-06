import { BadRequestException } from '@nestjs/common';

const BLOCKED_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  '[::1]',
  '0.0.0.0',
  'metadata.google.internal',
  '169.254.169.254',
]);

const ALLOWED_SCHEMES = new Set(['https:', 'http:']);

export function validateExternalUrl(urlString: string, context: string): URL {
  let url: URL;
  try {
    url = new URL(urlString);
  } catch {
    throw new BadRequestException(`Invalid URL in ${context}`);
  }

  if (!ALLOWED_SCHEMES.has(url.protocol)) {
    throw new BadRequestException(`URL scheme '${url.protocol}' not allowed in ${context}`);
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, '');

  if (BLOCKED_HOSTS.has(hostname)) {
    throw new BadRequestException(`URL target not allowed in ${context}`);
  }

  if (/^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(hostname)) {
    throw new BadRequestException(`URL target not allowed in ${context}`);
  }

  if (hostname.endsWith('.internal') || hostname.endsWith('.local')) {
    throw new BadRequestException(`URL target not allowed in ${context}`);
  }

  return url;
}
