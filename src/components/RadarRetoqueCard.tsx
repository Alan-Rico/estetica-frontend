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
      <div className="bg-marfil border border-arena rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-arena pb-4 mb-4">
          <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-terracota-bg text-terracota flex items-center justify-center shrink-0">
            <BellRing size={19} strokeWidth={1.8} />
          </span>
            <div>
              <h2 className="font-semibold text-carbon text-base tracking-tight">
                Radar de Retoque
              </h2>
              <p className="text-xs text-cafe mt-0.5">
                Clientas candidatas a seguimiento de color o mantenimiento
              </p>
            </div>
          </div>

          <div className="inline-flex bg-crema-suave border border-arena rounded-lg p-1 gap-1">
            {[30, 45].map((umbral) => (
                <button
                    key={umbral}
                    type="button"
                    onClick={() => seleccionarUmbral(umbral)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                        diasMinimos === umbral
                            ? 'bg-espresso text-crema'
                            : 'text-cafe hover:text-carbon'
                    }`}
                >
                  +{umbral} días
                </button>
            ))}
          </div>
        </div>

        {cargando ? (
            <p className="text-sm text-cafe py-8 text-center">Buscando clientas por retocar...</p>
        ) : error ? (
            <div className="bg-vino-bg border border-vino/20 text-vino text-sm rounded-xl p-4">
              {error}{' '}
              {error.includes('Inicia sesión') && (
                  <a href="/login" className="font-semibold underline">
                    Ir a iniciar sesión
                  </a>
              )}
            </div>
        ) : clientes.length === 0 ? (
            <p className="text-sm text-cafe py-8 text-center bg-crema rounded-xl border border-arena/60">
              No hay clientas con +{diasMinimos} días sin visita.
            </p>
        ) : (
            <ul className="divide-y divide-arena max-h-96 overflow-y-auto pr-1">
              {clientes.map((c) => {
                const telLimpio = c.telefono ? limpiarTelefono(c.telefono) : '';
                const esUrgente = c.diasSinVisitar >= 45;

                return (
                    <li
                        key={c.idCliente}
                        className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <p className="font-medium text-carbon truncate">{c.nombre}</p>
                          <span
                              className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full tabular-nums ${
                                  esUrgente
                                      ? 'bg-vino-bg text-vino'
                                      : 'bg-terracota-bg text-terracota'
                              }`}
                          >
                      {c.diasSinVisitar} días
                    </span>
                        </div>
                        <p className="text-xs text-cafe flex items-center gap-1.5 mt-1">
                          <CalendarClock size={13} className="text-caramelo shrink-0" />
                          <span className="truncate">
                      {c.ultimoServicio} • Última visita: {c.ultimaVisita}
                    </span>
                        </p>
                      </div>

                      {telLimpio && (
                          <div className="flex items-center gap-2 shrink-0">
                            <a
                                href={`tel:${telLimpio}`}
                                title="Llamar"
                                className="p-2.5 rounded-lg bg-crema border border-arena text-carbon hover:bg-crema-suave transition-colors"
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
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-oliva-bg text-oliva text-xs font-medium hover:opacity-90 transition-opacity"
                            >
                              <MessageCircle size={15} />
                              <span className="hidden sm:inline">WhatsApp</span>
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