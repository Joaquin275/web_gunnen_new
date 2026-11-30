"use client";

import { useState } from "react";

type Kind = "criticas" | "reconocimientos";

type RecordData = {
  id: string;
  slug: string;
  isPublished: boolean;
  sortOrder: number;
  authorName?: string;
  authorRole?: string | null;
  quote?: string;
  publication?: string;
  portraitImage?: string | null;
  externalUrl?: string | null;
  publishedAt?: string;
  title?: string;
  organization?: string;
  description?: string | null;
  image?: string | null;
  awardedAt?: string;
};

const today = () => new Date().toISOString().slice(0, 10);

function blank(kind: Kind) {
  return kind === "criticas"
    ? {
        id: "", slug: "", authorName: "", authorRole: "", quote: "",
        publication: "", portraitImage: "", externalUrl: "",
        publishedAt: today(), isPublished: true, sortOrder: 0,
      }
    : {
        id: "", slug: "", title: "", organization: "", description: "",
        image: "", externalUrl: "", awardedAt: today(),
        isPublished: true, sortOrder: 0,
      };
}

function dateOnly(value?: string) {
  return value ? value.slice(0, 10) : today();
}

export default function EditorialCrud({
  kind,
  initialRows,
}: {
  kind: Kind;
  initialRows: RecordData[];
}) {
  const isReview = kind === "criticas";
  const [rows, setRows] = useState(initialRows);
  const [form, setForm] = useState<any>(blank(kind));
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const title = isReview ? "Crítica gastronómica" : "Premios & reconocimientos";
  const endpoint = `/api/admin/${kind}`;

  const edit = (row: RecordData) => {
    setForm({
      ...row,
      publishedAt: dateOnly(row.publishedAt),
      awardedAt: dateOnly(row.awardedAt),
      authorRole: row.authorRole || "",
      portraitImage: row.portraitImage || "",
      externalUrl: row.externalUrl || "",
      description: row.description || "",
      image: row.image || "",
    });
    setEditing(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const reset = () => {
    setForm(blank(kind));
    setEditing(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const url = editing ? `${endpoint}/${form.id}` : endpoint;
    const res = await fetch(url, {
      method: editing ? "PATCH" : "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(data.error || "No se pudo guardar");
      setSaving(false);
      return;
    }

    const refreshed = await fetch(endpoint, { credentials: "include" }).then((r) => r.json());
    setRows(refreshed);
    reset();
    setSaving(false);
  };

  const remove = async (row: RecordData) => {
    const label = isReview ? row.authorName : row.title;
    if (!confirm(`¿Eliminar “${label}”?`)) return;
    const res = await fetch(`${endpoint}/${row.id}`, { method: "DELETE", credentials: "include" });
    if (res.ok) setRows((current) => current.filter((item) => item.id !== row.id));
    else alert("No se pudo eliminar");
  };

  const field = "w-full border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:border-primary";

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-3xl font-serif font-light">{title}</h1>
        <p className="text-sm text-gray-500 mt-1">
          Gestiona el contenido que se muestra en la web pública.
        </p>
      </div>

      <form onSubmit={submit} className="bg-white border border-gray-200 p-6 space-y-5">
        <h2 className="font-serif font-light text-xl">
          {editing ? "Editar" : "Añadir"} {isReview ? "crítica" : "reconocimiento"}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {isReview ? (
            <>
              <label className="text-xs text-gray-500">
                Autor/a *
                <input required className={`${field} mt-1`} value={form.authorName}
                  onChange={(e) => setForm({ ...form, authorName: e.target.value })} />
              </label>
              <label className="text-xs text-gray-500">
                Cargo / especialidad
                <input className={`${field} mt-1`} value={form.authorRole}
                  onChange={(e) => setForm({ ...form, authorRole: e.target.value })} />
              </label>
              <label className="text-xs text-gray-500">
                Medio *
                <input required className={`${field} mt-1`} value={form.publication}
                  onChange={(e) => setForm({ ...form, publication: e.target.value })} />
              </label>
              <label className="text-xs text-gray-500">
                Fecha *
                <input required type="date" className={`${field} mt-1`} value={form.publishedAt}
                  onChange={(e) => setForm({ ...form, publishedAt: e.target.value })} />
              </label>
              <label className="text-xs text-gray-500 md:col-span-2">
                Cita destacada *
                <textarea required rows={3} className={`${field} mt-1 resize-none`} value={form.quote}
                  onChange={(e) => setForm({ ...form, quote: e.target.value })} />
              </label>
              <label className="text-xs text-gray-500">
                Imagen / retrato (URL o /images/...)
                <input className={`${field} mt-1`} value={form.portraitImage}
                  onChange={(e) => setForm({ ...form, portraitImage: e.target.value })} />
              </label>
              <label className="text-xs text-gray-500">
                Enlace a la crítica original *
                <input required type="url" className={`${field} mt-1`} value={form.externalUrl}
                  onChange={(e) => setForm({ ...form, externalUrl: e.target.value })} />
              </label>
            </>
          ) : (
            <>
              <label className="text-xs text-gray-500">
                Premio / reconocimiento *
                <input required className={`${field} mt-1`} value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </label>
              <label className="text-xs text-gray-500">
                Entidad *
                <input required className={`${field} mt-1`} value={form.organization}
                  onChange={(e) => setForm({ ...form, organization: e.target.value })} />
              </label>
              <label className="text-xs text-gray-500">
                Fecha *
                <input required type="date" className={`${field} mt-1`} value={form.awardedAt}
                  onChange={(e) => setForm({ ...form, awardedAt: e.target.value })} />
              </label>
              <label className="text-xs text-gray-500">
                Imagen / logo (URL o /images/...)
                <input className={`${field} mt-1`} value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })} />
              </label>
              <label className="text-xs text-gray-500 md:col-span-2">
                Descripción
                <textarea rows={3} className={`${field} mt-1 resize-none`} value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </label>
              <label className="text-xs text-gray-500 md:col-span-2">
                Enlace oficial
                <input type="url" className={`${field} mt-1`} value={form.externalUrl}
                  onChange={(e) => setForm({ ...form, externalUrl: e.target.value })} />
              </label>
            </>
          )}

          <label className="text-xs text-gray-500">
            Slug (URL)
            <input className={`${field} mt-1 font-mono`} value={form.slug}
              placeholder="Se genera automáticamente"
              onChange={(e) => setForm({ ...form, slug: e.target.value })} />
          </label>
          <label className="text-xs text-gray-500">
            Orden
            <input type="number" className={`${field} mt-1`} value={form.sortOrder}
              onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} />
          </label>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.isPublished}
            onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} />
          Publicado
        </label>

        <div className="flex gap-3">
          <button disabled={saving} className="btn-primary disabled:opacity-50">
            {saving ? "Guardando..." : editing ? "Guardar cambios" : "Crear"}
          </button>
          {editing && <button type="button" onClick={reset} className="btn-secondary">Cancelar</button>}
        </div>
      </form>

      <div className="bg-white border border-gray-200 divide-y divide-gray-100">
        {rows.length === 0 ? (
          <p className="p-10 text-center text-gray-400">Todavía no hay contenido.</p>
        ) : rows.map((row) => (
          <div key={row.id} className="p-5 flex items-start justify-between gap-5">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-medium">{isReview ? row.authorName : row.title}</p>
                <span className={`text-[10px] uppercase px-2 py-0.5 ${row.isPublished ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                  {row.isPublished ? "Publicado" : "Borrador"}
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-1">
                {isReview ? `${row.publication} · “${row.quote}”` : `${row.organization} · ${dateOnly(row.awardedAt)}`}
              </p>
            </div>
            <div className="flex gap-3 shrink-0">
              <button onClick={() => edit(row)} className="text-xs uppercase tracking-wider text-gray-500 hover:text-primary">
                Editar
              </button>
              <button onClick={() => remove(row)} className="text-xs uppercase tracking-wider text-red-400 hover:text-red-600">
                Eliminar
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
