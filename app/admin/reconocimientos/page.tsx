import { prisma } from "@/lib/prisma";
import EditorialCrud from "@/components/admin/EditorialCrud";

export const dynamic = "force-dynamic";

export default async function AdminReconocimientosPage() {
  const rows = await prisma.recognition.findMany({
    orderBy: [{ sortOrder: "asc" }, { awardedAt: "desc" }],
  });

  const serialized = rows.map((row) => ({
    ...row,
    awardedAt: row.awardedAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));

  return <EditorialCrud kind="reconocimientos" initialRows={serialized} />;
}
