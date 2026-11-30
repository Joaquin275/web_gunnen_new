import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Premios y reconocimientos",
  description: "Premios, distinciones y reconocimientos recibidos por Gunnen en A Coruña.",
  alternates: { canonical: "https://www.gunnen.es/premios-reconocimientos" },
  openGraph: {
    url: "https://www.gunnen.es/premios-reconocimientos",
    title: "Premios y reconocimientos | Gunnen",
    description: "Distinciones que reconocen el trabajo y la cocina de Gunnen.",
  },
};

function imageSrc(src: string) {
  return src.startsWith("http") ? `/api/image-proxy?url=${encodeURIComponent(src)}` : src;
}

export default async function RecognitionsPage() {
  const rows = await prisma.recognition.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { awardedAt: "desc" }],
  });

  return (
    <main className="min-h-screen bg-[#111411] text-white pt-32 sm:pt-40">
      <section className="px-6 pb-16 text-center">
        <p className="text-[11px] tracking-[0.32em] uppercase text-[#c9a96e] mb-4">
          Trayectoria
        </p>
        <h1 className="font-serif font-light text-4xl sm:text-6xl">
          Premios & reconocimientos
        </h1>
        <p className="max-w-2xl mx-auto mt-5 text-white/55 leading-relaxed">
          Distinciones que celebran un trabajo colectivo: el equipo, los productores y quienes se sientan a nuestra mesa.
        </p>
      </section>

      <section className="px-5 sm:px-8 pb-28">
        <div className="max-w-6xl mx-auto">
          {rows.length === 0 ? (
            <p className="text-center text-white/35 py-20">Próximamente.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-white/10 border border-white/10">
              {rows.map((row) => {
                const content = (
                  <article className="group bg-[#111411] p-8 sm:p-12 min-h-[430px] flex flex-col hover:bg-[#171b17] transition-colors">
                    <div className="h-48 flex items-center justify-center mb-8">
                      {row.image ? (
                        <img
                          src={imageSrc(row.image)}
                          alt={row.title}
                          className="max-h-full max-w-[85%] object-contain"
                        />
                      ) : (
                        <span className="text-6xl font-serif text-[#c9a96e]/40">
                          {row.awardedAt.getUTCFullYear()}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] tracking-[0.25em] uppercase text-[#c9a96e]">
                      {row.organization} · {row.awardedAt.getUTCFullYear()}
                    </p>
                    <h2 className="font-serif text-3xl sm:text-4xl font-light mt-3">
                      {row.title}
                    </h2>
                    {row.description && (
                      <p className="text-white/55 leading-relaxed mt-5">{row.description}</p>
                    )}
                    {row.externalUrl && (
                      <span className="mt-auto pt-8 text-xs tracking-[0.18em] uppercase text-white/45 group-hover:text-white transition-colors">
                        Saber más ↗
                      </span>
                    )}
                  </article>
                );

                return row.externalUrl ? (
                  <a key={row.id} href={row.externalUrl} target="_blank" rel="noopener noreferrer">
                    {content}
                  </a>
                ) : <div key={row.id}>{content}</div>;
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
