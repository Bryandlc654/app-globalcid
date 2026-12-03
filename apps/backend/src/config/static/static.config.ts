
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

export function setupStaticAssets(
  app: NestExpressApplication,
  env: NodeJS.ProcessEnv = process.env,
): void {
  // Sirve archivos estáticos del frontend/public (build)
  app.useStaticAssets(join(__dirname, '..', '..', '..', 'public'));

  // Archivos subidos ANTES de la migración a MinIO (uploads/local y
  // uploads/Files). Ahí hay documentos de identidad, así que solo se publican
  // con LEGACY_UPLOADS_ENABLED=true, como puente hasta ejecutar
  // `pnpm --dir apps/backend run migrate:minio:apply`.
  if (env.LEGACY_UPLOADS_ENABLED?.trim().toLowerCase() !== 'true') return;

  app.useStaticAssets(join(process.cwd(), 'uploads', 'local'), {
    prefix: '/uploads/local',
  });
  app.useStaticAssets(join(process.cwd(), 'uploads', 'Files'), {
    prefix: '/uploads/Files',
    setHeaders: (res) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    },
  });
}


/* import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import * as express from 'express';

export function setupStaticAssets(app: NestExpressApplication): void {
  app.useStaticAssets(join(__dirname, '..', '..', '..', 'public'));



  app.useStaticAssets(join(process.cwd(), 'uploads'), {
    prefix: '/uploads/local',
  });


  
  app.use(
    '/uploads',
    express.static('/var/www/globalcid_ne_usr22/data/www/uploads'),
  );
}
 */