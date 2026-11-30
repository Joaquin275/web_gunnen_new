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
    const row = await prisma.recognition.update({
      where: { id },
      data: {
        slug: body.slug.trim(),
        title: body.title.trim(),
        organization: body.organization.trim(),
        description: body.description?.trim() || null,
        image: body.image?.trim() || null,
        externalUrl: body.externalUrl?.trim() || null,
        awardedAt: new Date(`${body.awardedAt}T00:00:00.000Z`),
        isPublished: !!body.isPublished,
        sortOrder: Number(body.sortOrder) || 0,
      },
    });
    revalidatePath("/premios-reconocimientos");
    revalidatePath("/");
    return NextResponse.json(row);
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "Ya existe un reconocimiento con ese slug" }, { status: 409 });
    }
    return NextResponse.json({ error: "No se pudo actualizar el reconocimiento" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await authorize())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const { id } = await params;
  await prisma.recognition.delete({ where: { id } });
  revalidatePath("/premios-reconocimientos");
  revalidatePath("/");
  return NextResponse.json({ ok: true });
}
