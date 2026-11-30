import { prisma } from "@/lib/prisma";

export const PENDING_PAYMENT_TIMEOUT_MINUTES = 30;

/**
 * Marca como fallidos los intentos de pago que Redsys nunca llegó a resolver.
 * Es habitual que no exista notificación si el cliente cierra la pasarela.
 */
export async function expirePendingReservations() {
  const cutoff = new Date(
    Date.now() - PENDING_PAYMENT_TIMEOUT_MINUTES * 60 * 1000
  );

  return prisma.reservation.updateMany({
    where: {
      status: "PENDING_PAYMENT",
      redsysStatus: "PENDING",
      createdAt: { lt: cutoff },
    },
    data: {
      status: "FAILED",
      redsysStatus: "REJECTED",
      redsysResponse: "PAYMENT_TIMEOUT",
    },
  });
}
