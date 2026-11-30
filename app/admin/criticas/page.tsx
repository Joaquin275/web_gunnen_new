import { prisma } from "@/lib/prisma";
import EditorialCrud from "@/components/admin/EditorialCrud";

export const dynamic = "force-dynamic";

export default async function AdminCriticasPage() {
  const rows = await prisma.gastronomicReview.findMany({
    orderBy: [{ sortOrder: "asc" }, { publishedAt: "desc" }],
  });

  const serialized = rows.map((row) => ({
    ...row,
    publishedAt: row.publishedAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));

  return <EditorialCrud kind="criticas" initialRows={serialized} />;
}
