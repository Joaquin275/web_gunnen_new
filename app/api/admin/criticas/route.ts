import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const rows = await prisma.gastronomicReview.findMany({
    orderBy: [{ sortOrder: "asc" }, { publishedAt: "desc" }],
  });
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  try {
    const body = await req.json();
    if (!body.authorName?.trim() || !body.quote?.trim() || !body.publication?.trim() || !body.externalUrl?.trim()) {
      return NextResponse.json({ error: "Autor, cita, medio y enlace son obligatorios" }, { status: 400 });
    }

    const slug = (body.slug || body.authorName)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const row = await prisma.gastronomicReview.create({
      data: {
        slug,
        authorName: body.authorName.trim(),
        authorRole: body.authorRole?.trim() || null,
        quote: body.quote.trim(),
        publication: body.publication.trim(),
        portraitImage: body.portraitImage?.trim() || null,
        externalUrl: body.externalUrl.trim(),
        publishedAt: new Date(`${body.publishedAt}T00:00:00.000Z`),
        isPublished: body.isPublished !== false,
        sortOrder: Number(body.sortOrder) || 0,
      },
    });

    revalidatePath("/critica-gastronomica");
    revalidatePath("/");
    return NextResponse.json(row, { status: 201 });
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "Ya existe una crítica con ese slug" }, { status: 409 });
    }
    console.error("[CRITICAS POST]", error);
    return NextResponse.json({ error: "No se pudo crear la crítica" }, { status: 500 });
  }
}
