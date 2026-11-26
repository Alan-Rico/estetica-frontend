import { useState } from "react";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

export default function Reportes() {
  const hoy = new Date().toISOString().split("T")[0];
  const primerDiaMes = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split("T")[0];

  const [fechaInicio, setFechaInicio] = useState(primerDiaMes);
  const [fechaFin, setFechaFin] = useState(hoy);
  const [descargando, setDescargando] = useState<"excel" | "pdf" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const descargarReporte = async (formato: "excel" | "pdf") => {
    setError(null);

    if (!fechaInicio || !fechaFin) {
      setError("Selecciona la fecha de inicio y la fecha de fin.");
      return;
    }
    if (fechaInicio > fechaFin) {
      setError("La fecha de inicio no puede ser mayor que la fecha de fin.");
      return;
    }

    try {
      setDescargando(formato);
      const token = localStorage.getItem("token");
      const ruta = formato === "excel" ? "/api/v1/reportes/excel" : "/api/v1/reportes/pdf";
      const url = `${API_BASE_URL}${ruta}?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`;

      const respuesta = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (!respuesta.ok) {
        throw new Error("No se pudo generar o descargar el reporte.");
      }

      const blob = await respuesta.blob();
      const extension = formato === "excel" ? "xlsx" : "pdf";
      const enlace = document.createElement("a");
      const objectUrl = window.URL.createObjectURL(blob);

      enlace.href = objectUrl;
      enlace.download = `reporte-${fechaInicio}-a-${fechaFin}.${extension}`;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      window.URL.revokeObjectURL(objectUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al descargar.");
    } finally {
      setDescargando(null);
    }
  };

  return (
      <div className="p-4 sm:p-6 max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold mb-2">Reportes</h1>
        <p className="text-sm text-gray-600 mb-6">
          Selecciona un rango de fechas para descargar el reporte en Excel o PDF desde computadora o tablet.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div className="flex flex-col gap-1">
            <label htmlFor="fechaInicio" className="text-sm font-medium">
              Fecha de inicio
            </label>
            <input
                id="fechaInicio"
                type="date"
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                className="border rounded-lg px-3 py-2.5 text-base"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="fechaFin" className="text-sm font-medium">
              Fecha de fin
            </label>
            <input
                id="fechaFin"
                type="date"
                value={fechaFin}
                onChange={(e) => setFechaFin(e.target.value)}
                className="border rounded-lg px-3 py-2.5 text-base"
            />
          </div>
        </div>

        {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-100 text-red-800 text-sm">
              {error}
            </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <button
              type="button"
              onClick={() => descargarReporte("excel")}
              disabled={descargando !== null}
              className="w-full sm:w-auto px-5 py-3 rounded-lg font-medium bg-emerald-600 text-white disabled:opacity-50"
          >
            {descargando === "excel" ? "Generando Excel..." : "Descargar Excel (.xlsx)"}
          </button>

          <button
              type="button"
              onClick={() => descargarReporte("pdf")}
              disabled={descargando !== null}
              className="w-full sm:w-auto px-5 py-3 rounded-lg font-medium bg-rose-600 text-white disabled:opacity-50"
          >
            {descargando === "pdf" ? "Generando PDF..." : "Descargar PDF (.pdf)"}
          </button>
        </div>
      </div>
  );
}