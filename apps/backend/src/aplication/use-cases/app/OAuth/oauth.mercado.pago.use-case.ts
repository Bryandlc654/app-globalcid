import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import axios from "axios";
import * as crypto from 'crypto';
import { Payment, Preference } from "mercadopago";
import * as qs from 'qs';
import {PrismaOauthMercadoPagoRepository } from "src/infrastructure/persistence/prisma/app/Oauth/oauth.mercado.pago.repository";
import { AccountCompany } from "src/utils/admin-utils";
import { MP_ENV, readMercadoPagoEnv } from "src/config/env/mercadopago.config";
@Injectable()
export class OauthMercadoPagoUseCase {
  private readonly client!: Preference;
  private readonly payoutClient!: Payment;
  constructor(
    private readonly oauthMercadoPagoRepository: PrismaOauthMercadoPagoRepository,
    private readonly configService: ConfigService,

  ) { }

  /**
   * Credenciales OAuth de la aplicación Mercado Pago de la plataforma.
   * Prioridad: variables de entorno (MP_OAUTH_CLIENT_ID / MP_OAUTH_CLIENT_SECRET)
   * y, si faltan, la configuración CONNECT_ACCOUNT guardada (cifrada) en la BD
   * desde el panel admin. Nunca se escriben en el código.
   */
  private async resolveOAuthCredentials(): Promise<{ clientId: string; clientSecret: string }> {
    let clientId = readMercadoPagoEnv(MP_ENV.OAUTH_CLIENT_ID);
    let clientSecret = readMercadoPagoEnv(MP_ENV.OAUTH_CLIENT_SECRET);

    if (!clientId || !clientSecret) {
      const stored = await this.oauthMercadoPagoRepository.getPaymentGateway("CONNECT_ACCOUNT");
      clientId = clientId ?? stored?.mpClientIdProd ?? undefined;
      clientSecret = clientSecret ?? stored?.mpClientSecretProd ?? undefined;
    }

    if (!clientId || !clientSecret) {
      throw new Error(
        `Faltan las credenciales OAuth de Mercado Pago: define ${MP_ENV.OAUTH_CLIENT_ID} y ${MP_ENV.OAUTH_CLIENT_SECRET} o configura CONNECT_ACCOUNT en el panel admin.`,
      );
    }

    return { clientId, clientSecret };
  }

  private generateCodeVerifier(): string {
    return crypto.randomBytes(64).toString('base64url');
  }

  private generateCodeChallenge(codeVerifier: string): string {
    const hash = crypto.createHash('sha256').update(codeVerifier).digest();
    return hash
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }


  async getAuthorizationUrl(accountId: string): Promise<string> {
    const admin = await AccountCompany(accountId);
    const companyId = admin.company.id

    const { clientId } = await this.resolveOAuthCredentials();
    const redirectUri = this.configService.get<string>('MTP_REDIRECT_URI_COMPANY');

    const codeVerifier = this.generateCodeVerifier();
    const codeChallenge = this.generateCodeChallenge(codeVerifier);
    const state = companyId;
    await this.oauthMercadoPagoRepository.saveCodeVerifier(companyId!, codeVerifier);
    return `https://auth.mercadopago.com.pe/authorization?response_type=code&client_id=${clientId}&platform_id=mp&redirect_uri=${redirectUri}&code_challenge=${codeChallenge}&code_challenge_method=S256&state=AUTORIZACIONCLIENTE&state=${state}`;
  }






  async handleCallback(code: string, state: string) {
    const codeVerifier = await this.oauthMercadoPagoRepository.getCodeVerifier(state);
    if (!codeVerifier) {

      throw new Error(
        'No se generó code_verifier o se perdió, inicia el flujo de autorización nuevamente.'
      );
    }
    console.log('--- MercadoPago Callback ---');
    console.log('ID del usuario (state):', state);
    const { clientId, clientSecret } = await this.resolveOAuthCredentials();
    const redirectUri = this.configService.get<string>('MTP_REDIRECT_URI_COMPANY');

    const data = qs.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      code_verifier: codeVerifier,
    });

    try {
      console.log('Enviando request a MercadoPago...');
      const resp = await axios.post(
        'https://api.mercadopago.com/oauth/token',
        data,
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
      );


      // Guardar o actualizar la cuenta en tu base
      await this.oauthMercadoPagoRepository.upsertDriverMPAccount(state, resp.data);

      // Nunca devolver los tokens: el callback se muestra en el navegador.
      return { connected: true, mercadoPagoUserId: resp.data?.user_id ?? null };
    } catch (error: any) {
      console.error('Error al intercambiar code por token en MercadoPago:');
      console.error('Status:', error.response?.status);
      console.error('Data:', error.response?.data);
      console.error('Mensaje:', error.message);
      throw error;
    }
  }
}