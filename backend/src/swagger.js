import { createReadStream, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';

const require = createRequire(import.meta.url);
const CDN = 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14';
const TYPES = { '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.map': 'application/json' };

/** Dossier des fichiers Swagger UI embarqués (paquet npm swagger-ui-dist), ou null s'il n'est pas installé. */
function localAssetsDir() {
  try { return require('swagger-ui-dist').getAbsoluteFSPath(); } catch { return null; }
}

export function swaggerPage(assetsBase) {
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Shoply API – Swagger UI</title>
<link rel="stylesheet" href="${assetsBase}/swagger-ui.css"></head>
<body><div id="swagger-ui"></div>
<script src="${assetsBase}/swagger-ui-bundle.js"></script>
<script>window.ui = SwaggerUIBundle({ url: '/openapi.json', dom_id: '#swagger-ui', persistAuthorization: true, tryItOutEnabled: true, docExpansion: 'list' });</script>
</body></html>`;
}

/** Retourne { page, serveAsset } : fichiers locaux si disponibles, sinon repli sur le CDN. */
export function createSwagger() {
  const dir = localAssetsDir();
  return {
    page: swaggerPage(dir ? '/swagger/assets' : CDN),
    serveAsset(name, res) {
      const file = dir && /^[\w.-]+$/.test(name) ? join(dir, name) : null;
      if (!file || !existsSync(file)) return false;
      res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'public, max-age=86400' });
      createReadStream(file).pipe(res);
      return true;
    }
  };
}
