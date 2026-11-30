import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import CancelButton from "./CancelButton";
import CaptureButton from "./CaptureButton";
import VoidButton from "./VoidButton";
import RefundButton from "./RefundButton";
import MarkExpiredButton from "./MarkExpiredButton";
import EditReservationForm from "./EditReservationForm";
import { getPreauthAgeInfo } from "@/lib/preauth";
import { getMenuBase } from "@/lib/menus";
import { expirePendingReservations } from "@/lib/pending-reservations";

export default async function ReservationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await expirePendingReservations();

  const r = await prisma.reservation.findUnique({
    where: { id },
    include: { giftCard: true },
  });
  if (!r) notFound();

  const statusMap: Record<string, { label: string; cls: string }> = {
    CONFIRMED: { label: "Confirmada", cls: "bg-green-100 text-green-700" },
    CANCELLED: { label: "Cancelada", cls: "bg-red-100 text-red-700" },
    FAILED: { label: "Fallida", cls: "bg-red-100 text-red-700" },
    PENDING_PAYMENT: { label: "Pendiente de pago", cls: "bg-amber-100 text-amber-700" },
  };
  const redsysStatusMap: Record<string, { label: string; cls: string }> = {
    NONE: { label: "Sin pago Redsys", cls: "bg-gray-100 text-gray-500" },
    PENDING: { label: "Enviado al TPV", cls: "bg-yellow-100 text-yellow-700" },
    PREAUTHORIZED: { label: "Retenido (30%)", cls: "bg-blue-100 text-blue-700" },
    CAPTURED: { label: "Cobrado", cls: "bg-green-100 text-green-700" },
    REJECTED: { label: "Rechazado", cls: "bg-red-100 text-red-700" },
    REFUNDED: { label: "Liberado", cls: "bg-gray-100 text-gray-500" },
    GIFT_CARD: { label: "Bono regalo", cls: "bg-purple-100 text-purple-700" },
    PREAUTH_EXPIRED: { label: "Retención caducada", cls: "bg-orange-100 text-orange-700" },
  };

  const { label, cls } = statusMap[r.status] ?? { label: r.status, cls: "bg-gray-100 text-gray-700" };
  const redsysStatusKey = (r.redsysStatus as string) || "NONE";
  const redsysStatusInfo = redsysStatusMap[redsysStatusKey] ?? { label: redsysStatusKey, cls: "bg-gray-100 text-gray-700" };

  // Plazo de caducidad: 7 días antes de agosto 2026, 30 días a partir de agosto
  const confirmedAt = r.confirmedAt;
  const preauth = confirmedAt && redsysStatusKey === "PREAUTHORIZED"
    ? getPreauthAgeInfo(confirmedAt)
    : null;
  const preauthExpired = !!preauth?.expired;
  const preauthAgeDays = preauth?.days ?? (confirmedAt
    ? Math.floor((Date.now() - new Date(confirmedAt).getTime()) / (24 * 60 * 60 * 1000))
    : null);
  const expiryDays = preauth?.expiryDays ?? 30;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-4 flex-wrap">
        <Link href="/admin/reservations" className="text-xs tracking-wider uppercase text-gray-400 hover:text-primary">
          ← Volver
        </Link>
        <span className={`text-xs px-2 py-1 tracking-wider uppercase ${cls}`}>{label}</span>
        <span className={`text-xs px-2 py-1 tracking-wider uppercase ${redsysStatusInfo.cls}`}>
          Redsys: {redsysStatusInfo.label}
        </span>
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-3xl font-serif font-light">Reserva #{r.id.slice(-6).toUpperCase()}</h1>
        {!["CANCELLED", "FAILED"].includes(r.status) && (
          <EditReservationForm
            id={id}
            initial={{
              firstName: r.firstName,
              lastName: r.lastName,
              email: r.email,
              phone: r.phone,
              reservationDate: r.reservationDate.toISOString().slice(0, 10),
              reservationTime: r.reservationTime,
              numberOfPeople: r.numberOfPeople,
              menuId: r.menuId || getMenuBase(r.menuName) || "tempo",
              harmonyNone: r.harmonyNone,
              harmonyVino: r.harmonyVino,
              harmonyNolo: r.harmonyNolo,
              allergens: r.allergens,
              allergenNotes: r.allergenNotes || "",
              observations: r.observations || "",
              depositAmount: Number(r.depositAmount),
            }}
            giftCard={r.giftCard ? {
              amount: Number(r.giftCard.amount),
              numberOfPeople: r.giftCard.numberOfPeople,
              menuId: r.giftCard.menuId,
              menuName: r.giftCard.menuName,
            } : null}
          />
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Cliente */}
        <div className="bg-white border border-gray-200 p-6 space-y-3">
          <h2 className="text-xs tracking-wider uppercase text-gray-500 mb-4">Cliente</h2>
          <div>
            <p className="text-xs text-gray-400">Nombre</p>
            <p className="font-medium">{r.firstName} {r.lastName}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Email</p>
            <p>{r.email}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Teléfono</p>
            <p>{r.phone}</p>
          </div>
        </div>

        {/* Reserva */}
        <div className="bg-white border border-gray-200 p-6 space-y-3">
          <h2 className="text-xs tracking-wider uppercase text-gray-500 mb-4">Detalles</h2>
          <div>
            <p className="text-xs text-gray-400">Fecha y hora</p>
            <p className="font-medium">
              {new Date(r.reservationDate).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" })} · {r.reservationTime}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Personas</p>
            <p>{r.numberOfPeople}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Menú</p>
            <p>{r.menuName || "—"} {r.menuPrice ? `· ${r.menuPrice}€ base/persona` : ""}</p>
          </div>
          {(r.harmonyVino > 0 || r.harmonyNolo > 0) && (
            <div>
              <p className="text-xs text-gray-400">Armonía</p>
              <p className="text-sm">
                {[
                  r.harmonyNone > 0 ? `Solo menú: ${r.harmonyNone}` : null,
                  r.harmonyVino > 0 ? `Vino: ${r.harmonyVino}` : null,
                  r.harmonyNolo > 0 ? `No/Low: ${r.harmonyNolo}` : null,
                ].filter(Boolean).join(" · ")}
              </p>
            </div>
          )}
          <div>
            <p className="text-xs text-gray-400">Total estimado</p>
            <p className="font-medium">{Number(r.estimatedTotal).toFixed(2)}€</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Retención Redsys (30%)</p>
            <p className="font-medium text-blue-700">{Number(r.depositAmount).toFixed(2)}€</p>
          </div>
          {r.giftCard && (
            <div>
              <p className="text-xs text-gray-400">Bono aplicado</p>
              <p className="text-sm">{r.giftCard.code} · {Number(r.giftCard.amount).toFixed(2)}€ · {r.giftCard.menuName || "—"}</p>
            </div>
          )}
        </div>

        {/* Info Redsys */}
        {r.redsysOrder && (
          <div className="bg-white border border-gray-200 p-6 space-y-3 md:col-span-2">
            <h2 className="text-xs tracking-wider uppercase text-gray-500 mb-4">TPV Virtual Redsys</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-xs text-gray-400">Ds_Order</p>
                <p className="font-mono font-medium">{r.redsysOrder}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Estado TPV</p>
                <p className={`font-medium ${redsysStatusInfo.cls} inline-block px-2 py-0.5 text-xs`}>
                  {redsysStatusInfo.label}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Código autorización</p>
                <p className="font-mono">{r.redsysAuthCode || "—"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Ds_Response</p>
                <p className="font-mono">{r.redsysResponse || "—"}</p>
              </div>
            </div>
            {r.redsysCapturedAt && (
              <div>
                <p className="text-xs text-gray-400">Capturado el</p>
                <p>{r.redsysCapturedAt.toLocaleString("es-ES")}</p>
              </div>
            )}
          </div>
        )}

        {/* Alérgenos y observaciones */}
        <div className="bg-white border border-gray-200 p-6 space-y-3 md:col-span-2">
          <h2 className="text-xs tracking-wider uppercase text-gray-500 mb-4">Notas</h2>
          <div>
            <p className="text-xs text-gray-400">Alérgenos declarados</p>
            <p>{r.allergens.length > 0 ? r.allergens.join(", ") : "Ninguno"}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Observaciones</p>
            <p>{r.observations || "—"}</p>
          </div>
        </div>
      </div>

      {/* ── Acciones Redsys ──────────────────────────────────────── */}

      {/* Aviso: preautorización próxima a caducar */}
      {redsysStatusKey === "PREAUTHORIZED" && preauth?.warn && (
        <div className="bg-amber-50 border border-amber-300 p-5">
          <p className="font-semibold text-amber-900 mb-2">
            ⏳ Retención próxima a caducar — {preauthAgeDays} de {expiryDays} días
          </p>
          <p className="text-sm text-amber-800">
            Quedan <strong>{expiryDays - (preauthAgeDays ?? 0)} días</strong> para cobrar o liberar esta preautorización.
            A partir del día {expiryDays} Redsys ya no podrá operarla.
          </p>
        </div>
      )}

      {/* Aviso: preautorización caducada */}
      {redsysStatusKey === "PREAUTHORIZED" && preauthExpired && (
        <div className="bg-orange-50 border-2 border-orange-400 p-5">
          <p className="font-semibold text-orange-900 mb-2">
            ⚠️ Preautorización caducada — {preauthAgeDays} días desde la retención
          </p>
          <p className="text-sm text-orange-800 mb-3">
            Las retenciones Redsys de esta reserva caducan a los <strong>{expiryDays} días</strong>. Esta preautorización fue creada hace <strong>{preauthAgeDays} días</strong>, por lo que Redsys ya no puede procesarla y devolverá el código <strong>9999</strong>.
          </p>
          <p className="text-sm text-orange-800 mb-4">
            La retención habrá quedado <strong>liberada automáticamente por el banco</strong> del cliente tras esos {expiryDays} días. No es necesario ninguna acción adicional — el cliente no ha sido cobrado.
          </p>
          <p className="text-sm text-orange-700">
            Puedes marcar esta reserva como &ldquo;Retención caducada&rdquo; para reflejar su estado real en el panel.
          </p>
          <div className="mt-4">
            <MarkExpiredButton id={id} expiryDays={expiryDays} />
          </div>
        </div>
      )}

      {/* Type 2: Cobrar garantía — preautorización activa, cliente no se presentó */}
      {redsysStatusKey === "PREAUTHORIZED" && !preauthExpired && Number(r.depositAmount) > 0 && (
        <div className="bg-amber-50 border border-amber-300 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-medium text-amber-900">
              Cobrar garantía · Type 2 (no-show / cancelación tardía)
            </p>
            <p className="text-sm text-amber-800">
              Confirma la preautorización y cobra el 30% retenido ({Number(r.depositAmount).toFixed(2)}€).
              Úsalo <strong>solo</strong> si el cliente no se presentó o canceló fuera de plazo.
            </p>
          </div>
          <CaptureButton id={id} />
        </div>
      )}

      {/* Type 9: Liberar retención — preautorización activa, cliente se presentó o canceló en plazo */}
      {redsysStatusKey === "PREAUTHORIZED" && !preauthExpired && Number(r.depositAmount) > 0 && (
        <div className="bg-green-50 border border-green-300 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-medium text-green-900">
              Liberar retención · Type 9 (cliente presente / cancelación en plazo)
            </p>
            <p className="text-sm text-green-800">
              Anula la preautorización y libera los {Number(r.depositAmount).toFixed(2)}€ retenidos sin cargo alguno al cliente.
            </p>
          </div>
          <VoidButton id={id} />
        </div>
      )}

      {/* Type 3: Devolver cobro — garantía ya cobrada, necesitas devolverla */}
      {redsysStatusKey === "CAPTURED" && Number(r.depositAmount) > 0 && (
        <div className="bg-blue-50 border border-blue-300 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-medium text-blue-900">
              Devolver cobro · Type 3 (devolución bancaria)
            </p>
            <p className="text-sm text-blue-800">
              Devuelve al cliente los {Number(r.depositAmount).toFixed(2)}€ cobrados previamente.
              Esta acción no se puede deshacer.
            </p>
          </div>
          <RefundButton id={id} amount={Number(r.depositAmount)} />
        </div>
      )}

      {/* Acción: cancelar reserva */}
      {!["CANCELLED", "FAILED"].includes(r.status) && (
        <div className="bg-red-50 border border-red-200 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-medium text-red-800">Cancelar reserva</p>
            <p className="text-sm text-red-600">La reserva quedará marcada como cancelada</p>
          </div>
          <CancelButton id={id} />
        </div>
      )}
    </div>
  );
}
