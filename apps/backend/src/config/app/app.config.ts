import { NestExpressApplication } from '@nestjs/platform-express';
import { corsConfig } from '../cors/cors.config';
import { setupMiddlewares } from '../middlewares/middleware.config';
import { setupValidation } from '../validation/validation.config';
import { setupStaticAssets } from '../static/static.config';
import { setupSwagger } from '../swagger/swagger.config';
import { resolveTrustProxy } from './trust-proxy';

export function setupApp(app: NestExpressApplication): void {
    // Detrás de un proxy (Cloudflare Tunnel, Nginx, Docker) req.ip sería la IP
    // del proxy para todos: el throttler trataría a todos los usuarios como uno.
    app.set('trust proxy', resolveTrustProxy(process.env.TRUST_PROXY));
    // CORS must run before middleware that may return 401/403.
    app.enableCors(corsConfig);
    setupMiddlewares(app);
    setupValidation(app);
    setupStaticAssets(app);
    setupSwagger(app);
}