import { useCallback, useEffect, useState, type FormEvent } from 'react';
import axios from 'axios';
import {
    ClipboardList,
    Plus,
    DollarSign,
    Calendar,
    User,
    FileText,
    Trash2,
    TrendingUp,
    CheckCircle2,
    AlertCircle,
} from 'lucide-react';

export interface ServicioCatalogo {
    idServicio: number;
    nombre: string;
    precioBase: number;
    duracionEstimadaMin: number;
    requiereFichaTecnica: boolean;
}

export interface ServicioRealizadoItem {
    idServicioRealizado: number;
    idServicio: number;
    nombreServicio: string;
    requiereFichaTecnica: boolean;
    clienteNombre: string;
    fecha: string;
    precioBaseAplicado: number;
    precioCobrado: number;
    motivoAjuste: string | null;
}

const API_BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api/v1').replace(/\/+$/, '');

export function RegistroServicioRealizado() {
    const [catalogo, setCatalogo] = useState<ServicioCatalogo[]>([]);
    const [registros, setRegistros] = useState<ServicioRealizadoItem[]>([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);

    const [servicioIdSeleccionado, setServicioIdSeleccionado] = useState<string>('');
    const [clienteNombre, setClienteNombre] = useState('');
    const [fecha, setFecha] = useState(() => new Date().toISOString().split('T')[0]);
    const [precioBaseActual, setPrecioBaseActual] = useState<number>(0);
    const [precioCobrado, setPrecioCobrado] = useState<string>('');
    const [motivoAjuste, setMotivoAjuste] = useState('');
    const [error, setError] = useState('');
    const [exito, setExito] = useState('');

    const getHeaders = () => ({
        Authorization: `Bearer ${(localStorage.getItem('token') ?? '').trim()}`,
    });

    const cargarDatos = useCallback(async () => {
        try {
            const [resCatalogo, resRealizados] = await Promise.all([
                axios.get<ServicioCatalogo[]>(`${API_BASE}/servicios`, { headers: getHeaders() }),
                axios.get<ServicioRealizadoItem[]>(`${API_BASE}/servicios-realizados`, {
                    headers: getHeaders(),
                }),
            ]);
            setCatalogo(resCatalogo.data);
            setRegistros(resRealizados.data);
        } catch (err) {
            console.error('Error cargando servicios realizados:', err);
            setError('No se pudo cargar la información desde el servidor.');
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        void cargarDatos();
    }, [cargarDatos]);

    const handleSeleccionarServicio = (idStr: string) => {
        setServicioIdSeleccionado(idStr);
        setError('');
        setExito('');

        const encontrado = catalogo.find((s) => String(s.idServicio) === idStr);
        if (encontrado) {
            setPrecioBaseActual(encontrado.precioBase);
            setPrecioCobrado(encontrado.precioBase.toFixed(2));
        } else {
            setPrecioBaseActual(0);
            setPrecioCobrado('');
        }
    };

    const montoNumerico = parseFloat(precioCobrado);
    const diferenciaPrecio =
        !Number.isNaN(montoNumerico) && servicioIdSeleccionado
            ? Number((montoNumerico - precioBaseActual).toFixed(2))
            : 0;

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        setExito('');

        const servicioObj = catalogo.find((s) => String(s.idServicio) === servicioIdSeleccionado);
        if (!servicioObj) {
            setError('Selecciona un servicio del catálogo.');
            return;
        }

        const cobroFinal = parseFloat(precioCobrado);
        if (Number.isNaN(cobroFinal) || cobroFinal <= 0) {
            setError('Ingresa un precio cobrado válido mayor a $0.00.');
            return;
        }

        setGuardando(true);
        try {
            const res = await axios.post<ServicioRealizadoItem>(
                `${API_BASE}/servicios-realizados`,
                {
                    idServicio: servicioObj.idServicio,
                    clienteNombre: clienteNombre.trim() || null,
                    fecha,
                    precioCobrado: Number(cobroFinal.toFixed(2)),
                    motivoAjuste: motivoAjuste.trim() || null,
                },
                { headers: getHeaders() }
            );

            setRegistros((prev) => [res.data, ...prev]);
            setClienteNombre('');
            setMotivoAjuste('');
            setPrecioCobrado(servicioObj.precioBase.toFixed(2));
            setExito(`Se registró "${res.data.nombreServicio}" por $${res.data.precioCobrado.toFixed(2)}.`);
        } catch (err) {
            console.error('Error al guardar servicio realizado:', err);
            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.mensaje || 'No se pudo registrar el servicio.'
                    : 'Error al conectar con el servidor.'
            );
        } finally {
            setGuardando(false);
        }
    };

    const handleEliminarRegistro = async (idServicioRealizado: number) => {
        try {
            await axios.delete(`${API_BASE}/servicios-realizados/${idServicioRealizado}`, {
                headers: getHeaders(),
            });
            setRegistros((prev) =>
                prev.filter((item) => item.idServicioRealizado !== idServicioRealizado)
            );
        } catch (err) {
            console.error('Error al eliminar registro:', err);
            setError('No se pudo eliminar el registro.');
        }
    };

    const totalCobrado = registros.reduce((acc, item) => acc + item.precioCobrado, 0);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Formulario de Registro */}
            <form
                onSubmit={handleSubmit}
                className="lg:col-span-5 bg-marfil border border-arena rounded-2xl p-6 space-y-4"
            >
                <div className="border-b border-arena pb-3.5">
                    <h2 className="font-semibold text-base text-carbon flex items-center gap-2">
                        <ClipboardList size={18} className="text-caramelo" />
                        <span>Registrar Servicio Ofrecido</span>
                    </h2>
                    <p className="text-xs text-cafe mt-0.5">
                        Toma el precio base del servicio y ajústalo si hubo mayor consumo de producto.
                    </p>
                </div>

                {error && (
                    <div className="flex items-start gap-2 bg-vino-bg border border-vino/20 text-vino text-xs rounded-lg p-3">
                        <AlertCircle size={15} className="shrink-0 mt-0.5" />
                        <span>{error}</span>
                    </div>
                )}

                {exito && (
                    <div className="flex items-start gap-2 bg-oliva-bg border border-oliva/20 text-oliva text-xs rounded-lg p-3">
                        <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                        <span>{exito}</span>
                    </div>
                )}

                <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-cafe">Servicio realizado</label>
                    <select
                        required
                        value={servicioIdSeleccionado}
                        onChange={(e) => handleSeleccionarServicio(e.target.value)}
                        className="input-editorial min-h-[46px]"
                    >
                        <option value="">Selecciona un servicio...</option>
                        {catalogo.map((srv) => (
                            <option key={srv.idServicio} value={srv.idServicio}>
                                {srv.nombre} — Base ${srv.precioBase.toFixed(2)}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-cafe">Cliente (opcional)</label>
                        <div className="relative">
                            <User
                                size={14}
                                className="text-cafe-claro absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            />
                            <input
                                type="text"
                                placeholder="Ej. Valeria Ruiz"
                                value={clienteNombre}
                                onChange={(e) => setClienteNombre(e.target.value)}
                                className="input-editorial min-h-[46px] pl-9"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-cafe">Fecha</label>
                        <div className="relative">
                            <Calendar
                                size={14}
                                className="text-cafe-claro absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            />
                            <input
                                type="date"
                                required
                                value={fecha}
                                onChange={(e) => setFecha(e.target.value)}
                                className="input-editorial min-h-[46px] pl-9"
                            />
                        </div>
                    </div>
                </div>

                {/* Precio Base vs Precio Final Cobrado */}
                <div className="p-4 rounded-xl bg-crema border border-arena space-y-3">
                    <div className="flex items-center justify-between text-xs">
                        <span className="text-cafe font-medium">Precio base de referencia:</span>
                        <span className="font-semibold text-carbon tabular-nums">
              ${precioBaseActual.toFixed(2)}
            </span>
                    </div>

                    <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-carbon">
                            Precio final cobrado ($)
                        </label>
                        <div className="relative">
                            <DollarSign
                                size={15}
                                className="text-espresso absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            />
                            <input
                                type="number"
                                step="0.01"
                                min="0.01"
                                required
                                placeholder="0.00"
                                value={precioCobrado}
                                onChange={(e) => setPrecioCobrado(e.target.value)}
                                className="input-editorial min-h-[46px] pl-9 bg-marfil font-semibold tabular-nums"
                            />
                        </div>
                    </div>

                    {servicioIdSeleccionado && !Number.isNaN(montoNumerico) && (
                        <div className="flex items-center justify-between pt-1 text-xs tabular-nums">
                            <span className="text-cafe">Ajuste vs. precio base:</span>
                            {diferenciaPrecio > 0 ? (
                                <span className="font-medium text-terracota bg-terracota-bg px-2.5 py-0.5 rounded-full">
                  +${diferenciaPrecio.toFixed(2)} por extra/insumo
                </span>
                            ) : diferenciaPrecio < 0 ? (
                                <span className="font-medium text-vino bg-vino-bg px-2.5 py-0.5 rounded-full">
                  -${Math.abs(diferenciaPrecio).toFixed(2)} descuento/ajuste
                </span>
                            ) : (
                                <span className="font-medium text-oliva bg-oliva-bg px-2.5 py-0.5 rounded-full">
                  Precio base exacto
                </span>
                            )}
                        </div>
                    )}
                </div>

                <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-cafe">
                        Detalle / motivo del precio (opcional)
                    </label>
                    <div className="relative">
                        <FileText
                            size={14}
                            className="text-cafe-claro absolute left-3.5 top-3.5 pointer-events-none"
                        />
                        <input
                            type="text"
                            placeholder="Ej. Cabello abundante, se aplicó medio tubo extra de tinte"
                            value={motivoAjuste}
                            onChange={(e) => setMotivoAjuste(e.target.value)}
                            className="input-editorial min-h-[46px] pl-9"
                        />
                    </div>
                </div>

                <button type="submit" disabled={guardando} className="btn-espresso w-full min-h-[48px] mt-1">
                    <Plus size={17} />
                    <span>{guardando ? 'Guardando...' : 'Guardar Servicio Realizado'}</span>
                </button>
            </form>

            {/* Bitácora de Servicios Realizados */}
            <section className="lg:col-span-7 space-y-4">
                <div className="bg-marfil border border-arena rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="text-xs uppercase tracking-wider text-cafe font-medium">
                            Ingresos acumulados por servicios
                        </p>
                        <p className="text-2xl font-semibold text-carbon mt-1 tabular-nums flex items-center gap-2">
                            <TrendingUp size={20} className="text-oliva" />
                            <span>
                $
                                {totalCobrado.toLocaleString('es-MX', {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                })}
              </span>
                        </p>
                    </div>
                    <span className="text-xs text-cafe bg-crema-suave border border-arena px-3 py-1.5 rounded-full tabular-nums">
            {registros.length} {registros.length === 1 ? 'servicio registrado' : 'servicios registrados'}
          </span>
                </div>

                {cargando ? (
                    <p className="text-sm text-cafe py-10 text-center bg-marfil border border-arena rounded-2xl">
                        Cargando historial de servicios...
                    </p>
                ) : registros.length === 0 ? (
                    <div className="bg-marfil border border-arena rounded-2xl p-8 text-center">
                        <p className="text-sm text-cafe">
                            Aún no hay servicios realizados registrados en la base de datos.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {registros.map((item) => {
                            const diff = Number((item.precioCobrado - item.precioBaseAplicado).toFixed(2));
                            return (
                                <div
                                    key={item.idServicioRealizado}
                                    className="bg-marfil border border-arena rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                >
                                    <div className="space-y-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <h3 className="font-semibold text-base text-carbon">{item.nombreServicio}</h3>
                                            {diff > 0 && (
                                                <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-terracota-bg text-terracota tabular-nums">
                          +${diff.toFixed(2)} vs base
                        </span>
                                            )}
                                            {diff < 0 && (
                                                <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-vino-bg text-vino tabular-nums">
                          -${Math.abs(diff).toFixed(2)} vs base
                        </span>
                                            )}
                                        </div>

                                        <p className="text-xs text-cafe tabular-nums">
                                            {item.clienteNombre} • {item.fecha} • Base: $
                                            {item.precioBaseAplicado.toFixed(2)}
                                        </p>

                                        {item.motivoAjuste && (
                                            <p className="text-xs text-espresso/90 bg-crema border border-arena/70 rounded-lg px-3 py-1.5 mt-1.5">
                                                {item.motivoAjuste}
                                            </p>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                    <span className="text-lg font-semibold text-espresso tabular-nums">
                      ${item.precioCobrado.toFixed(2)}
                    </span>
                                        <button
                                            type="button"
                                            onClick={() => handleEliminarRegistro(item.idServicioRealizado)}
                                            title="Eliminar registro"
                                            className="p-2 rounded-lg border border-arena text-cafe hover:text-vino hover:bg-vino-bg hover:border-vino/20 transition-colors"
                                        >
                                            <Trash2 size={15} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}