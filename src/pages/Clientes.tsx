import { useEffect, useState, type FormEvent } from 'react';
import axios from 'axios';
import {
    Search,
    Users,
    History,
    ChevronDown,
    ChevronUp,
    Phone,
    UserPlus,
    X,
    AlertCircle,
} from 'lucide-react';

interface Cliente {
    idCliente: number;
    nombre: string;
    telefono: string;
}

interface FichaTecnica {
    idFicha: number;
    fechaAplicacion: string;
    marcaTinte: string;
    tono: string;
    volumenesPeroxido: string;
    observaciones: string;
}

const API_BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api/v1').replace(/\/+$/, '');

export default function Clientes() {
    const [clientes, setClientes] = useState<Cliente[]>([]);
    const [busqueda, setBusqueda] = useState('');
    const [clienteExpandido, setClienteExpandido] = useState<number | null>(null);
    const [historial, setHistorial] = useState<FichaTecnica[]>([]);
    const [cargandoClientes, setCargandoClientes] = useState(true);
    const [errorClientes, setErrorClientes] = useState('');
    const [cargandoHistorial, setCargandoHistorial] = useState(false);
    const [errorHistorial, setErrorHistorial] = useState('');

    // Modal/Panel rápido para registrar nueva clienta
    const [mostrarFormNuevo, setMostrarFormNuevo] = useState(false);
    const [nuevoNombre, setNuevoNombre] = useState('');
    const [nuevoTelefono, setNuevoTelefono] = useState('');
    const [guardandoCliente, setGuardandoCliente] = useState(false);
    const [errorNuevo, setErrorNuevo] = useState('');

    const cargarClientes = async (filtroTexto: string, cancelado = false) => {
        const token = localStorage.getItem('token')?.trim();
        if (!token) {
            if (!cancelado) {
                setErrorClientes('No hay una sesión activa. Inicia sesión nuevamente.');
                setCargandoClientes(false);
            }
            return;
        }

        try {
            const res = await axios.get<Cliente[]>(`${API_BASE}/clientes`, {
                params: { filtro: filtroTexto || undefined },
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!cancelado) {
                setClientes(res.data);
                setErrorClientes('');
            }
        } catch (error) {
            console.error('Error cargando clientes', error);
            if (!cancelado) {
                setErrorClientes(
                    axios.isAxiosError(error) && error.response?.status === 401
                        ? 'Tu sesión expiró o no es válida. Inicia sesión nuevamente.'
                        : 'No se pudieron cargar los clientes. Intenta de nuevo más tarde.'
                );
            }
        } finally {
            if (!cancelado) setCargandoClientes(false);
        }
    };

    useEffect(() => {
        let cancelado = false;
        const timeoutId = setTimeout(() => cargarClientes(busqueda, cancelado), 300);
        return () => {
            cancelado = true;
            clearTimeout(timeoutId);
        };
    }, [busqueda]);

    const handleCrearCliente = async (e: FormEvent) => {
        e.preventDefault();
        setErrorNuevo('');
        setGuardandoCliente(true);

        try {
            const token = localStorage.getItem('token')?.trim();
            await axios.post(
                `${API_BASE}/clientes`,
                { nombre: nuevoNombre.trim(), telefono: nuevoTelefono.trim() || null },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setNuevoNombre('');
            setNuevoTelefono('');
            setMostrarFormNuevo(false);
            setCargandoClientes(true);
            await cargarClientes(busqueda);
        } catch (err) {
            setErrorNuevo(
                axios.isAxiosError(err)
                    ? err.response?.data?.mensaje || 'No se pudo registrar el cliente'
                    : 'Error al conectar con el servidor'
            );
        } finally {
            setGuardandoCliente(false);
        }
    };

    const toggleHistorial = async (idCliente: number) => {
        if (clienteExpandido === idCliente) {
            setClienteExpandido(null);
            return;
        }

        setClienteExpandido(idCliente);
        setHistorial([]);
        setErrorHistorial('');
        setCargandoHistorial(true);
        try {
            const token = localStorage.getItem('token')?.trim();
            if (!token) {
                setErrorHistorial('No hay una sesión activa. Inicia sesión nuevamente.');
                return;
            }
            const res = await axios.get<FichaTecnica[]>(
                `${API_BASE}/clientes/${idCliente}/historial-tintes`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setHistorial(res.data);
        } catch (error) {
            console.error('Error al cargar historial', error);
            setErrorHistorial(
                axios.isAxiosError(error) && error.response?.status === 401
                    ? 'Tu sesión expiró o no es válida. Inicia sesión nuevamente.'
                    : 'No se pudo cargar el historial. Intenta de nuevo más tarde.'
            );
        } finally {
            setCargandoHistorial(false);
        }
    };

    return (
        <div className="space-y-8 pb-16">
            {/* Encabezado */}
            <header className="border-b border-arena pb-5 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="text-xs uppercase tracking-[0.18em] text-caramelo font-medium">
                        Expedientes & Colorimetría
                    </p>
                    <h1 className="text-2xl sm:text-3xl font-semibold text-carbon tracking-tight mt-1 flex items-center gap-2.5">
                        <Users className="w-6 h-6 text-espresso" strokeWidth={1.8} />
                        <span>Directorio de Clientes</span>
                    </h1>
                    <p className="text-sm text-cafe mt-1">Fichas técnicas e historial de fórmulas</p>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        setMostrarFormNuevo(!mostrarFormNuevo);
                        setErrorNuevo('');
                    }}
                    className="btn-espresso"
                >
                    {mostrarFormNuevo ? <X size={16} /> : <UserPlus size={16} />}
                    <span>{mostrarFormNuevo ? 'Cancelar' : 'Nuevo Cliente'}</span>
                </button>
            </header>

            {/* Formulario colapsable de Nuevo Cliente */}
            {mostrarFormNuevo && (
                <form
                    onSubmit={handleCrearCliente}
                    className="bg-marfil border border-arena rounded-2xl p-6 space-y-4"
                >
                    <h2 className="text-base font-semibold text-carbon">Registrar Nuevo Cliente</h2>
                    {errorNuevo && (
                        <div className="flex items-center gap-2 bg-vino-bg text-vino text-xs p-3 rounded-lg">
                            <AlertCircle size={15} />
                            <span>{errorNuevo}</span>
                        </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-xs font-medium text-cafe">Nombre completo</label>
                            <input
                                type="text"
                                required
                                placeholder="Ej. Sofía Hernández"
                                value={nuevoNombre}
                                onChange={(e) => setNuevoNombre(e.target.value)}
                                className="input-editorial"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs font-medium text-cafe">Teléfono</label>
                            <input
                                type="tel"
                                placeholder="Ej. 5512345678"
                                value={nuevoTelefono}
                                onChange={(e) => setNuevoTelefono(e.target.value)}
                                className="input-editorial"
                            />
                        </div>
                    </div>
                    <div className="flex justify-end">
                        <button type="submit" disabled={guardandoCliente} className="btn-espresso">
                            {guardandoCliente ? 'Guardando...' : 'Guardar Cliente'}
                        </button>
                    </div>
                </form>
            )}

            {/* Buscador Rápido */}
            <div className="relative">
                <Search className="h-4 w-4 text-cafe-claro absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                    type="text"
                    className="w-full min-h-[48px] pl-11 pr-4 border border-arena rounded-xl bg-marfil text-sm text-carbon placeholder:text-cafe-claro focus:outline-none focus:border-espresso transition-colors"
                    placeholder="Buscar por nombre o teléfono..."
                    value={busqueda}
                    onChange={(e) => {
                        setBusqueda(e.target.value);
                        setCargandoClientes(true);
                        setErrorClientes('');
                    }}
                />
            </div>

            {/* Lista de Clientes */}
            <div className="space-y-3">
                {errorClientes ? (
                    <div role="alert" className="bg-vino-bg border border-vino/20 text-vino text-sm rounded-xl p-4">
                        {errorClientes}
                    </div>
                ) : cargandoClientes ? (
                    <p className="text-center text-sm text-cafe py-10">Cargando clientes...</p>
                ) : clientes.length === 0 ? (
                    <div className="bg-marfil border border-arena rounded-2xl p-8 text-center">
                        <p className="text-sm text-cafe">No se encontraron clientes con ese criterio.</p>
                    </div>
                ) : (
                    clientes.map((cliente) => {
                        const abierto = clienteExpandido === cliente.idCliente;
                        return (
                            <div
                                key={cliente.idCliente}
                                className="bg-marfil rounded-2xl border border-arena overflow-hidden transition-colors"
                            >
                                <div
                                    className="p-5 flex justify-between items-center cursor-pointer hover:bg-crema-suave/50 transition-colors"
                                    onClick={() => toggleHistorial(cliente.idCliente)}
                                >
                                    <div>
                                        <h3 className="font-semibold text-carbon text-base">{cliente.nombre}</h3>
                                        <p className="text-cafe text-xs flex items-center gap-1.5 mt-1 tabular-nums">
                                            <Phone size={12} className="text-cafe-claro" />
                                            <span>{cliente.telefono || 'Sin teléfono registrado'}</span>
                                        </p>
                                    </div>
                                    <div className="text-espresso bg-crema-suave border border-arena p-2 rounded-lg">
                                        {abierto ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                                    </div>
                                </div>

                                {/* Tarjeta Expandible: Historial de Fórmulas */}
                                {abierto && (
                                    <div className="bg-crema p-5 border-t border-arena">
                                        <h4 className="font-medium text-xs uppercase tracking-wider text-cafe flex items-center gap-2 mb-3.5">
                                            <History size={15} className="text-caramelo" />
                                            <span>Historial de Fórmulas</span>
                                        </h4>

                                        {errorHistorial ? (
                                            <p role="alert" className="text-xs text-vino">
                                                {errorHistorial}
                                            </p>
                                        ) : cargandoHistorial ? (
                                            <p className="text-xs text-cafe">Cargando fichas técnicas...</p>
                                        ) : historial.length === 0 ? (
                                            <p className="text-xs text-cafe bg-marfil p-4 rounded-xl border border-arena">
                                                No hay tintes registrados para este cliente aún.
                                            </p>
                                        ) : (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                                {historial.map((ficha) => (
                                                    <div
                                                        key={ficha.idFicha}
                                                        className="bg-marfil p-4 rounded-xl border border-arena space-y-2"
                                                    >
                                                        <div className="flex items-center justify-between border-b border-arena pb-2">
                              <span className="text-[11px] font-medium bg-crema-suave text-espresso border border-arena px-2.5 py-0.5 rounded-full tabular-nums">
                                {ficha.fechaAplicacion}
                              </span>
                                                            <span className="text-xs font-semibold text-caramelo">
                                Tono {ficha.tono}
                              </span>
                                                        </div>

                                                        <div className="text-xs text-carbon space-y-1 pt-0.5">
                                                            <p>
                                                                <span className="text-cafe">Marca:</span>{' '}
                                                                <span className="font-medium">{ficha.marcaTinte}</span>
                                                            </p>
                                                            <p>
                                                                <span className="text-cafe">Peróxido:</span>{' '}
                                                                <span className="font-medium">{ficha.volumenesPeroxido}</span>
                                                            </p>
                                                            {ficha.observaciones && (
                                                                <p className="text-cafe italic pt-1 border-t border-arena/60">
                                                                    “{ficha.observaciones}”
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}