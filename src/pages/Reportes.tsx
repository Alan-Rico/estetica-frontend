import { useState } from 'react';
import { FileSpreadsheet, FileText, Download, CalendarRange, AlertCircle } from 'lucide-react';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(
    /\/api\/v1\/?$/,
    ''
);

export default function Reportes() {
  const hoy = new Date().toISOString().split('T')[0];
  const primerDiaMes = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0];

  const [fechaInicio, setFechaInicio] = useState(primerDiaMes);
  const [fechaFin, setFechaFin] = useState(hoy);
  const [descargando, setDescargando] = useState<'excel' | 'pdf' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const descargarReporte = async (formato: 'excel' | 'pdf') => {
    setError(null);

    if (!fechaInicio || !fechaFin) {
      setError('Selecciona la fecha de inicio y la fecha de fin.');
      return;
    }
    if (fechaInicio > fechaFin) {
      setError('La fecha de inicio no puede ser mayor que la fecha de fin.');
      return;
    }

    try {
      setDescargando(formato);
      const token = localStorage.getItem('token');
      const ruta = formato === 'excel' ? '/api/v1/reportes/excel' : '/api/v1/reportes/pdf';
      const url = `${API_BASE_URL}${ruta}?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`;

      const respuesta = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (!respuesta.ok) {
        throw new Error('No se pudo generar o descargar el reporte.');
      }

      const blob = await respuesta.blob();
      const extension = formato === 'excel' ? 'xlsx' : 'pdf';
      const enlace = document.createElement('a');
      const objectUrl = window.URL.createObjectURL(blob);

      enlace.href = objectUrl;
      enlace.download = `reporte-${fechaInicio}-a-${fechaFin}.${extension}`;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      window.URL.revokeObjectURL(objectUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error al descargar.');
    } finally {
      setDescargando(null);
    }
  };

  return (
      <div className="space-y-8 pb-16 max-w-3xl">
        {/* Encabezado minimalista */}
        <header className="border-b border-arena pb-5">
          <p className="text-xs uppercase tracking-[0.18em] text-caramelo font-medium">
            Exportación Contable
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-carbon tracking-tight mt-1 flex items-center gap-2.5">
            <FileSpreadsheet className="w-6 h-6 text-espresso" strokeWidth={1.8} />
            <span>Reportes</span>
          </h1>
          <p className="text-sm text-cafe mt-1">
            Descarga el corte de movimientos en hoja de cálculo o documento PDF.
          </p>
        </header>

        {/* Tarjeta de configuración y descarga */}
        <section className="bg-marfil border border-arena rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2 text-sm font-medium text-carbon border-b border-arena pb-4">
            <CalendarRange size={17} className="text-caramelo" />
            <span>Rango del periodo</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label htmlFor="fechaInicio" className="block text-xs font-medium text-cafe">
                Fecha de inicio
              </label>
              <input
                  id="fechaInicio"
                  type="date"
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
                  className="input-editorial min-h-[46px]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fechaFin" className="block text-xs font-medium text-cafe">
                Fecha de fin
              </label>
              <input
                  id="fechaFin"
                  type="date"
                  value={fechaFin}
                  onChange={(e) => setFechaFin(e.target.value)}
                  className="input-editorial min-h-[46px]"
              />
            </div>
          </div>

          {error && (
              <div className="flex items-center gap-2 p-3.5 rounded-xl bg-vino-bg border border-vino/20 text-vino text-xs">
                <AlertCircle size={15} className="shrink-0" />
                <span>{error}</span>
              </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row gap-3.5">
            <button
                type="button"
                onClick={() => descargarReporte('excel')}
                disabled={descargando !== null}
                className="btn-espresso min-h-[48px] px-6"
            >
              <FileSpreadsheet size={17} />
              <span>
              {descargando === 'excel' ? 'Generando Excel...' : 'Descargar Excel (.xlsx)'}
            </span>
              <Download size={15} className="opacity-75" />
            </button>

            <button
                type="button"
                onClick={() => descargarReporte('pdf')}
                disabled={descargando !== null}
                className="btn-outline min-h-[48px] px-6"
            >
              <FileText size={17} className="text-caramelo" />
              <span>{descargando === 'pdf' ? 'Generando PDF...' : 'Descargar PDF (.pdf)'}</span>
              <Download size={15} className="text-cafe" />
            </button>
          </div>
        </section>
      </div>
  );
}