"use client";

import { useRef, useState, useTransition } from "react";
import { upload } from "@vercel/blob/client";
import { procesarRemitoConIA } from "../actions";

type Proveedor = { id: number; nombre: string };

type Estado = "idle" | "subiendo" | "procesando";

export function SubirRemitoForm({ providers }: { providers: Proveedor[] }) {
  const [providerId, setProviderId] = useState<number | "">(providers[0]?.id ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [estado, setEstado] = useState<Estado>("idle");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [dragOver, setDragOver] = useState(false);

  const fotoInputRef = useRef<HTMLInputElement>(null);
  const archivoInputRef = useRef<HTMLInputElement>(null);

  function elegirArchivo(f: File | null) {
    setError(null);
    if (!f) return;
    setFile(f);
    if (f.type.startsWith("image/")) {
      setPreview(URL.createObjectURL(f));
    } else {
      setPreview(null);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) elegirArchivo(f);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!providerId) {
      setError("Elegí un proveedor.");
      return;
    }
    if (!file) {
      setError("Sacá una foto o elegí el archivo del remito.");
      return;
    }

    startTransition(async () => {
      try {
        setEstado("subiendo");
        const blob = await upload(file.name, file, {
          access: "public",
          handleUploadUrl: "/api/remitos/upload",
        });

        setEstado("procesando");
        const res = await procesarRemitoConIA({
          providerId: Number(providerId),
          url: blob.url,
          contentType: file.type || "application/octet-stream",
        });

        if (res?.error) {
          setError(res.error);
          setEstado("idle");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Algo salió mal al subir el archivo.");
        setEstado("idle");
      }
    });
  }

  const ocupado = pending || estado !== "idle";

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl bg-white p-6 shadow-sm">
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">Proveedor</label>
        <select
          value={providerId}
          onChange={(e) => setProviderId(Number(e.target.value))}
          disabled={ocupado}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none disabled:opacity-60"
        >
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">
          Foto o PDF del remito
        </label>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-6 text-center transition ${
            dragOver ? "border-[#7B241C] bg-[#FBF6EE]" : "border-gray-300"
          }`}
        >
          {file ? (
            preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Vista previa del remito" className="max-h-56 rounded-lg object-contain" />
            ) : (
              <div className="flex items-center gap-2 rounded-lg bg-[#FBF6EE] px-4 py-3 text-sm text-gray-700">
                📄 {file.name}
              </div>
            )
          ) : (
            <>
              <span className="text-3xl">📎</span>
              <p className="text-sm text-gray-500">
                Arrastrá una foto o PDF acá, o usá los botones de abajo
              </p>
            </>
          )}

          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              disabled={ocupado}
              onClick={() => fotoInputRef.current?.click()}
              className="rounded-lg border border-[#7B241C] px-3 py-1.5 text-xs font-medium text-[#7B241C] hover:bg-[#FBF6EE] disabled:opacity-60"
            >
              📷 Sacar foto
            </button>
            <button
              type="button"
              disabled={ocupado}
              onClick={() => archivoInputRef.current?.click()}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-60"
            >
              🖼️ Elegir de la galería o PDF
            </button>
            {file && (
              <button
                type="button"
                disabled={ocupado}
                onClick={() => {
                  setFile(null);
                  setPreview(null);
                }}
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
              >
                Quitar
              </button>
            )}
          </div>

          <input
            ref={fotoInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => elegirArchivo(e.target.files?.[0] ?? null)}
          />
          <input
            ref={archivoInputRef}
            type="file"
            accept="image/*,application/pdf"
            className="hidden"
            onChange={(e) => elegirArchivo(e.target.files?.[0] ?? null)}
          />
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={ocupado}
        className="w-full rounded-lg bg-[#7B241C] py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
      >
        {estado === "subiendo" && "Subiendo archivo..."}
        {estado === "procesando" && "Leyendo el remito con IA... puede tardar unos segundos"}
        {estado === "idle" && "Subir y leer con IA"}
      </button>

      <p className="text-center text-xs text-gray-400">
        Después de leerlo vas a poder revisar y corregir todo antes de que se guarde.
      </p>
    </form>
  );
}
