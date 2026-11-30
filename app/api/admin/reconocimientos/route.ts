import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const rows = await prisma.recognition.findMany({
    orderBy: [{ sortOrder: "asc" }, { awardedAt: "desc" }],
  });
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  try {
    const body = await req.json();
    if (!body.title?.trim() || !body.organization?.trim() || !body.awardedAt) {
      return NextResponse.json({ error: "Título, entidad y fecha son obligatorios" }, { status: 400 });
    }

    const slug = (body.slug || body.title)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const row = await prisma.recognition.create({
      data: {
        slug,
        title: body.title.trim(),
        organization: body.organization.trim(),
        description: body.description?.trim() || null,
        image: body.image?.trim() || null,
        externalUrl: body.externalUrl?.trim() || null,
        awardedAt: new Date(`${body.awardedAt}T00:00:00.000Z`),
        isPublished: body.isPublished !== false,
        sortOrder: Number(body.sortOrder) || 0,
      },
    });

    revalidatePath("/premios-reconocimientos");
    revalidatePath("/");
    return NextResponse.json(row, { status: 201 });
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "Ya existe un reconocimiento con ese slug" }, { status: 409 });
    }
    console.error("[RECONOCIMIENTOS POST]", error);
    return NextResponse.json({ error: "No se pudo crear el reconocimiento" }, { status: 500 });
  }
}
