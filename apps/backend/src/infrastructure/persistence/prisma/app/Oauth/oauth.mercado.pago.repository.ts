import {
    UnauthorizedException,
    ForbiddenException,
    Injectable,
} from '@nestjs/common';

import { PaymentType } from 'generated/prisma/client';
import { prisma } from 'src/lib/prisma';
import { decryptText } from 'src/utils/crypto.util';
import { decrypt, encrypt } from 'src/utils/companys/crypto-utils';


@Injectable()
export class PrismaOauthMercadoPagoRepository {




    async saveCodeVerifier(companyId: string, codeVerifier: string) {
        return prisma.companyMPAccount.upsert({
            where: { companyId },
            update: { codeVerifier },
            create: {
                companyId,
                collectorId: 0,
                accessToken: '',
                refreshToken: '',
                tokenType: '',
                expiresIn: 0,
                scope: '',
                publicKey: '',
                liveMode: false,
                connectedAt: new Date(),
                codeVerifier,
            },
        });
    }

    async getCodeVerifier(companyId: string): Promise<string> {
        const account = await prisma.companyMPAccount.findUnique({
            where: { companyId },
            select: { codeVerifier: true },
        });
        console.log("codeVerifier", account?.codeVerifier)
        return account?.codeVerifier!;
    }
    async upsertDriverMPAccount(companyId: string, data: any) {
        const encryptedAccessToken = encrypt(data.access_token);
        const encryptedRefreshToken = encrypt(data.refresh_token);
        const encryptedPublicKey = encrypt(data.public_key);

        return prisma.companyMPAccount.upsert({
            where: { companyId },
            update: {
                collectorId: data.user_id,
                accessToken: encryptedAccessToken,
                refreshToken: encryptedRefreshToken,
                publicKey: encryptedPublicKey,
                tokenType: data.token_type,
                expiresIn: data.expires_in,
                scope: data.scope,
                liveMode: data.live_mode,
                connectedAt: new Date(),
            },
            create: {
                companyId,
                collectorId: data.user_id,
                accessToken: encryptedAccessToken,
                refreshToken: encryptedRefreshToken,
                publicKey: encryptedPublicKey,
                tokenType: data.token_type,
                expiresIn: data.expires_in,
                scope: data.scope,
                liveMode: data.live_mode,
                connectedAt: new Date(),
            },
        });
    }


    async getPaymentGateway(type: PaymentType) {
        const credentials = await prisma.paymentGatewayConfig.findFirst({
            where: { type },
            select: {
                mpAccessTokenProd: true,
                mpClientIdProd: true,
                mpClientSecretProd: true,
                mpPublicKeyProd: true,
                mpAccessTokenSandbox: true,
                mpClientIdSandbox: true,
                mpClientSecretSandbox: true,
                mpPublicKeySandbox: true,
            }
        });

        if (!credentials) return null;
        // Desencriptar todos los campos menos los public key
        return {
            mpAccessTokenProd: credentials.mpAccessTokenProd
                ? decryptText(credentials.mpAccessTokenProd)
                : null,
            mpClientIdProd: credentials.mpClientIdProd
                ? decryptText(credentials.mpClientIdProd)
                : null,
            mpClientSecretProd: credentials.mpClientSecretProd
                ? decryptText(credentials.mpClientSecretProd)
                : null,
            mpPublicKeyProd: credentials.mpPublicKeyProd,
            mpAccessTokenSandbox: credentials.mpAccessTokenSandbox
                ? decryptText(credentials.mpAccessTokenSandbox)
                : null,
            mpClientIdSandbox: credentials.mpClientIdSandbox
                ? decryptText(credentials.mpClientIdSandbox)
                : null,
            mpClientSecretSandbox: credentials.mpClientSecretSandbox
                ? decryptText(credentials.mpClientSecretSandbox)
                : null,
            mpPublicKeySandbox: credentials.mpPublicKeySandbox,
        };
    }









}