import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function authorize() {
  return getServerSession(authOptions);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await authorize())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const { id } = await params;

  try {
    const body = await req.json();
    const row = await prisma.gastronomicReview.update({
      where: { id },
      data: {
        slug: body.slug.trim(),
        authorName: body.authorName.trim(),
        authorRole: body.authorRole?.trim() || null,
        quote: body.quote.trim(),
        publication: body.publication.trim(),
        portraitImage: body.portraitImage?.trim() || null,
        externalUrl: body.externalUrl.trim(),
        publishedAt: new Date(`${body.publishedAt}T00:00:00.000Z`),
        isPublished: !!body.isPublished,
        sortOrder: Number(body.sortOrder) || 0,
      },
    });
    revalidatePath("/critica-gastronomica");
    revalidatePath("/");
    return NextResponse.json(row);
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "Ya existe una crítica con ese slug" }, { status: 409 });
    }
    return NextResponse.json({ error: "No se pudo actualizar la crítica" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await authorize())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const { id } = await params;
  await prisma.gastronomicReview.delete({ where: { id } });
  revalidatePath("/critica-gastronomica");
  revalidatePath("/");
  return NextResponse.json({ ok: true });
}
