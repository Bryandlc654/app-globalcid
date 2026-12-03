import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  MP_WEBHOOK_SECRET_ENV,
  mpWebhookSecrets,
  verifyMpWebhookSignature,
} from 'src/utils/mercadopago/webhook-signature';

/**
 * Rechaza (401) las notificaciones de Mercado Pago sin firma x-signature
 * válida. La clave se configura en MP_WEBHOOK_SECRET (Tus integraciones >
 * Webhooks > Clave secreta).
 *
 * Si MP_WEBHOOK_SECRET no está definida deja pasar con un aviso, para no
 * cortar los pagos al desplegar; los handlers vuelven a consultar el pago a la
 * API de Mercado Pago. En producción debe configurarse.
 */
@Injectable()
export class MercadoPagoWebhookGuard implements CanActivate {
  private static warned = false;
  private readonly logger = new Logger(MercadoPagoWebhookGuard.name);

  canActivate(context: ExecutionContext): boolean {
    const secrets = mpWebhookSecrets();
    if (!secrets.length) {
      if (!MercadoPagoWebhookGuard.warned) {
        MercadoPagoWebhookGuard.warned = true;
        this.logger.warn(
          `${MP_WEBHOOK_SECRET_ENV} no está configurada: los webhooks de Mercado Pago se aceptan sin verificar la firma.`,
        );
      }
      return true;
    }

    const req = context.switchToHttp().getRequest<Request>();
    const queryId = req.query?.['data.id'] ?? (req.query?.data as any)?.id;
    const result = verifyMpWebhookSignature(
      {
        signature: req.header('x-signature') ?? undefined,
        requestId: req.header('x-request-id') ?? undefined,
        dataId: (typeof queryId === 'string' ? queryId : undefined) ?? req.body?.data?.id,
      },
      secrets,
    );
    if (!result.ok) {
      this.logger.warn(`Webhook de Mercado Pago rechazado: ${result.reason}`);
      throw new UnauthorizedException('Firma de webhook inválida');
    }
    return true;
  }
}
