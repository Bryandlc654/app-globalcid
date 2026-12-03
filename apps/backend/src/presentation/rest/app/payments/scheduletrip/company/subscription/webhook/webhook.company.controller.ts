import { MpWebhookBody, parseMpNotification } from 'src/aplication/dtos/app/payments/mercadopago/mp-webhook.notification';
import { MercadoPagoWebhookGuard } from 'src/presentation/rest/common/guards/mercadopago/mp-webhook-signature.guard';
import {
    Body,
    Controller,
    Post,
    HttpCode,
    HttpStatus, UseGuards } from '@nestjs/common';
import {
    ApiTags,
    ApiOperation,
    ApiBody,
    ApiResponse,
    ApiConsumes,
    ApiBearerAuth,
} from '@nestjs/swagger';

import { SubscriptionPlanBusesDto } from 'src/aplication/dtos/BusSubscriptionsPanel/SubscriptionPlanBusesDto';
import { BusSubscriptionsPanelUseCase } from 'src/aplication/use-cases/admin/bussubscriptionspanel/BusSubscriptionsPanel.use-case';
@ApiTags('Payments - Empresa')
@ApiBearerAuth()
@Controller('Payments/company/webhook/subscriptions')
export class PaymentWebhookCompanyController {
    constructor(
        private readonly busSubscriptionsPanelUseCase: BusSubscriptionsPanelUseCase,
    ) { }


    /**
    * WEBHOOK DE SUSCRIPCIONES
    *
    * Endpoint público que recibe eventos del proveedor de pagos:
    * - Alta de suscripción
    * - Pago aprobado
    * - Pago rechazado
    * - Cancelación
    *
    * Este endpoint NO debe requerir autenticación.
    */
    @UseGuards(MercadoPagoWebhookGuard)
    @Post('webhook')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({
        summary: 'Webhook de suscripciones',
        description:
            'Recibe notificaciones del proveedor de pagos para actualizar el estado de la suscripción de la empresa.',
    })
    @ApiBody({
        description: 'Payload enviado por el proveedor de pagos',
        schema: {
            example: {
                id: '123456789',
                type: 'subscription_preapproval',
                action: 'updated',
                data: {
                    id: 'preapproval_id',
                },
            },
        },
    })
    @ApiResponse({
        status: 200,
        description: 'Webhook procesado correctamente',
        schema: {
            example: { status: 'ok' },
        },
    })
    async webhook(@Body() body: MpWebhookBody) {
        const subscriptionData = parseMpNotification(body);
        // Cuerpo sin type/data.id válidos: se confirma (200) para que MP no reintente.
        if (!subscriptionData) return { status: 'ignored' };

        await this.busSubscriptionsPanelUseCase.handleWebhook(subscriptionData);

        return { status: 'ok' };
    }
}