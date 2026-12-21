import { ping, PingError } from './ping.mjs';

try {
  await ping(process.env['INPUT_PING-URL']);
  console.log('Upwatchly accepted the healthcheck ping.');
} catch (error) {
  // Network errors can include the private URL.
  console.error('::error::' + (error instanceof PingError ? error.message : 'Healthcheck ping failed.'));
  process.exitCode = 1;
}
