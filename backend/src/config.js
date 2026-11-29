import { randomBytes } from 'node:crypto';

/** Configuration lue depuis les variables d'environnement (voir .env.example). */
export function loadConfig(env = process.env) {
  return {
    production: env.NODE_ENV === 'production',
    port: Number(env.PORT) || 5000,
    dbPath: env.DB_PATH || './data/shoply.db',
    jwtSecret: env.JWT_SECRET || randomBytes(32).toString('hex'),
    jwtSecretIsRandom: !env.JWT_SECRET,
    jwtTtlSeconds: Number(env.JWT_TTL_SECONDS) || 8 * 3600,
    corsOrigin: env.CORS_ORIGIN || 'http://localhost:4200',
    adminEmail: (env.ADMIN_EMAIL || 'admin@shoply.com').toLowerCase(),
    adminPassword: env.ADMIN_PASSWORD || 'admin123',
    loginMaxFailures: Number(env.LOGIN_MAX_FAILURES) || 10,
    loginWindowMs: Number(env.LOGIN_WINDOW_MS) || 15 * 60 * 1000
  };
}
