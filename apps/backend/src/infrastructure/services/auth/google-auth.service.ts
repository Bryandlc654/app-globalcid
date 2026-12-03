// src/infrastructure/services/google-auth.service.ts
import { Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';
import { GoogleUser } from 'src/aplication/interfaces/auth.interface';

@Injectable()
export class GoogleAuthService {
  private client?: OAuth2Client;

  constructor(private config: ConfigService) {}

  // GOOGLE_CLIENT_ID se lee al usarse: la API arranca sin login con Google
  // configurado y solo ese endpoint responde 503 hasta que se configure.
  private getClientId(): string {
    const clientId = this.config.get<string>('GOOGLE_CLIENT_ID')?.trim();
    if (!clientId) {
      throw new ServiceUnavailableException(
        'El inicio de sesión con Google no está configurado (falta GOOGLE_CLIENT_ID).',
      );
    }
    return clientId;
  }

  async verifyIdToken(idToken: string): Promise<GoogleUser> {
    const clientId = this.getClientId();
    this.client ??= new OAuth2Client(clientId);
    const ticket = await this.client.verifyIdToken({
      idToken,
      audience: clientId,
    });

    const payload = ticket.getPayload();

    if (!payload?.email_verified) {
      throw new UnauthorizedException('Correo no verificado');
    }

    if (!payload.email || !payload.name || !payload.sub) {
      throw new UnauthorizedException('Datos incompletos en token de Google');
    }

    return {
      email: payload.email,
      name: payload.name,
      picture: payload.picture || '',
      sub: payload.sub,
    };
  }
}
