import { useEffect, useState } from 'react';
import axios from 'axios';
import { BellRing, Phone, MessageCircle, CalendarClock } from 'lucide-react';

export interface ClienteRetoque {
  idCliente: number;
  nombre: string;
  telefono: string | null;
  ultimaVisita: string;
  diasSinVisitar: number;
  ultimoServicio: string;
  nivelAlerta: 'URGENTE' | 'PROXIMO' | string;
}

interface RadarRetoqueCardProps {
  token?: string;
}

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api/v1';

export function RadarRetoqueCard({ token = localStorage.getItem('token') ?? '' }: RadarRetoqueCardProps) {
  const jwt = token.trim();
  const [diasMinimos, setDiasMinimos] = useState<number>(30);
  const [clientes, setClientes] = useState<ClienteRetoque[]>([]);
  const [cargando, setCargando] = useState<boolean>(Boolean(jwt));
  const [error, setError] = useState<string | null>(
    jwt ? null : 'No hay una sesión activa. Inicia sesión para consultar las clientas.'
  );

  useEffect(() => {
    if (!jwt) return;

    let activo = true;

    axios
      .get<ClienteRetoque[]>(`${API_BASE}/clientes/por-retocar`, {
        params: { diasMinimos },
        headers: { Authorization: `Bearer ${jwt}` },
      })
      .then((res) => {
        if (activo) setClientes(res.data);
      })
      .catch((err) => {
        if (!activo) return;

        if (axios.isAxiosError(err) && err.response?.status === 401) {
          localStorage.removeItem('token');
          setError('Tu sesión expiró o no es válida. Inicia sesión nuevamente.');
          return;
        }

        console.error('Error al cargar radar de retoque:', err);
        setError('No se pudo cargar la lista de retención.');
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [diasMinimos, jwt]);

  const limpiarTelefono = (tel: string) => tel.replace(/\D/g, '');
  const seleccionarUmbral = (umbral: number) => {
    if (umbral === diasMinimos) return;
    setCargando(true);
    setError(null);
    setDiasMinimos(umbral);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="p-2 rounded-lg bg-amber-100 text-amber-700">
            <BellRing size={20} />
          </span>
          <div>
            <h2 className="font-bold text-gray-800 text-lg">Radar de Retoque</h2>
            <p className="text-xs text-gray-500">Clientas candidatas a seguimiento</p>
          </div>
        </div>

        <div className="flex gap-1.5">
          {[30, 45].map((umbral) => (
            <button
              key={umbral}
              type="button"
              onClick={() => seleccionarUmbral(umbral)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                diasMinimos === umbral
                  ? 'bg-amber-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              +{umbral} días
            </button>
          ))}
        </div>
      </div>

      {cargando ? (
        <p className="text-sm text-gray-500 py-6 text-center">Buscando clientas por retocar...</p>
      ) : error ? (
        <p className="text-sm text-red-600 py-4">
          {error}{' '}
          {error.includes('Inicia sesión') && (
            <a href="/login" className="font-semibold underline">Ir a iniciar sesión</a>
          )}
        </p>
      ) : clientes.length === 0 ? (
        <p className="text-sm text-gray-500 py-6 text-center">
          No hay clientas con +{diasMinimos} días sin visita.
        </p>
      ) : (
        <ul className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
          {clientes.map((c) => {
            const telLimpio = c.telefono ? limpiarTelefono(c.telefono) : '';
            return (
              <li key={c.idCliente} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-gray-800 truncate">{c.nombre}</p>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        c.diasSinVisitar >= 45
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {c.diasSinVisitar} días
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                    <CalendarClock size={13} />
                    {c.ultimoServicio} • Última: {c.ultimaVisita}
                  </p>
                </div>

                {telLimpio && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <a
                      href={`tel:${telLimpio}`}
                      title="Llamar"
                      className="p-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition"
                    >
                      <Phone size={15} />
                    </a>
                    <a
                      href={`https://wa.me/${telLimpio}?text=${encodeURIComponent(
                        `Hola ${c.nombre}, ¡te extrañamos en la estética! Ya pasaron ${c.diasSinVisitar} días desde tu último servicio (${c.ultimoServicio}). ¿Te agendamos tu retoque?`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      title="Contactar por WhatsApp"
                      className="p-2 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition"
                    >
                      <MessageCircle size={15} />
                    </a>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}