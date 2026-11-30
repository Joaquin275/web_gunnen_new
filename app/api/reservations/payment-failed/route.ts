import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Registra el retorno KO de Redsys.
 * Solo modifica intentos todavía pendientes para no alterar una confirmación
 * recibida previamente por la notificación servidor-a-servidor.
 */
export async function POST(request: Request) {
  try {
    const { reservationId } = await request.json();

    if (!reservationId || typeof reservationId !== "string") {
      return NextResponse.json({ error: "Reserva requerida" }, { status: 400 });
    }

    await prisma.reservation.updateMany({
      where: {
        id: reservationId,
        status: "PENDING_PAYMENT",
      },
      data: {
        status: "FAILED",
        redsysStatus: "REJECTED",
        redsysResponse: "PAYMENT_NOT_COMPLETED",
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[Payment Failed] Error:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el intento de pago" },
      { status: 500 }
    );
  }
}
