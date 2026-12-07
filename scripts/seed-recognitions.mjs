import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const rows = [
  {
    slug: "michelin-seleccionado-2026",
    title: "Seleccionado por la Guía MICHELIN",
    organization: "Guía MICHELIN",
    description:
      "Gunnen forma parte de la selección de restaurantes de la Guía MICHELIN, un reconocimiento al trabajo del equipo y a nuestra forma de entender la cocina.",
    image: "/images/logo/michelin-seleccionado-2027.png",
    awardedAt: new Date("2027-01-01T00:00:00.000Z"),
    sortOrder: 1,
  },
  {
    slug: "un-sol-guia-repsol-2026",
    title: "1 Sol Guía Repsol 2026",
    organization: "Guía Repsol",
    description:
      "Un Sol Guía Repsol que reconoce una cocina personal, vinculada al territorio, al producto y a la experiencia compartida.",
    image: "/images/logo/sol-guia-repsol-2026-positivo.png",
    awardedAt: new Date("2026-01-01T00:00:00.000Z"),
    sortOrder: 2,
  },
];

for (const row of rows) {
  await prisma.recognition.upsert({
    where: { slug: row.slug },
    update: row,
    create: row,
  });
  console.log(`✓ ${row.title}`);
}

await prisma.$disconnect();
