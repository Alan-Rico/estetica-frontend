import { useCallback, useEffect, useState, type FormEvent } from 'react';
import axios from 'axios';
import {
    Scissors,
    Plus,
    Pencil,
    Trash2,
    Clock,
    FileText,
    Search,
    AlertCircle,
    CheckCircle2,
    X,
    ClipboardList,
    LayoutGrid,
} from 'lucide-react';
import { RegistroServicioRealizado } from '../components/RegistroServicioRealizado';

interface Servicio {
    idServicio: number;
    nombre: string;
    precioBase: number;
    duracionEstimadaMin: number;
    requiereFichaTecnica: boolean;
}

const API_BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api/v1').replace(/\/+$/, '');

export default function Servicios() {
    const [pestana, setPestana] = useState<'realizados' | 'catalogo'>('realizados');
    const [servicios, setServicios] = useState<Servicio[]>([]);
    const [busqueda, setBusqueda] = useState('');
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');
    const [exito, setExito] = useState('');

    const [editandoId, setEditandoId] = useState<number | null>(null);
    const [nombre, setNombre] = useState('');
    const [precioBase, setPrecioBase] = useState('');
    const [duracionEstimadaMin, setDuracionEstimadaMin] = useState('60');
    const [requiereFichaTecnica, setRequiereFichaTecnica] = useState(false);
    const [confirmandoEliminarId, setConfirmandoEliminarId] = useState<number | null>(null);

    const getHeaders = () => ({
        Authorization: `Bearer ${(localStorage.getItem('token') ?? '').trim()}`,
    });

    const cargarServicios = useCallback(async () => {
        try {
            const res = await axios.get<Servicio[]>(`${API_BASE}/servicios`, {
                headers: getHeaders(),
            });
            setServicios(res.data);
            setError('');
        } catch (err) {
            console.error('Error al cargar servicios:', err);
            setError(
                axios.isAxiosError(err) && err.response?.status === 401
                    ? 'Tu sesión expiró. Inicia sesión nuevamente.'
                    : 'No se pudo cargar el catálogo de servicios.'
            );
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        void cargarServicios();
    }, [cargarServicios]);

    const limpiarFormulario = () => {
        setEditandoId(null);
        setNombre('');
        setPrecioBase('');
        setDuracionEstimadaMin('60');
        setRequiereFichaTecnica(false);
    };

    const iniciarEdicion = (servicio: Servicio) => {
        setPestana('catalogo');
        setError('');
        setExito('');
        setEditandoId(servicio.idServicio);
        setNombre(servicio.nombre);
        setPrecioBase(String(servicio.precioBase));
        setDuracionEstimadaMin(String(servicio.duracionEstimadaMin));
        setRequiereFichaTecnica(Boolean(servicio.requiereFichaTecnica));
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        setExito('');
        setGuardando(true);

        const payload = {
            nombre: nombre.trim(),
            precioBase: parseFloat(precioBase),
            duracionEstimadaMin: parseInt(duracionEstimadaMin, 10),
            requiereFichaTecnica,
        };

        try {
            if (editandoId !== null) {
                await axios.put(`${API_BASE}/servicios/${editandoId}`, payload, {
                    headers: getHeaders(),
                });
                setExito('Servicio actualizado correctamente.');
            } else {
                await axios.post(`${API_BASE}/servicios`, payload, {
                    headers: getHeaders(),
                });
                setExito('Servicio agregado al catálogo.');
            }

            limpiarFormulario();
            await cargarServicios();
        } catch (err) {
            console.error('Error al guardar servicio:', err);
            if (axios.isAxiosError(err) && err.response?.data) {
                const data = err.response.data;
                if (typeof data.errores === 'object' && data.errores !== null) {
                    const primerError = Object.values(data.errores)[0];
                    setError(typeof primerError === 'string' ? primerError : 'Revisa los campos capturados.');
                } else {
                    setError(data.mensaje || 'No se pudo guardar el servicio.');
                }
            } else {
                setError('Error de conexión con el servidor.');
            }
        } finally {
            setGuardando(false);
        }
    };

    const handleEliminar = async (idServicio: number) => {
        setError('');
        setExito('');
        try {
            await axios.delete(`${API_BASE}/servicios/${idServicio}`, {
                headers: getHeaders(),
            });
            if (editandoId === idServicio) {
                limpiarFormulario();
            }
            setConfirmandoEliminarId(null);
            setExito('Servicio desactivado del catálogo.');
            await cargarServicios();
        } catch (err) {
            console.error('Error al eliminar servicio:', err);
            setError('No se pudo desactivar el servicio.');
        }
    };

    const serviciosFiltrados = servicios.filter((s) =>
        s.nombre.toLowerCase().includes(busqueda.trim().toLowerCase())
    );

    return (
        <div className="space-y-8 pb-16">
            {/* Encabezado minimalista con selector de pestañas */}
            <header className="border-b border-arena pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <p className="text-xs uppercase tracking-[0.18em] text-caramelo font-medium">
                        Operación & Menú
                    </p>
                    <h1 className="text-2xl sm:text-3xl font-semibold text-carbon tracking-tight mt-1 flex items-center gap-2.5">
                        <Scissors className="w-6 h-6 text-espresso" strokeWidth={1.8} />
                        <span>Servicios</span>
                    </h1>
                    <p className="text-sm text-cafe mt-1">
                        Registra lo ofrecido y cobrado en cada atención o administra tu catálogo base
                    </p>
                </div>

                <div className="inline-flex bg-crema-suave border border-arena rounded-xl p-1 gap-1 self-start sm:self-auto">
                    <button
                        type="button"
                        onClick={() => setPestana('realizados')}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            pestana === 'realizados'
                                ? 'bg-espresso text-crema'
                                : 'text-cafe hover:text-carbon'
                        }`}
                    >
                        <ClipboardList size={15} />
                        <span>Servicios Realizados</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setPestana('catalogo')}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            pestana === 'catalogo'
                                ? 'bg-espresso text-crema'
                                : 'text-cafe hover:text-carbon'
                        }`}
                    >
                        <LayoutGrid size={15} />
                        <span>Catálogo Base</span>
                    </button>
                </div>
            </header>

            {pestana === 'realizados' ? (
                <RegistroServicioRealizado />
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
                    {/* Formulario Crear / Editar Servicio Base */}
                    <form
                        onSubmit={handleSubmit}
                        className="lg:col-span-5 bg-marfil border border-arena rounded-2xl p-6 space-y-4"
                    >
                        <div className="border-b border-arena pb-3.5 flex items-center justify-between gap-2">
                            <div>
                                <h2 className="font-semibold text-base text-carbon flex items-center gap-2">
                                    {editandoId !== null ? (
                                        <>
                                            <Pencil size={16} className="text-caramelo" />
                                            <span>Editar Servicio Base</span>
                                        </>
                                    ) : (
                                        <>
                                            <Plus size={18} className="text-caramelo" />
                                            <span>Nuevo Servicio al Catálogo</span>
                                        </>
                                    )}
                                </h2>
                                <p className="text-xs text-cafe mt-0.5">
                                    {editandoId !== null
                                        ? 'Modifica el precio base o duración de referencia.'
                                        : 'Define el precio base y duración estimada del servicio.'}
                                </p>
                            </div>

                            {editandoId !== null && (
                                <button
                                    type="button"
                                    onClick={limpiarFormulario}
                                    className="text-xs text-cafe hover:text-carbon inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-arena bg-crema"
                                >
                                    <X size={14} />
                                    <span>Cancelar</span>
                                </button>
                            )}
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
                            <label className="block text-xs font-medium text-cafe">Nombre del servicio</label>
                            <input
                                type="text"
                                required
                                maxLength={100}
                                placeholder="Ej. Aplicación de Tinte Completo"
                                value={nombre}
                                onChange={(e) => setNombre(e.target.value)}
                                className="input-editorial min-h-[46px]"
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div className="space-y-1.5">
                                <label className="block text-xs font-medium text-cafe">Precio base ($)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    required
                                    placeholder="650.00"
                                    value={precioBase}
                                    onChange={(e) => setPrecioBase(e.target.value)}
                                    className="input-editorial min-h-[46px] tabular-nums"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="block text-xs font-medium text-cafe">Duración (min)</label>
                                <input
                                    type="number"
                                    min="1"
                                    step="5"
                                    required
                                    placeholder="90"
                                    value={duracionEstimadaMin}
                                    onChange={(e) => setDuracionEstimadaMin(e.target.value)}
                                    className="input-editorial min-h-[46px] tabular-nums"
                                />
                            </div>
                        </div>

                        <label className="flex items-start gap-3 p-3.5 rounded-xl bg-crema border border-arena cursor-pointer hover:border-champagne transition-colors">
                            <input
                                type="checkbox"
                                checked={requiereFichaTecnica}
                                onChange={(e) => setRequiereFichaTecnica(e.target.checked)}
                                className="mt-0.5 h-4 w-4 rounded accent-espresso cursor-pointer"
                            />
                            <div>
                <span className="block text-xs font-medium text-carbon">
                  Requiere ficha técnica de colorimetría
                </span>
                                <span className="block text-[11px] text-cafe mt-0.5">
                  Actívalo para tintes, decoloraciones o fórmulas químicas.
                </span>
                            </div>
                        </label>

                        <button type="submit" disabled={guardando} className="btn-espresso w-full min-h-[46px] mt-2">
                            {guardando
                                ? 'Guardando...'
                                : editandoId !== null
                                    ? 'Guardar Cambios'
                                    : 'Registrar en Catálogo'}
                        </button>
                    </form>

                    {/* Listado del Catálogo */}
                    <section className="lg:col-span-7 space-y-4">
                        <div className="relative">
                            <Search className="h-4 w-4 text-cafe-claro absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                placeholder="Filtrar servicios por nombre..."
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                                className="w-full min-h-[46px] pl-11 pr-4 border border-arena rounded-xl bg-marfil text-sm text-carbon placeholder:text-cafe-claro focus:outline-none focus:border-espresso transition-colors"
                            />
                        </div>

                        {cargando ? (
                            <p className="text-sm text-cafe py-10 text-center bg-marfil border border-arena rounded-2xl">
                                Cargando catálogo de servicios...
                            </p>
                        ) : serviciosFiltrados.length === 0 ? (
                            <div className="bg-marfil border border-arena rounded-2xl p-8 text-center">
                                <p className="text-sm text-cafe">
                                    {busqueda
                                        ? 'No hay servicios que coincidan con tu búsqueda.'
                                        : 'Aún no hay servicios registrados en el catálogo.'}
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {serviciosFiltrados.map((servicio) => {
                                    const enEdicion = editandoId === servicio.idServicio;
                                    const confirmandoBorrar = confirmandoEliminarId === servicio.idServicio;

                                    return (
                                        <div
                                            key={servicio.idServicio}
                                            className={`bg-marfil border rounded-2xl p-5 transition-colors ${
                                                enEdicion
                                                    ? 'border-espresso bg-crema-suave/40'
                                                    : 'border-arena hover:border-champagne'
                                            }`}
                                        >
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                                <div className="space-y-1.5 min-w-0">
                                                    <div className="flex items-center gap-2.5 flex-wrap">
                                                        <h3 className="font-semibold text-base text-carbon truncate">
                                                            {servicio.nombre}
                                                        </h3>
                                                        {servicio.requiereFichaTecnica && (
                                                            <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-terracota-bg text-terracota">
                                <FileText size={11} />
                                Ficha técnica
                              </span>
                                                        )}
                                                    </div>

                                                    <div className="flex items-center gap-4 text-xs text-cafe tabular-nums">
                            <span className="font-semibold text-sm text-espresso">
                              Base $
                                {servicio.precioBase.toLocaleString('es-MX', {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                })}
                            </span>
                                                        <span className="flex items-center gap-1">
                              <Clock size={13} className="text-cafe-claro" />
                                                            {servicio.duracionEstimadaMin} min
                            </span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => iniciarEdicion(servicio)}
                                                        className="btn-outline text-xs py-2 px-3"
                                                        title="Editar servicio"
                                                    >
                                                        <Pencil size={14} />
                                                        <span>Editar</span>
                                                    </button>

                                                    {confirmandoBorrar ? (
                                                        <div className="flex items-center gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleEliminar(servicio.idServicio)}
                                                                className="px-3 py-2 rounded-lg text-xs font-medium bg-vino text-crema hover:opacity-90 transition-opacity"
                                                            >
                                                                Confirmar
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setConfirmandoEliminarId(null)}
                                                                className="px-2.5 py-2 rounded-lg text-xs text-cafe hover:bg-crema-suave"
                                                            >
                                                                No
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => setConfirmandoEliminarId(servicio.idServicio)}
                                                            className="p-2 rounded-lg border border-arena text-cafe hover:text-vino hover:bg-vino-bg hover:border-vino/20 transition-colors"
                                                            title="Desactivar servicio"
                                                        >
                                                            <Trash2 size={15} />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                </div>
            )}
        </div>
    );
}