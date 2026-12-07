/**
 * POST /api/reservations/free
 * Crea una reserva confirmada directamente cuando un bono regalo cubre el 100%.
 * No requiere paso por Redsys.
 */

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notifyReservationConfirmed } from "@/lib/email";
import { calcOrderTotal, getMenuById, defaultHarmony, isHarmonyValid } from "@/lib/menus";
import { getEnabledMenuIdsForDate } from "@/lib/schedule";

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const {
      date, time, firstName, lastName, email, phone,
      numberOfPeople, observations, allergens, allergenNotes,
      menuId, menuName, menuPrice,
      harmonyNone, harmonyVino, harmonyNolo,
      estimatedTotal, giftCardId, giftCardDiscount,
    } = data;

    if (!date || !time || !firstName || !lastName || !email || !phone) {
      return NextResponse.json({ error: "Faltan datos obligatorios" }, { status: 400 });
    }
    if (!giftCardId) {
      return NextResponse.json({ error: "Se requiere un bono regalo válido" }, { status: 400 });
    }

    const giftCard = await prisma.giftCard.findUnique({ where: { id: giftCardId } });
    if (!giftCard || giftCard.status !== "ACTIVE") {
      return NextResponse.json({ error: "El bono regalo no está disponible" }, { status: 400 });
    }
    if (new Date() > giftCard.expiresAt) {
      return NextResponse.json({ error: "El bono regalo ha caducado" }, { status: 400 });
    }

    const people = numberOfPeople || 2;
    const menu = getMenuById(menuId);
    if (menu) {
      const enabledMenus = await getEnabledMenuIdsForDate(date);
      if (!enabledMenus.includes(menu.id)) {
        return NextResponse.json(
          { error: `El ${menu.displayName} no está disponible el día seleccionado. Elige otro menú u otra fecha.` },
          { status: 400 }
        );
      }
    }
    const harmony = {
      none: Number(harmonyNone ?? people),
      vino: Number(harmonyVino ?? 0),
      nolo: Number(harmonyNolo ?? 0),
    };
    if (!isHarmonyValid(people, harmony)) {
      Object.assign(harmony, defaultHarmony(people));
    }

    const total = menu
      ? calcOrderTotal(menu.id, people, harmony)
      : Number(estimatedTotal) || Number(menuPrice) * people;
    const discount = Number(giftCardDiscount) || 0;
    const remaining = Math.max(0, Number(giftCard.remainingAmount) - discount);

    const reservation = await prisma.reservation.create({
      data: {
        reservationDate: new Date(date + "T00:00:00"),
        reservationTime: time,
        firstName,
        lastName,
        email,
        phone,
        numberOfPeople: people,
        observations: observations || "",
        allergens: allergens || [],
        allergenNotes: allergenNotes || "",
        estimatedTotal: total,
        depositAmount: 0,
        menuId: menu?.id || null,
        menuName: menuName || "",
        menuPrice: (menu?.basePrice ?? Number(menuPrice)) || 0,
        harmonyNone: harmony.none,
        harmonyVino: harmony.vino,
        harmonyNolo: harmony.nolo,
        status: "CONFIRMED",
        redsysOrder: "",
        redsysStatus: "GIFT_CARD",
        redsysAuthCode: "",
        redsysResponse: "",
        giftCardId,
      },
    });

    await prisma.giftCard.update({
      where: { id: giftCardId },
      data: {
        remainingAmount: remaining,
        status: remaining <= 0 ? "REDEEMED" : "ACTIVE",
        redeemedAt: remaining <= 0 ? new Date() : undefined,
      },
    });

    try {
      await notifyReservationConfirmed({
        firstName,
        lastName,
        email,
        reservationDate: new Date(date + "T00:00:00"),
        reservationTime: time,
        numberOfPeople: people,
        menuName: menuName || "",
        harmonyNone: harmony.none,
        harmonyVino: harmony.vino,
        harmonyNolo: harmony.nolo,
        estimatedTotal: total,
        depositAmount: 0,
        reservationId: reservation.id,
        allergens: allergens || [],
        allergenNotes: allergenNotes || "",
      });
    } catch (emailErr) {
      console.error("Error enviando emails de confirmación:", emailErr);
    }

    return NextResponse.json({ reservationId: reservation.id, status: "CONFIRMED" });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error creando reserva";
    console.error("Error en /api/reservations/free:", error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
