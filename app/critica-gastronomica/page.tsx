import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Crítica gastronómica",
  description: "Críticas y miradas de referentes gastronómicos sobre Gunnen, restaurante en A Coruña.",
  alternates: { canonical: "https://www.gunnen.es/critica-gastronomica" },
  openGraph: {
    url: "https://www.gunnen.es/critica-gastronomica",
    title: "Crítica gastronómica | Gunnen",
    description: "Autores y medios gastronómicos escriben sobre la cocina de Gunnen.",
  },
};

function imageSrc(src: string) {
  return src.startsWith("http") ? `/api/image-proxy?url=${encodeURIComponent(src)}` : src;
}

export default async function GastronomicCriticismPage() {
  const reviews = await prisma.gastronomicReview.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { publishedAt: "desc" }],
  });

  return (
    <main className="min-h-screen bg-[#f5f0e7] pt-32 sm:pt-40">
      <section className="px-6 pb-14 text-center">
        <p className="text-[11px] tracking-[0.32em] uppercase text-primary/60 mb-4">
          Miradas sobre Gunnen
        </p>
        <h1 className="font-serif font-light text-4xl sm:text-6xl text-[#173c32]">
          Crítica gastronómica
        </h1>
        <p className="max-w-2xl mx-auto mt-5 text-gray-600 leading-relaxed">
          Una selección de voces, autores y medios que han contado nuestra cocina desde su propia mirada.
        </p>
      </section>

      <section className="px-5 sm:px-8 pb-24">
        <div className="max-w-7xl mx-auto">
          {reviews.length === 0 ? (
            <p className="text-center text-gray-400 py-20">
              Próximamente publicaremos las primeras críticas.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 lg:gap-8">
              {reviews.map((review) => (
                <article
                  key={review.id}
                  className="bg-[#fbf8f2] border border-[#173c32]/10 px-7 pt-7 pb-9 text-center flex flex-col min-h-[620px]"
                >
                  <div className="h-72 flex items-center justify-center mb-5 overflow-hidden">
                    {review.portraitImage ? (
                      <img
                        src={imageSrc(review.portraitImage)}
                        alt={review.authorName}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div className="w-44 h-44 rounded-full border border-[#173c32]/20 flex items-center justify-center text-5xl font-serif text-[#173c32]/40">
                        {review.authorName.charAt(0)}
                      </div>
                    )}
                  </div>

                  <h2 className="font-serif text-3xl sm:text-4xl font-light text-[#173c32]">
                    {review.authorName}
                  </h2>
                  {review.authorRole && (
                    <p className="text-[10px] tracking-[0.2em] uppercase text-[#173c32]/50 mt-2">
                      {review.authorRole}
                    </p>
                  )}

                  <blockquote className="font-serif italic text-2xl sm:text-3xl leading-tight text-[#173c32] mt-7 mb-7">
                    «{review.quote.replace(/^«|»$/g, "")}»
                  </blockquote>

                  <div className="mt-auto">
                    <p className="font-serif text-lg text-[#173c32]/85">
                      {review.publication}
                      <span className="mx-2">·</span>
                      {review.publishedAt.toLocaleDateString("es-ES", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        timeZone: "UTC",
                      })}
                    </p>
                    <a
                      href={review.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block mt-7 font-serif text-xl text-[#173c32] border-b border-[#173c32] pb-1 hover:opacity-60 transition-opacity"
                    >
                      Leer la crítica ↗
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
