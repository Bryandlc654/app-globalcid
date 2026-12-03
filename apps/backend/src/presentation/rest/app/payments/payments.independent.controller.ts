import { MpWebhookBody, parseMpNotification } from 'src/aplication/dtos/app/payments/mercadopago/mp-webhook.notification';
import { MercadoPagoWebhookGuard } from 'src/presentation/rest/common/guards/mercadopago/mp-webhook-signature.guard';
import {
    Body,
    Controller,
    Get,
    Injectable,
    Post,
    UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';
import { IndependentReservationDto } from 'src/aplication/dtos/CompanyTenant/independent/independent.use-case';
import { PaymentsIndependentUseCase } from 'src/aplication/use-cases/app/Payments/Payment.Independent.use-case';

import { CurrentAccount } from 'src/common/decorators/current-account.decorator';
import { JwtGuard } from 'src/presentation/rest/common/guards/app/jwt.guard';
ApiTags('XXX SN NAME')
@Injectable()
@Controller('Payments/Independent')
export class PaymentsIndependentController {
    constructor(private readonly paymentsIndependentUseCase: PaymentsIndependentUseCase) { }

    @ApiBearerAuth('access-token')
    @UseGuards(JwtGuard)
    @ApiBody({ type: IndependentReservationDto })
    @Post('create-preference')
    async createPreference(
        @CurrentAccount() account: any,
        @Body() data: IndependentReservationDto,
    ) {
        const preferenceResponse =
            await this.paymentsIndependentUseCase.createPreference(account.id, data);

        return {
            checkoutUrl: preferenceResponse.init_point,
        };
    }
    // payments.controller.ts
    @UseGuards(MercadoPagoWebhookGuard)
    @Post('webhook')
    async webhook(@Body() body: MpWebhookBody) {
        const paymentData = parseMpNotification(body);
        // Cuerpo sin type/data.id válidos: se confirma (200) para que MP no reintente.
        if (!paymentData) return { status: 'ignored' };
        await this.paymentsIndependentUseCase.handleWebhook(paymentData);
        return { status: 'ok' };
    }
}