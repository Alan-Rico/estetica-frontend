import { useEffect, useState, type FormEvent } from 'react';
import axios from 'axios';
import {
    Wallet,
    TrendingDown,
    TrendingUp,
    PlusCircle,
    AlertCircle,
    CheckCircle2,
    Receipt,
} from 'lucide-react';

interface Gasto {
    idGasto: number;
    concepto: string;
    monto: number;
    fecha: string;
}

const API_BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api/v1').replace(/\/+$/, '');

export default function Finanzas() {
    const [gastos, setGastos] = useState<Gasto[]>([]);
    const [ingresosServicios, setIngresosServicios] = useState<number>(0);

    const [nuevoConcepto, setNuevoConcepto] = useState('');
    const [nuevoMonto, setNuevoMonto] = useState('');
    const [nuevaFecha, setNuevaFecha] = useState(new Date().toISOString().split('T')[0]);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');
    const [exito, setExito] = useState('');

    const cargarDatosFinancieros = async () => {
        try {
            const token = localStorage.getItem('token')?.trim();
            const headers = { Authorization: `Bearer ${token}` };

            const [resGastos, resServicios] = await Promise.all([
                axios.get<Gasto[]>(`${API_BASE}/gastos`, { headers }),
                axios.get<{ precioCobrado: number }[]>(`${API_BASE}/servicios-realizados`, {
                    headers,
                }),
            ]);

            setGastos(resGastos.data);
            const totalCobrado = resServicios.data.reduce(
                (sum, item) => sum + (item.precioCobrado || 0),
                0
            );
            setIngresosServicios(totalCobrado);
        } catch (err) {
            console.error('Error al cargar finanzas:', err);
            setError('No se pudo cargar la información financiera.');
        }
    };

    useEffect(() => {
        void cargarDatosFinancieros();
    }, []);

    const registrarGasto = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        setExito('');
        setGuardando(true);

        try {
            const token = localStorage.getItem('token')?.trim();
            await axios.post(
                `${API_BASE}/gastos`,
                {
                    concepto: nuevoConcepto.trim(),
                    monto: parseFloat(nuevoMonto),
                    fecha: nuevaFecha,
                },
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );
            setNuevoConcepto('');
            setNuevoMonto('');
            setNuevaFecha(new Date().toISOString().split('T')[0]);
            setExito('Gasto registrado correctamente.');
            await cargarDatosFinancieros();
        } catch (err) {
            console.error('Error al registrar gasto:', err);
            setError('No se pudo registrar el gasto. Verifica los datos e intenta de nuevo.');
        } finally {
            setGuardando(false);
        }
    };

    const gastosTotales = gastos.reduce((sum, gasto) => sum + gasto.monto, 0);
    const gananciaNeta = ingresosServicios - gastosTotales;

    return (
        <div className="space-y-8 pb-16">
            {/* Encabezado minimalista */}
            <header className="border-b border-arena pb-5">
                <p className="text-xs uppercase tracking-[0.18em] text-caramelo font-medium">
                    Flujo de Caja
                </p>
                <h1 className="text-2xl sm:text-3xl font-semibold text-carbon tracking-tight mt-1 flex items-center gap-2.5">
                    <Wallet className="w-6 h-6 text-espresso" strokeWidth={1.8} />
                    <span>Finanzas</span>
                </h1>
                <p className="text-sm text-cafe mt-1">Control de egresos operativos y balance general</p>
            </header>

            {/* Tarjetas de Resumen */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-marfil p-6 rounded-2xl border border-arena">
                    <p className="text-cafe text-xs uppercase tracking-wider font-medium flex items-center gap-1.5">
                        <TrendingUp size={15} className="text-caramelo" />
                        <span>Ingresos por Servicios</span>
                    </p>
                    <p className="text-2xl sm:text-3xl font-semibold text-carbon mt-2.5 tabular-nums">
                        $
                        {ingresosServicios.toLocaleString('es-MX', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                        })}
                    </p>
                </div>

                <div className="bg-marfil p-6 rounded-2xl border border-arena">
                    <p className="text-cafe text-xs uppercase tracking-wider font-medium flex items-center gap-1.5">
                        <TrendingDown size={15} className="text-vino" />
                        <span>Gastos (Egresos)</span>
                    </p>
                    <p className="text-2xl sm:text-3xl font-semibold text-vino mt-2.5 tabular-nums">
                        $
                        {gastosTotales.toLocaleString('es-MX', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                        })}
                    </p>
                </div>

                <div className="bg-crema-suave p-6 rounded-2xl border border-champagne">
                    <p className="text-espresso text-xs uppercase tracking-wider font-medium">
                        Balance Neto
                    </p>
                    <p
                        className={`text-2xl sm:text-3xl font-semibold mt-2.5 tabular-nums ${
                            gananciaNeta >= 0 ? 'text-oliva' : 'text-vino'
                        }`}
                    >
                        $
                        {gananciaNeta.toLocaleString('es-MX', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                        })}
                    </p>
                </div>
            </div>

            {/* Registro de Gastos Diarios */}
            <section className="bg-marfil p-6 rounded-2xl border border-arena space-y-4">
                <div className="border-b border-arena pb-3.5">
                    <h2 className="font-semibold text-base text-carbon flex items-center gap-2">
                        <PlusCircle size={18} className="text-caramelo" />
                        <span>Registrar Salida de Dinero</span>
                    </h2>
                    <p className="text-xs text-cafe mt-0.5">
                        Anota compras de insumos, servicios o pagos operativos del día.
                    </p>
                </div>

                {error && (
                    <div className="flex items-center gap-2 bg-vino-bg border border-vino/20 text-vino text-xs rounded-lg p-3">
                        <AlertCircle size={15} className="shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {exito && (
                    <div className="flex items-center gap-2 bg-oliva-bg border border-oliva/20 text-oliva text-xs rounded-lg p-3">
                        <CheckCircle2 size={15} className="shrink-0" />
                        <span>{exito}</span>
                    </div>
                )}

                <form onSubmit={registrarGasto} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                    <div className="md:col-span-5 space-y-1.5">
                        <label className="block text-xs font-medium text-cafe">
                            Concepto (ej. Luz, Peróxido, Tintes)
                        </label>
                        <input
                            type="text"
                            required
                            placeholder="Descripción del gasto"
                            value={nuevoConcepto}
                            onChange={(e) => setNuevoConcepto(e.target.value)}
                            className="input-editorial min-h-[46px]"
                        />
                    </div>

                    <div className="md:col-span-3 space-y-1.5">
                        <label className="block text-xs font-medium text-cafe">Monto ($)</label>
                        <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            required
                            placeholder="0.00"
                            value={nuevoMonto}
                            onChange={(e) => setNuevoMonto(e.target.value)}
                            className="input-editorial min-h-[46px] tabular-nums"
                        />
                    </div>

                    <div className="md:col-span-2 space-y-1.5">
                        <label className="block text-xs font-medium text-cafe">Fecha</label>
                        <input
                            type="date"
                            required
                            value={nuevaFecha}
                            onChange={(e) => setNuevaFecha(e.target.value)}
                            className="input-editorial min-h-[46px]"
                        />
                    </div>

                    <div className="md:col-span-2">
                        <button type="submit" disabled={guardando} className="btn-espresso w-full min-h-[46px]">
                            {guardando ? 'Guardando...' : 'Guardar'}
                        </button>
                    </div>
                </form>
            </section>

            {/* Historial de Gastos */}
            <section className="space-y-3.5">
                <div className="flex items-center justify-between">
                    <h2 className="font-semibold text-base text-carbon">Últimos Gastos Registrados</h2>
                    <span className="text-xs text-cafe tabular-nums">
            {gastos.length} {gastos.length === 1 ? 'movimiento' : 'movimientos'}
          </span>
                </div>

                {gastos.length === 0 ? (
                    <div className="bg-marfil border border-arena rounded-2xl p-8 text-center">
                        <p className="text-sm text-cafe">No hay gastos registrados aún.</p>
                    </div>
                ) : (
                    <div className="bg-marfil border border-arena rounded-2xl divide-y divide-arena overflow-hidden">
                        {gastos.map((gasto) => (
                            <div
                                key={gasto.idGasto}
                                className="flex justify-between items-center p-4 sm:px-6 hover:bg-crema-suave/40 transition-colors"
                            >
                                <div className="flex items-center gap-3.5 min-w-0">
                                    <div className="w-9 h-9 rounded-lg bg-crema-suave border border-arena text-cafe flex items-center justify-center shrink-0">
                                        <Receipt size={16} />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="font-medium text-carbon text-sm truncate">{gasto.concepto}</p>
                                        <p className="text-xs text-cafe mt-0.5 tabular-nums">{gasto.fecha}</p>
                                    </div>
                                </div>
                                <p className="font-semibold text-sm text-vino tabular-nums shrink-0 pl-4">
                                    -$
                                    {gasto.monto.toLocaleString('es-MX', {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                    })}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}