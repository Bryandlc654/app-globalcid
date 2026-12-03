-- Id del pago de Mercado Pago en las compras de créditos (idempotencia del webhook).
ALTER TABLE "Payment" ADD COLUMN "mpPaymentId" TEXT;

CREATE UNIQUE INDEX "Payment_mpPaymentId_key" ON "Payment"("mpPaymentId");
