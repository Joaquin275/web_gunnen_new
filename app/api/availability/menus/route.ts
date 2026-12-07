import { NextResponse } from "next/server";
import { getEnabledMenuIdsForDate } from "@/lib/schedule";

export const dynamic = "force-dynamic";

/** GET /api/availability/menus?date=YYYY-MM-DD → ids de menú reservables ese día */
export async function GET(request: Request) {
  const date = new URL(request.url).searchParams.get("date");
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Fecha requerida" }, { status: 400 });
  }

  try {
    const menus = await getEnabledMenuIdsForDate(date);
    return NextResponse.json({ menus });
  } catch (error) {
    console.error("Error cargando menús disponibles:", error);
    return NextResponse.json({ error: "Error cargando menús" }, { status: 500 });
  }
}
