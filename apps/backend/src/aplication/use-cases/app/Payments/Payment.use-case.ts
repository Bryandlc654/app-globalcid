import { MpWebhookNotification } from 'src/aplication/dtos/app/payments/mercadopago/mp-webhook.notification';
import { Injectable } from '@nestjs/common';
import {
  PaymentInput,
  PrismaPaymentsRepository,
} from 'src/infrastructure/persistence/prisma/app/payments/payments.repository';
import { ConfigService } from '@nestjs/config';
import { MercadoPagoConfig, Payment, Preference } from 'mercadopago';
import { MercadoPagoPayment } from 'src/aplication/dtos/app/payments/mercadopago/mercado-pago-payment.dto';
import { PrismaMercadoPagoRepository } from 'src/infrastructure/persistence/prisma/app/payments/mercadoPago.repository';
import { Decimal } from '@prisma/client/runtime/client';


@Injectable()
export class PaymentUseCase {
  private client!: Preference;
  private paymentClient!: Payment;
  constructor(
    private readonly paymentRepository: PrismaPaymentsRepository,
    private readonly prismaMercadoPagoRepository: PrismaMercadoPagoRepository,
    private readonly configService: ConfigService,
  ) {
  }

  async onModuleInit() {
    const credentials = await this.prismaMercadoPagoRepository.getPaymentGateway("ONE_TIME");
    const accessToken = credentials?.mpAccessTokenProd!
    if (!accessToken) {
      console.error('MP_ACCESS_TOKEN not configured');
    }
    const mpClient = new MercadoPagoConfig({ accessToken });
    this.client = new Preference(mpClient);
    this.paymentClient = new Payment(mpClient);
  }
  async createPreference(userId: string, data: MercadoPagoPayment) {
    const pkg = await this.paymentRepository.Package(data.id);
    if (!pkg) {
      throw new Error('Paquete no encontrado');
    }
    const paymentData: PaymentInput = {
      userId: userId,
      credits: pkg.finalCredits,
      preferenceId: '',
      status: 'pending',
      amount: pkg.finalPrice,
      planId: pkg.id,
    };
    const savedPayment = await this.paymentRepository.save(paymentData);

    const item = {
      id: pkg.id,
      title: pkg.name,
      description: pkg.description,
      quantity: data.quantity,
      unit_price: pkg.finalPrice,
      credit: pkg.credits,
    };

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
          ], payment_methods: {
            excluded_payment_methods: [],
            installments: 1,
          },
          back_urls: {
            success: 'com.fflorescuba.appreservas://sucess',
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
    await this.paymentRepository.updatePreferenceId(
      savedPayment.id,
      response.id!,
    );

    return response;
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

      if (!externalPaymentId) return;
      // Idempotente: los reintentos del webhook no vuelven a acreditar.
      await this.paymentRepository.approveAndCredit(
        externalPaymentId,
        String(payment.id),
        quantity,
      );
    }

    if (status === 'rejected' && externalPaymentId) {
      // Un rechazo tardío de un intento anterior no puede deshacer una compra
      // aprobada (si lo hiciera, el siguiente reintento volvería a acreditar).
      await this.paymentRepository.markRejectedUnlessApproved(externalPaymentId);
    }
  }
}
