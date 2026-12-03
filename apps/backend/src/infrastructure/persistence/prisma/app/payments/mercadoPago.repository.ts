import { BadRequestException, Injectable } from '@nestjs/common';

import { PaymentType } from 'generated/prisma/client';
import { prisma } from 'src/lib/prisma';
import { decryptText } from 'src/utils/crypto.util';
import { decrypt, encrypt } from 'src/utils/companys/crypto-utils';


@Injectable()
export class PrismaMercadoPagoRepository {



    async getPaymentGateway(type: PaymentType) {
        try {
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

            if (!credentials) {
                console.error(`No se encontró la configuración de tipo ${type}`);
                return null;
            }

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

        } catch (error) {
            console.error('Error en getPaymentGateway:', error);

            return null;
        }
    }





    async upsertDriverMPAccount(driverId: string, data: any) {
        const encryptedAccessToken = encrypt(data.access_token);
        const encryptedRefreshToken = encrypt(data.refresh_token);
        const encryptedPublicKey = encrypt(data.public_key);

        return prisma.driverMPAccount.upsert({
            where: { driverId },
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
                driverId,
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


    // Funciones auxiliares para leer tokens desencriptados
    async getDriverMPAccount(driverId: string) {
        const account = await prisma.driverMPAccount.findUnique({
            where: { driverId },
            select: {
                id: true,
                driverId: true,
                collectorId: true,
                accessToken: true,
                refreshToken: true,
                tokenType: true,
                scope: true,
                publicKey: true,
                liveMode: true
            },
        });

        if (!account) return null;

        return {
            ...account,
            accessToken: decrypt(account.accessToken),
            refreshToken: decrypt(account.refreshToken),
            publicKey: decrypt(account.publicKey),
        };
    }

    async saveCodeVerifier(driverId: string, codeVerifier: string) {
        return prisma.driverMPAccount.upsert({
            where: { driverId },
            update: { codeVerifier },
            create: {
                driverId,
                collectorId: 0, // temporal, reemplaza si quieres valor real
                accessToken: '', // temporal, se actualizará luego
                refreshToken: '', // temporal, se actualizará luego
                tokenType: '', // temporal
                expiresIn: 0, // temporal
                scope: '',
                publicKey: '',
                liveMode: false,
                connectedAt: new Date(),
                codeVerifier,
            },
        });
    }

    // Guardar code_verifier en la cuenta del driver
    async saveCodeVerifiers(driverId: string, codeVerifier: string) {
        return prisma.driverMPAccount.update({
            where: { driverId },
            data: { codeVerifier },
        });
    }

    // Recuperar code_verifier
    async getCodeVerifier(driverId: string): Promise<string | null> {
        const account = await prisma.driverMPAccount.findUnique({
            where: { driverId },
            select: { codeVerifier: true },
        });
        return account?.codeVerifier || null;
    }

    // Borrar code_verifier
    async deleteCodeVerifier(driverId: string) {
        return prisma.driverMPAccount.update({
            where: { driverId },
            data: { codeVerifier: null },
        });
    }



}
