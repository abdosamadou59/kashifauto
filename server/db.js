import mysql from 'mysql2/promise';

function databaseOptions(rawUrl) {
  const url = new URL(rawUrl);
  if (!['mysql:', 'mariadb:'].includes(url.protocol)) {
    throw new Error('DATABASE_URL must use a MySQL-compatible scheme.');
  }
  const options = {
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.replace(/^\//, '')),
    timezone: 'Z',
    waitForConnections: true,
    connectionLimit: 8,
    maxIdle: 4,
    idleTimeout: 240000,
    queueLimit: 0,
    enableKeepAlive: true
  };

  const sslMode = (url.searchParams.get('ssl-mode') || url.searchParams.get('sslmode') || url.searchParams.get('ssl') || '').toLowerCase();
  if (['true', '1', 'required', 'require', 'verify-ca', 'verify-identity'].includes(sslMode)) {
    options.ssl = {};
  }
  return options;
}

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required; configure the managed MySQL resource before starting the server.');
}

export const pool = mysql.createPool(databaseOptions(process.env.DATABASE_URL));
pool.on('error', () => {
  console.error('[database] pooled connection error; the next request will obtain a fresh connection');
});
