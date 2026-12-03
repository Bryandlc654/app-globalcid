import { MpWebhookBody, parseMpNotification } from 'src/aplication/dtos/app/payments/mercadopago/mp-webhook.notification';
import { MercadoPagoWebhookGuard } from 'src/presentation/rest/common/guards/mercadopago/mp-webhook-signature.guard';
import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';
import { ConfirmReservationDto } from 'src/aplication/dtos/CompanyTenant/companyTenant.use-case';
import { MarketplaceUseCase } from 'src/aplication/use-cases/app/Payments/Marketplace/Marketplace.use-case';

import { PaymentCompanyUseCase } from 'src/aplication/use-cases/app/Payments/Payment.Company.use-case';

import { CurrentAccount } from 'src/common/decorators/current-account.decorator';
import { JwtGuard } from 'src/presentation/rest/common/guards/app/jwt.guard';
@ApiTags('Payments - Empresa')
@Controller('Payments/company')
export class PaymentsCompanyController {
    constructor(private readonly paymentsCompanyUseCase: PaymentCompanyUseCase,
        private readonly marketplaceUseCase: MarketplaceUseCase
    ) { }

    @ApiBearerAuth('access-token')
    @UseGuards(JwtGuard)
    @ApiBody({ type: ConfirmReservationDto })
    @Post('create-preference')
    async createPreference(
        @CurrentAccount() account: any,
        @Body() data: ConfirmReservationDto,
    ) {
        console.log("data recibida", data)
        const preferenceResponse =
            await this.paymentsCompanyUseCase.createPreference(account.id, data);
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
        await this.paymentsCompanyUseCase.handleWebhook(paymentData);
        return { status: 'ok' };
    }











}
/*  marketplace_fee: 5, */

/*     @Post('test/create-preference')
    async testMRKPLACE(

    ) {
        const preferenceResponse =
            await this.marketplaceUseCase.createMarketplacePayment();
        return {
            checkoutUrl: preferenceResponse.init_point,
        };
    } 
        
    
    
    @Get('test/create-checkDriverPaymentMethods')
    async checkDriverPaymentMethods(

    ) {
        return this.marketplaceUseCase.checkDriverPaymentMethods()
    }



    */