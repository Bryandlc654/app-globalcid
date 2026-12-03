
import { Injectable } from '@nestjs/common';
import { Decimal } from '@prisma/client/runtime/client';
import { prisma } from 'src/lib/prisma';

export interface PaymentInput {
    userId: string;
    credits: number;
    amount: number;
    status: 'pending' | 'approved' | 'failed';
    createdAt?: Date;
    planId?: string | null;
    preferenceId: string;
}

@Injectable()
export class PrismaPaymentsRepository {

    async getId(accountId: string) {
        const account = await prisma.user.findFirst({
            where: { id: accountId }
        })
        const paymentId = await prisma.payment.findFirst({
            where: { userId: account?.id }
        })
        return paymentId
    }
    async save(payment: PaymentInput) {
        const user = await prisma.user.findUnique({
            where: { account_id: payment.userId },
        });

        if (!user) {
            throw new Error(`User with id ${payment.userId} not found`);
        }

        return prisma.payment.create({
            data: {
                credits: payment.credits,
                amount: payment.amount,
                status: payment.status,
                createdAt: payment.createdAt ?? new Date(),
                planId: payment.planId ?? null,
                preferenceId: payment.preferenceId,
                userId: user.id,
            },
        });
    }
    async updatePreferenceId(savedPaymentId: string, responseId: string) {
        return await prisma.payment.update({
            where: { id: savedPaymentId },
            data: {
                preferenceId: responseId
            }
        })
    }
    async updateStatus(id: string, status: string) {
        return prisma.payment.update({
            where: { id },
            data: { status },
        });
    }

    async markRejectedUnlessApproved(id: string) {
        return prisma.payment.updateMany({
            where: { id, status: { not: 'approved' } },
            data: { status: 'rejected' },
        });
    }

    /**
     * Marca la compra como aprobada y acredita los créditos UNA sola vez.
     *
     * Mercado Pago reintenta los webhooks y puede enviar varios a la vez: el
     * cambio de estado es condicional (status <> 'approved') y va en la misma
     * transacción que el incremento, así que solo la primera notificación
     * acredita. mpPaymentId es único: un pago de MP no sirve para dos compras.
     */
    async approveAndCredit(id: string, mpPaymentId: string, paidAmount: Decimal) {
        return prisma.$transaction(async (tx) => {
            const purchase = await tx.payment.findUnique({ where: { id } });
            if (!purchase) return { credited: false, reason: 'not_found' as const };

            const approved = await tx.payment.updateMany({
                where: { id, status: { not: 'approved' } },
                data: { status: 'approved', mpPaymentId },
            });
            if (approved.count !== 1) {
                return { credited: false, reason: 'already_approved' as const };
            }

            await tx.credit.update({
                where: { userId: purchase.userId },
                data: {
                    credits: { increment: purchase.credits },
                    amount: { increment: paidAmount },
                },
            });
            return { credited: true, credits: purchase.credits };
        });
    }

    async Package(packageId: string): Promise<any> {
        const now = new Date();

        const pkg = await prisma.creditPlan.findUnique({
            where: { id: packageId },
            select: {
                id: true,
                name: true,
                description: true,
                credits: true,
                price: true,
                offers: {
                    select: {
                        id: true,
                        title: true,
                        description: true,
                        bonusCredits: true,
                        discountPct: true,
                        validFrom: true,
                        validTo: true,
                    },
                },
            },
        });

        if (!pkg) return null; // Manejar caso de paquete no encontrado

        const basePrice = Number(pkg.price);
        const baseCredits = pkg.credits;

        const activeOffer = pkg.offers.find((offer) => {
            return (
                (!offer.validFrom || new Date(offer.validFrom) <= now) &&
                (!offer.validTo || new Date(offer.validTo) >= now)
            );
        });

        let finalPrice = basePrice;
        let finalCredits = baseCredits;
        let offerType: 'bonus' | 'discount' | 'mixed' | null = null;

        if (activeOffer) {
            const hasDiscount = !!activeOffer.discountPct;
            const hasBonus = !!activeOffer.bonusCredits;

            if (hasDiscount) {
                finalPrice = +(basePrice * (1 - activeOffer.discountPct / 100)).toFixed(
                    2,
                );
            }
            if (hasBonus) {
                finalCredits += activeOffer.bonusCredits;
            }

            if (hasDiscount && hasBonus) {
                offerType = 'mixed';
            } else if (hasDiscount) {
                offerType = 'discount';
            } else if (hasBonus) {
                offerType = 'bonus';
            }
        }

        return {
            id: pkg.id,
            name: pkg.name,
            description: pkg.description,
            baseCredits,
            basePrice,
            finalCredits,
            finalPrice,
            hasOffer: !!activeOffer,
            offerId: activeOffer?.id || null,
            offerType,
            activeOffer: activeOffer || null,
        };
    }


}
