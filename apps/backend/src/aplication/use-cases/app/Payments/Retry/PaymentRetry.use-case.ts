import { MpWebhookNotification } from 'src/aplication/dtos/app/payments/mercadopago/mp-webhook.notification';
import { MP_ENV, requireMercadoPagoEnv } from 'src/config/env/mercadopago.config';
import { PrismaPaymentRetryRepository } from "src/infrastructure/persistence/prisma/app/payments/Retry/PaymentRetry.repository";
import { MarketplaceUseCase } from "../Marketplace/Marketplace.use-case";
import MercadoPagoConfig, { Payment, Preference } from "mercadopago";
import { ConfigService } from "@nestjs/config";
import { PrismaPaymentCompanyRepository } from "src/infrastructure/persistence/prisma/app/payments/payment.company.repository";
import { PaymentInputCompany } from "../Payment.Company.use-case";

import { Injectable } from "@nestjs/common";
import { Decimal } from "@prisma/client/runtime/client";
@Injectable()
export class PaymentRetryUseCase {

    constructor(
        private readonly paymentRetryRepository: PrismaPaymentRetryRepository,
        private readonly marketplaceUseCase: MarketplaceUseCase,
        private readonly configService: ConfigService,
        private readonly PaymentCompanyRepository: PrismaPaymentCompanyRepository,
    ) { }

    // El token se lee al usarse (ver PaymentCompanyUseCase).
    private get mpConfig(): MercadoPagoConfig {
        return new MercadoPagoConfig({
            accessToken: requireMercadoPagoEnv(MP_ENV.SUBSCRIPTIONS_ACCESS_TOKEN),
        });
    }

    private get client(): Preference {
        return new Preference(this.mpConfig);
    }

    private get paymentClient(): Payment {
        return new Payment(this.mpConfig);
    }

    async paymentRetry(accountId: string, id: string): Promise<any> {

        const result = await this.paymentRetryRepository.validateReservation(accountId, id)

        const item = {
            id: result.reservation.id,
            title: 'Reserva programada',
            description: 'Reserva programada',
            quantity: 1,
            unit_price: Number(result.reservation.totalPrice)
        }
        const paymentData: PaymentInputCompany = {
            reservationId: result.reservation.id,
            preferenceId: null,
            status: 'pending',
            amount: item.unit_price,
        };

        const savedPayment = await this.PaymentCompanyRepository.save(paymentData);
        if (result.billingType === "COMMISSION") {

            const response = await this.marketplaceUseCase.createMarketplacePayment(item, result.reservation.id, savedPayment.id, result.reservation.busAvailability.busId)
            console.log("respues si es tipo COMMISSION")
            return response
        }


        const response = await this.client
            .create({
                body: {
                    items: [
                        {
                            id: item.id,
                            title: item.title,
                            description: item.description,
                            quantity: item.quantity,
                            category_id: 'Packages',
                            unit_price: item.unit_price,
                            currency_id: 'PEN',
                        },
                    ],
                    payment_methods: {
                        excluded_payment_methods: [],
                        installments: 1,
                    },
                    back_urls: {
                        success: `com.fflorescuba.appreservas://Shedule/reservation/ReservationDetails?idReservation=${result.reservation.id}`,
                        failure: 'com.fflorescuba.appreservas://failure',
                        pending: 'com.fflorescuba.appreservas://pending',
                    },
                    external_reference: savedPayment.id,
                },
            })
            .then((res) => res)
            .catch((err) => {
                console.error('MercadoPago error:', err);
                throw err;
            });
        await this.PaymentCompanyRepository.updatePreferenceId(
            savedPayment.id,
            response.id!,
        );
    }

    async handleWebhook(paymentData: MpWebhookNotification) {
        if (!paymentData || paymentData.type !== 'payment') return;
        // id que manda el webhook
        const paymentId = paymentData.data.id;
        // obtener detalle real desde MercadoPago
        const payment = await this.paymentClient.get({ id: paymentId });
        // aquí ya tienes el estado
        const status = payment.status; // approved | pending | rejected | etc
        const quantity = new Decimal(payment.transaction_amount || '');
        const externalPaymentId = payment.external_reference;

        if (status === 'approved') {
            console.log('externalPaymentId pago', externalPaymentId);
            /* const datapayment = await this.paymentRepository.getId(externalPaymentId || ''); */

            /*  console.log('pago aprovado paaaass datapayment', datapayment?.id); */

            const payamentUpdate = await this.PaymentCompanyRepository.updateStatus(
                externalPaymentId || '',
                'approved',
            );
            console.log('payamentUpdate update data', payamentUpdate);
        }

        if (status === 'rejected') {
            await this.PaymentCompanyRepository.updateStatus(
                externalPaymentId || '',
                'rejected',
            );
        }
    }

}