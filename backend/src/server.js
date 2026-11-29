import { createServer } from 'node:http';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { openDatabase } from './db.js';

const config = loadConfig();
if (config.jwtSecretIsRandom) {
  console.warn('[sécurité] JWT_SECRET non défini : un secret aléatoire est utilisé (les sessions expirent à chaque redémarrage). Définissez-le dans .env.');
}

const db = openDatabase(config);
const server = createServer(createApp({ db, config }));
server.listen(config.port, '0.0.0.0', () => {
  console.log(`Shoply API   → http://localhost:${config.port}`);
  console.log(`Swagger UI   → http://localhost:${config.port}/swagger`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => { db.close(); process.exit(0); }));
}
