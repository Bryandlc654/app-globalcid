import { MercadoPagoWebhookGuard } from 'src/presentation/rest/common/guards/mercadopago/mp-webhook-signature.guard';
import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';
import { MercadoPagoPayment, MercadoPagoPaymentDto } from 'src/aplication/dtos/app/payments/mercadopago/mercado-pago-payment.dto';
import { PaymentUseCase } from 'src/aplication/use-cases/app/Payments/Payment.use-case';

import { CurrentAccount } from 'src/common/decorators/current-account.decorator';
import { JwtGuard } from 'src/presentation/rest/common/guards/app/jwt.guard';
@ApiTags('Aplication - Payments - Credits')
@Controller('Payments')
export class PurchaseOfCreditsController {
    constructor(private readonly paymentsUseCase: PaymentUseCase) { }
    @ApiBearerAuth('access-token')
    @UseGuards(JwtGuard)
    @ApiBody({ type: MercadoPagoPaymentDto })
    @Post('create-preference/credits')
    async createPreference(
        @CurrentAccount() account: any,
        @Body() data: MercadoPagoPayment,
    ) {
        const preferenceResponse = await this.paymentsUseCase.createPreference(
            account.id,
            data,
        );

        return {
            checkoutUrl: preferenceResponse.init_point,
        };
    }

    // payments.controller.ts
    @UseGuards(MercadoPagoWebhookGuard)
    @Post('webhook')
    async webhook(@Body() paymentData: any) {
        console.log('Webhook recibido:', paymentData);
        await this.paymentsUseCase.handleWebhook(paymentData);
        return { status: 'ok' };
    }
}
