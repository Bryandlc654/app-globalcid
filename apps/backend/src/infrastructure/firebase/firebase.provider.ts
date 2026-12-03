import { Logger, Provider, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { App, cert, getApps, initializeApp } from 'firebase-admin/app';

export const FIREBASE_ADMIN = 'FIREBASE_ADMIN';

/**
 * Acceso perezoso a Firebase Admin. La app de Firebase se inicializa la
 * primera vez que se usa: la API arranca aunque falte la service account, y
 * solo fallan (con un mensaje claro) las funciones que la necesitan, como las
 * notificaciones push.
 */
export class FirebaseAdminAccessor {
  private readonly logger = new Logger('FirebaseAdmin');
  private app?: App;

  constructor(private readonly configService: ConfigService) {
    if (!this.isConfigured()) {
      this.logger.warn(
        'Firebase Admin no está configurado (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY): las notificaciones push no se enviarán.',
      );
    }
  }

  isConfigured(): boolean {
    return Boolean(
      this.read('FIREBASE_PROJECT_ID') &&
      this.read('FIREBASE_CLIENT_EMAIL') &&
      this.read('FIREBASE_PRIVATE_KEY'),
    );
  }

  getApp(): App {
    if (this.app) return this.app;
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException(
        'Firebase Admin no está configurado: define FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL y FIREBASE_PRIVATE_KEY.',
      );
    }
    const existing = getApps();
    this.app = existing.length
      ? existing[0]
      : initializeApp({
          credential: cert({
            projectId: this.read('FIREBASE_PROJECT_ID'),
            clientEmail: this.read('FIREBASE_CLIENT_EMAIL'),
            privateKey: this.read('FIREBASE_PRIVATE_KEY')?.replace(/\\n/g, '\n'),
          }),
        });
    return this.app;
  }

  private read(name: string): string | undefined {
    const value = this.configService.get<string>(name)?.trim();
    return value ? value : undefined;
  }
}

export const FirebaseAdminProvider: Provider = {
  provide: FIREBASE_ADMIN,
  useFactory: (configService: ConfigService) => new FirebaseAdminAccessor(configService),
  inject: [ConfigService],
};
