import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type FormEvent,
    type KeyboardEvent,
} from 'react';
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
    Search,
    ScanLine,
    Minus,
    X as XIcon,
} from 'lucide-react';
import type { Html5Qrcode } from 'html5-qrcode';
import {
    buscarProductos,
    type CategoriaProducto,
    type ProductoDTO,
} from '../services/inventarioService';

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

interface AtencionDTO {
    clienteNombre: string;
    fecha: string;
    precioFinalCobrado: number;
    criterioDistribucion: string;
    serviciosRealizados: ServicioRealizadoItem[];
}

const API_BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api/v1').replace(/\/+$/, '');

type CategoriaCatalogo = CategoriaProducto | 'TODOS';
type TipoUso = 'INSUMO' | 'VENTA';

interface InsumoSeleccionado {
    producto: ProductoDTO;
    cantidad: number;
    tipoUso: TipoUso;
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
    return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function obtenerMensajeError(error: unknown, mensajePredeterminado: string): string {
    if (!axios.isAxiosError<unknown>(error)) {
        return mensajePredeterminado;
    }

    const data = error.response?.data;
    if (typeof data === 'string' && data.trim()) {
        return data;
    }
    if (!esObjeto(data)) {
        return mensajePredeterminado;
    }

    for (const campo of ['mensaje', 'message', 'detail']) {
        const mensaje = data[campo];
        if (typeof mensaje === 'string' && mensaje.trim()) {
            return mensaje;
        }
    }

    if (esObjeto(data.errores)) {
        const errores = Object.values(data.errores).filter(
            (mensaje): mensaje is string => typeof mensaje === 'string'
        );
        if (errores.length > 0) {
            return errores.join(' ');
        }
    }

    if (typeof data.error === 'string' && data.error.trim()) {
        return data.error;
    }

    return mensajePredeterminado;
}

const CATEGORIAS_PRODUCTO: { value: CategoriaCatalogo; label: string }[] = [
    { value: 'TODOS', label: 'Todas las categorías' },
    { value: 'TINTE', label: 'Tintes' },
    { value: 'MAQUILLAJE', label: 'Maquillaje' },
    { value: 'DULCE', label: 'Dulces' },
    { value: 'INSUMO', label: 'Insumos' },
];

export function RegistroServicioRealizado() {
    const [catalogo, setCatalogo] = useState<ServicioCatalogo[]>([]);
    const [registros, setRegistros] = useState<ServicioRealizadoItem[]>([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);

    const [servicioIdSeleccionado, setServicioIdSeleccionado] = useState<string>('');
    const [serviciosSeleccionados, setServiciosSeleccionados] = useState<ServicioCatalogo[]>([]);
    const [clienteNombre, setClienteNombre] = useState('');
    const [fecha, setFecha] = useState(() => new Date().toISOString().split('T')[0]);
    const [precioCobrado, setPrecioCobrado] = useState<string>('');
    const [motivoAjuste, setMotivoAjuste] = useState('');
    const [productosCatalogo, setProductosCatalogo] = useState<ProductoDTO[]>([]);
    const [categoriaProducto, setCategoriaProducto] = useState<CategoriaCatalogo>('TODOS');
    const [consultaProducto, setConsultaProducto] = useState('');
    const [insumosSeleccionados, setInsumosSeleccionados] = useState<InsumoSeleccionado[]>([]);
    const [buscandoProductos, setBuscandoProductos] = useState(false);
    const [errorCatalogo, setErrorCatalogo] = useState('');
    const [camaraActiva, setCamaraActiva] = useState(false);
    const [errorCamara, setErrorCamara] = useState('');
    const [error, setError] = useState('');
    const [exito, setExito] = useState('');
    const insumosRef = useRef<InsumoSeleccionado[]>([]);
    const lecturaProcesadaRef = useRef(false);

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
        void Promise.resolve().then(cargarDatos);
    }, [cargarDatos]);

    const agregarInsumo = useCallback((producto: ProductoDTO): boolean => {
        const cantidadActual = insumosRef.current.find(
            (item) => item.producto.idProducto === producto.idProducto
        )?.cantidad ?? 0;
        if (cantidadActual >= producto.stockActual) {
            setErrorCatalogo(
                producto.stockActual <= 0
                    ? `${producto.nombre} no tiene unidades disponibles.`
                    : `Stock insuficiente para agregar ${producto.nombre}.`
            );
            return false;
        }

        const seleccionado = insumosRef.current.find(
            (item) => item.producto.idProducto === producto.idProducto
        );
        const tipoUso: TipoUso =
            producto.esInsumoInterno === true || producto.esParaVenta !== true
                ? 'INSUMO'
                : 'VENTA';
        const nuevosInsumos = seleccionado
            ? insumosRef.current.map((item) =>
                item.producto.idProducto === producto.idProducto
                    ? { ...item, cantidad: item.cantidad + 1 }
                    : item
            )
            : [
                ...insumosRef.current,
                {
                    producto,
                    cantidad: 1,
                    tipoUso,
                },
            ];
        insumosRef.current = nuevosInsumos;
        setInsumosSeleccionados(nuevosInsumos);
        setErrorCatalogo('');
        return true;
    }, []);

    const buscarProductosCatalogo = useCallback(async (
        consulta: string,
        categoria: CategoriaCatalogo
    ): Promise<boolean> => {
        const q = consulta.trim();
        setBuscandoProductos(true);
        setErrorCatalogo('');
        try {
            const productosEncontrados = await buscarProductos(
                (localStorage.getItem('token') ?? '').trim(),
                {
                    q: q || undefined,
                    categoria: categoria === 'TODOS' ? undefined : categoria,
                }
            );
            setProductosCatalogo(productosEncontrados);

            const coincidenciaPorCodigo = q
                ? productosEncontrados.find((producto) => producto.codigoBarras?.trim() === q)
                : undefined;
            if (coincidenciaPorCodigo) {
                setProductosCatalogo([]);
                agregarInsumo(coincidenciaPorCodigo);
                return true;
            }
            return false;
        } catch (err) {
            console.error('Error al buscar productos para el servicio:', err);
            setErrorCatalogo('No se pudo cargar el catálogo de productos.');
            return false;
        } finally {
            setBuscandoProductos(false);
        }
    }, [agregarInsumo]);

    useEffect(() => {
        void Promise.resolve().then(() => buscarProductosCatalogo('', 'TODOS'));
    }, [buscarProductosCatalogo]);

    const handleProductoKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            event.stopPropagation();
            const consulta = consultaProducto;
            setConsultaProducto('');
            void buscarProductosCatalogo(consulta, categoriaProducto);
        }
    };

    const handleBuscarProducto = () => {
        const consulta = consultaProducto;
        setConsultaProducto('');
        void buscarProductosCatalogo(consulta, categoriaProducto);
    };

    const eliminarInsumo = (productoId: number) => {
        const nuevosInsumos = insumosRef.current.filter(
            (item) => item.producto.idProducto !== productoId
        );
        insumosRef.current = nuevosInsumos;
        setInsumosSeleccionados(nuevosInsumos);
    };

    const ajustarCantidadInsumo = (productoId: number, ajuste: number) => {
        const itemActual = insumosRef.current.find(
            (item) => item.producto.idProducto === productoId
        );
        if (!itemActual) {
            return;
        }
        const nuevaCantidad = itemActual.cantidad + ajuste;
        if (nuevaCantidad > itemActual.producto.stockActual) {
            setErrorCatalogo(`Stock insuficiente para ${itemActual.producto.nombre}.`);
            return;
        }

        const nuevosInsumos = nuevaCantidad < 1
            ? insumosRef.current.filter((item) => item.producto.idProducto !== productoId)
            : insumosRef.current.map((item) =>
                item.producto.idProducto === productoId
                    ? { ...item, cantidad: nuevaCantidad }
                    : item
            );
        insumosRef.current = nuevosInsumos;
        setInsumosSeleccionados(nuevosInsumos);
        setErrorCatalogo('');
    };

    useEffect(() => {
        if (!camaraActiva) {
            return;
        }

        let desmontando = false;
        let scanner: Html5Qrcode | null = null;
        let inicioScanner: Promise<null> | null = null;

        const detenerScanner = async () => {
            if (!scanner) {
                return;
            }
            if (inicioScanner) {
                await inicioScanner.catch(() => undefined);
            }
            if (scanner.isScanning) {
                await scanner.stop();
            }
            scanner.clear();
        };

        void Promise.resolve().then(async () => {
            try {
                const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import('html5-qrcode');
                if (desmontando) {
                    return;
                }
                scanner = new Html5Qrcode('servicio-camara-scanner', {
                    verbose: false,
                    formatsToSupport: [
                        Html5QrcodeSupportedFormats.EAN_13,
                        Html5QrcodeSupportedFormats.EAN_8,
                        Html5QrcodeSupportedFormats.UPC_A,
                        Html5QrcodeSupportedFormats.UPC_E,
                        Html5QrcodeSupportedFormats.CODE_128,
                        Html5QrcodeSupportedFormats.CODE_39,
                        Html5QrcodeSupportedFormats.ITF,
                    ],
                });

                if (!window.isSecureContext && window.location.hostname !== 'localhost') {
                    throw new Error('La cámara requiere una conexión segura (HTTPS).');
                }
                if (!navigator.mediaDevices?.getUserMedia) {
                    throw new Error('Este navegador no permite acceder a la cámara.');
                }

                const camaras = await Html5Qrcode.getCameras();
                if (desmontando) {
                    return;
                }
                if (camaras.length === 0) {
                    setErrorCamara('No se encontró una cámara disponible en este dispositivo.');
                    return;
                }

                lecturaProcesadaRef.current = false;
                inicioScanner = scanner.start(
                    { facingMode: 'environment' },
                    { fps: 10, qrbox: { width: 280, height: 120 } },
                    (codigo) => {
                        if (desmontando || lecturaProcesadaRef.current) {
                            return;
                        }
                        lecturaProcesadaRef.current = true;
                        setCamaraActiva(false);
                        setErrorCamara('');
                        setConsultaProducto('');
                        void buscarProductosCatalogo(codigo, 'TODOS').then((encontrado) => {
                            if (!encontrado) {
                                setErrorCatalogo(`No se encontró el código escaneado: ${codigo}`);
                            }
                        });
                    },
                    () => undefined
                );
                await inicioScanner;
                if (desmontando) {
                    await detenerScanner();
                }
            } catch (err) {
                if (desmontando) {
                    return;
                }
                const errorNombre = err instanceof Error ? err.name : '';
                const detalle = err instanceof Error ? err.message : '';
                setErrorCamara(
                    errorNombre === 'NotAllowedError' || /permission|denied/i.test(detalle)
                        ? 'Se negó el permiso para usar la cámara. Habilítalo en el navegador e inténtalo de nuevo.'
                        : detalle || 'No se pudo iniciar la cámara. Verifica que esté disponible y no esté en uso.'
                );
            }
        });

        return () => {
            desmontando = true;
            void detenerScanner().catch((err: unknown) => {
                console.error('No se pudo detener correctamente el escáner:', err);
            });
        };
    }, [camaraActiva, buscarProductosCatalogo]);

    const handleSeleccionarServicio = (idStr: string) => {
        setServicioIdSeleccionado(idStr);
        setError('');
        setExito('');
    };

    const agregarServicio = () => {
        const servicio = catalogo.find(
            (item) => String(item.idServicio) === servicioIdSeleccionado
        );
        if (!servicio) {
            setError('Selecciona un servicio del catálogo.');
            return;
        }

        if (serviciosSeleccionados.some((item) => item.idServicio === servicio.idServicio)) {
            setError('Ese servicio ya está agregado a la atención.');
            return;
        }

        const nuevosServicios = [...serviciosSeleccionados, servicio];
        setServiciosSeleccionados(nuevosServicios);
        setPrecioCobrado(
            nuevosServicios.reduce((total, item) => total + item.precioBase, 0).toFixed(2)
        );
        setServicioIdSeleccionado('');
        setError('');
        setExito('');
    };

    const quitarServicio = (idServicio: number) => {
        const nuevosServicios = serviciosSeleccionados.filter(
            (item) => item.idServicio !== idServicio
        );
        setServiciosSeleccionados(nuevosServicios);
        setPrecioCobrado(
            nuevosServicios.reduce((total, item) => total + item.precioBase, 0).toFixed(2)
        );
    };

    const cambiarTipoUso = (productoId: number, tipoUso: TipoUso) => {
        const nuevosInsumos = insumosRef.current.map((item) =>
            item.producto.idProducto === productoId ? { ...item, tipoUso } : item
        );
        insumosRef.current = nuevosInsumos;
        setInsumosSeleccionados(nuevosInsumos);
    };

    const subtotalBaseServicios = serviciosSeleccionados.reduce(
        (total, servicio) => total + servicio.precioBase,
        0
    );
    const subtotalProductosVenta = insumosSeleccionados.reduce(
        (total, item) => total + (item.tipoUso === 'VENTA' ? (item.producto.precioVenta ?? 0) * item.cantidad : 0),
        0
    );
    const totalReferencia = subtotalBaseServicios + subtotalProductosVenta;
    const montoNumerico = parseFloat(precioCobrado);
    const diferenciaPrecio =
        !Number.isNaN(montoNumerico) && serviciosSeleccionados.length > 0
            ? Number((montoNumerico - totalReferencia).toFixed(2))
            : 0;

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        setExito('');

        if (serviciosSeleccionados.length === 0) {
            setError('Agrega al menos un servicio a la atención.');
            return;
        }

        const cobroFinal = parseFloat(precioCobrado);
        if (Number.isNaN(cobroFinal) || cobroFinal <= 0) {
            setError('Ingresa un precio cobrado válido mayor a $0.00.');
            return;
        }

        setGuardando(true);
        try {
            const insumosRegistrados = [...insumosSeleccionados];
            const res = await axios.post<AtencionDTO>(
                `${API_BASE}/servicios-realizados/atencion`,
                {
                    clienteNombre: clienteNombre.trim() || null,
                    serviciosIds: serviciosSeleccionados.map((servicio) => servicio.idServicio),
                    fecha,
                    precioFinalCobrado: Number(cobroFinal.toFixed(2)),
                    motivoAjuste: motivoAjuste.trim() || null,
                    insumosUsados: insumosSeleccionados.map((item) => ({
                        productoId: item.producto.idProducto,
                        cantidad: item.cantidad,
                        tipoUso: item.tipoUso,
                    })),
                },
                { headers: getHeaders() }
            );

            setRegistros((prev) => [...res.data.serviciosRealizados, ...prev]);
            setProductosCatalogo((prev) =>
                prev.map((producto) => {
                    const insumo = insumosRegistrados.find(
                        (item) => item.producto.idProducto === producto.idProducto
                    );
                    if (!insumo) {
                        return producto;
                    }
                    const stockActualizado = Math.max(0, producto.stockActual - insumo.cantidad);
                    return {
                        ...producto,
                        stockActual: stockActualizado,
                        alertaStockBajo: stockActualizado <= producto.stockMinimo,
                    };
                })
            );
            setServiciosSeleccionados([]);
            setServicioIdSeleccionado('');
            setClienteNombre('');
            setMotivoAjuste('');
            insumosRef.current = [];
            setInsumosSeleccionados([]);
            setCamaraActiva(false);
            setPrecioCobrado('');
            setExito(
                `Atención registrada para ${res.data.clienteNombre} con ${res.data.serviciosRealizados.length} ${
                    res.data.serviciosRealizados.length === 1 ? 'servicio' : 'servicios'
                } por $${res.data.precioFinalCobrado.toFixed(2)}.`
            );
            setConsultaProducto('');
            void buscarProductosCatalogo('', categoriaProducto);
        } catch (err) {
            console.error('Error al guardar servicio realizado:', err);
            const mensajePredeterminado =
                axios.isAxiosError(err) && err.response?.status === 409
                    ? 'Stock insuficiente para uno o más productos. Ajusta las cantidades del carrito e inténtalo de nuevo.'
                    : 'No se pudo registrar la atención.';
            setError(obtenerMensajeError(err, mensajePredeterminado));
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
                        Acumula los servicios realizados, agrega productos y define el precio final cobrado.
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

                <div className="space-y-2">
                    <label className="block text-xs font-medium text-cafe">Servicios realizados</label>
                    <div className="flex gap-2">
                        <select
                            value={servicioIdSeleccionado}
                            onChange={(event) => handleSeleccionarServicio(event.target.value)}
                            className="input-editorial min-h-[46px] flex-1"
                        >
                            <option value="">Selecciona un servicio...</option>
                            {catalogo.map((srv) => (
                                <option
                                    key={srv.idServicio}
                                    value={srv.idServicio}
                                    disabled={serviciosSeleccionados.some(
                                        (seleccionado) => seleccionado.idServicio === srv.idServicio
                                    )}
                                >
                                    {srv.nombre} — Base ${srv.precioBase.toFixed(2)}
                                </option>
                            ))}
                        </select>
                        <button
                            type="button"
                            onClick={agregarServicio}
                            disabled={!servicioIdSeleccionado || guardando}
                            aria-label="Agregar servicio a la atención"
                            className="w-12 min-h-[46px] shrink-0 rounded-lg bg-espresso text-crema flex items-center justify-center hover:bg-espresso/90 disabled:opacity-40"
                        >
                            <Plus size={17} />
                        </button>
                    </div>
                    {serviciosSeleccionados.length > 0 && (
                        <div className="space-y-2 rounded-lg border border-arena bg-crema p-3">
                            {serviciosSeleccionados.map((servicio) => (
                                <div
                                    key={servicio.idServicio}
                                    className="flex items-center justify-between gap-3 text-xs"
                                >
                                    <span className="min-w-0 truncate text-carbon">{servicio.nombre}</span>
                                    <div className="flex items-center gap-2 shrink-0">
                                        <span className="font-medium tabular-nums">
                                            ${servicio.precioBase.toFixed(2)}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => quitarServicio(servicio.idServicio)}
                                            disabled={guardando}
                                            aria-label={`Quitar ${servicio.nombre}`}
                                            className="p-1 text-vino hover:bg-vino-bg rounded"
                                        >
                                            <XIcon size={14} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                            <div className="flex items-center justify-between border-t border-arena pt-2 text-xs font-semibold">
                                <span>Subtotal base de servicios</span>
                                <span className="tabular-nums">${subtotalBaseServicios.toFixed(2)}</span>
                            </div>
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-cafe">Clienta (opcional)</label>
                        <div className="relative">
                            <User
                                size={14}
                                className="text-cafe-claro absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            />
                            <input
                                type="text"
                                placeholder="Ej. Valeria Ruiz"
                                value={clienteNombre}
                                onChange={(event) => setClienteNombre(event.target.value)}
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

                {/* Resumen de referencia y precio final */}
                <div className="p-4 rounded-xl bg-crema border border-arena space-y-3">
                    <div className="flex items-center justify-between text-xs">
                        <span className="text-cafe font-medium">Subtotal base de servicios:</span>
                        <span className="font-semibold text-carbon tabular-nums">
                            ${subtotalBaseServicios.toFixed(2)}
                        </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                        <span className="text-cafe font-medium">Productos marcados como Venta:</span>
                        <span className="font-semibold text-carbon tabular-nums">
                            ${subtotalProductosVenta.toFixed(2)}
                        </span>
                    </div>
                    <div className="flex items-center justify-between border-t border-arena pt-2 text-xs font-semibold">
                        <span>Total de referencia:</span>
                        <span className="tabular-nums">${totalReferencia.toFixed(2)}</span>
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

                    {serviciosSeleccionados.length > 0 && !Number.isNaN(montoNumerico) && (
                        <div className="flex items-center justify-between pt-1 text-xs tabular-nums">
                            <span className="text-cafe">Ajuste vs. total de referencia:</span>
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
                  Precio de referencia exacto
                </span>
                            )}
                        </div>
                    )}
                </div>

                <section className="rounded-xl border border-arena bg-crema-suave p-4 space-y-3.5">
                    <div>
                        <h3 className="text-sm font-semibold text-carbon flex items-center gap-2">
                            <ScanLine size={16} className="text-caramelo" />
                            Escanear o elegir productos / insumos
                        </h3>
                        <p className="text-xs text-cafe mt-1">
                            Escanea el código de barras o busca por nombre y agrega lo utilizado.
                        </p>
                    </div>

                    <div className="space-y-2.5">
                        <label htmlFor="categoria-producto-servicio" className="block text-xs font-medium text-cafe">
                            Categoría
                        </label>
                        <select
                            id="categoria-producto-servicio"
                            value={categoriaProducto}
                            onChange={(event) => {
                                const categoria = CATEGORIAS_PRODUCTO.find(
                                    (opcion) => opcion.value === event.target.value
                                )?.value ?? 'TODOS';
                                setCategoriaProducto(categoria);
                                void buscarProductosCatalogo(consultaProducto, categoria);
                            }}
                            className="input-editorial min-h-[42px]"
                        >
                            {CATEGORIAS_PRODUCTO.map((categoria) => (
                                <option key={categoria.value} value={categoria.value}>
                                    {categoria.label}
                                </option>
                            ))}
                        </select>

                        <div className="flex gap-2">
                            <label htmlFor="buscar-producto-servicio" className="sr-only">
                                Buscar o escanear producto por nombre o código de barras
                            </label>
                            <input
                                id="buscar-producto-servicio"
                                type="search"
                                value={consultaProducto}
                                onChange={(event) => setConsultaProducto(event.target.value)}
                                onKeyDown={handleProductoKeyDown}
                                onFocus={(event) => event.currentTarget.select()}
                                autoComplete="off"
                                placeholder="Código de barras o nombre"
                                className="input-editorial min-h-[42px] flex-1"
                            />
                            <button
                                type="button"
                                disabled={buscandoProductos}
                                onClick={handleBuscarProducto}
                                aria-label="Buscar producto"
                                className="w-11 min-h-[42px] shrink-0 rounded-lg bg-espresso text-crema flex items-center justify-center hover:bg-espresso/90 disabled:opacity-50"
                            >
                                <Search size={16} />
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setErrorCamara('');
                                    setCamaraActiva((activa) => !activa);
                                }}
                                aria-label={camaraActiva ? 'Cerrar cámara' : 'Escanear con cámara'}
                                title={camaraActiva ? 'Cerrar cámara' : 'Escanear con cámara'}
                                className={`w-11 min-h-[42px] shrink-0 rounded-lg border flex items-center justify-center transition-colors ${
                                    camaraActiva
                                        ? 'border-vino bg-vino-bg text-vino'
                                        : 'border-arena bg-marfil text-espresso hover:bg-crema'
                                }`}
                            >
                                {camaraActiva ? <XIcon size={16} /> : <ScanLine size={17} />}
                            </button>
                        </div>
                    </div>

                    {(camaraActiva || errorCamara) && (
                        <div className="rounded-lg border border-arena bg-marfil p-3 space-y-2">
                            {camaraActiva && (
                                <>
                                    <div className="flex items-center justify-between gap-3">
                                        <p className="text-xs font-medium text-carbon">Escáner de código de barras</p>
                                        <button
                                            type="button"
                                            onClick={() => setCamaraActiva(false)}
                                            className="text-xs text-cafe hover:text-carbon"
                                        >
                                            Cerrar visor
                                        </button>
                                    </div>
                                    <div
                                        id="servicio-camara-scanner"
                                        className="w-full overflow-hidden rounded-md"
                                    />
                                </>
                            )}
                            {errorCamara && (
                                <p className="text-xs text-vino" role="alert">{errorCamara}</p>
                            )}
                        </div>
                    )}

                    {errorCatalogo && (
                        <p className="text-xs text-vino" role="alert">{errorCatalogo}</p>
                    )}

                    {buscandoProductos ? (
                        <p className="text-xs text-cafe">Buscando en el catálogo...</p>
                    ) : productosCatalogo.length > 0 ? (
                        <div className="max-h-48 overflow-y-auto space-y-2">
                            {productosCatalogo.map((producto) => (
                                <div
                                    key={producto.idProducto}
                                    className="flex items-center justify-between gap-3 rounded-lg border border-arena bg-marfil p-3"
                                >
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold text-carbon truncate">{producto.nombre}</p>
                                        <p className="text-[11px] text-cafe mt-0.5">
                                            {producto.nombreCategoria ?? 'Sin categoría'}
                                            {producto.codigoBarras ? ` · ${producto.codigoBarras}` : ''}
                                            {producto.categoria === 'TINTE' && producto.tono ? ` · Tono ${producto.tono}` : ''}
                                        </p>
                                        <p className={`text-[11px] mt-0.5 ${
                                            producto.stockActual <= producto.stockMinimo
                                                ? 'text-terracota'
                                                : 'text-cafe'
                                        }`}>
                                            Stock disponible: {producto.stockActual}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        disabled={
                                            producto.stockActual <= 0 ||
                                            (insumosSeleccionados.find(
                                                (item) => item.producto.idProducto === producto.idProducto
                                            )?.cantidad ?? 0) >= producto.stockActual
                                        }
                                        onClick={() => agregarInsumo(producto)}
                                        aria-label={`Agregar ${producto.nombre}`}
                                        className="w-8 h-8 shrink-0 rounded-lg border border-arena text-espresso flex items-center justify-center hover:bg-espresso hover:text-crema disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        <Plus size={16} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-xs text-cafe">No hay productos que coincidan con la búsqueda.</p>
                    )}

                    {insumosSeleccionados.length > 0 && (
                        <div className="space-y-2 border-t border-arena pt-3">
                            <p className="text-xs font-semibold text-carbon">Productos seleccionados</p>
                            {insumosSeleccionados.map(({ producto, cantidad, tipoUso }) => (
                                <div
                                    key={producto.idProducto}
                                    className="flex items-center justify-between gap-3 rounded-lg border border-arena bg-marfil p-3"
                                >
                                    <div className="min-w-0">
                                        <p className="text-xs font-medium text-carbon truncate">{producto.nombre}</p>
                                        <p className="text-[11px] text-cafe">
                                            {cantidad} de {producto.stockActual} disponible(s)
                                        </p>
                                        <p className="text-[11px] text-cafe">
                                            Precio de venta: ${(producto.precioVenta ?? 0).toFixed(2)}
                                        </p>
                                        <label className="sr-only" htmlFor={`tipo-uso-${producto.idProducto}`}>
                                            Tipo de uso de {producto.nombre}
                                        </label>
                                        <select
                                            id={`tipo-uso-${producto.idProducto}`}
                                            value={tipoUso}
                                            onChange={(event) => cambiarTipoUso(
                                                producto.idProducto,
                                                event.target.value === 'VENTA' ? 'VENTA' : 'INSUMO'
                                            )}
                                            className="mt-1 min-h-[30px] w-full max-w-[140px] rounded-md border border-arena bg-crema px-2 text-[11px] text-carbon"
                                        >
                                            <option value="INSUMO">Insumo</option>
                                            <option value="VENTA">Venta</option>
                                        </select>
                                        {producto.categoria === 'TINTE' && producto.tono && (
                                            <p className="text-[11px] text-cafe">Tono {producto.tono}</p>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => ajustarCantidadInsumo(producto.idProducto, -1)}
                                            aria-label={`Reducir cantidad de ${producto.nombre}`}
                                            className="w-8 h-8 rounded-lg border border-arena text-cafe flex items-center justify-center hover:bg-crema"
                                        >
                                            <Minus size={14} />
                                        </button>
                                        <span className="w-6 text-center text-xs font-semibold tabular-nums">{cantidad}</span>
                                        <button
                                            type="button"
                                            onClick={() => ajustarCantidadInsumo(producto.idProducto, 1)}
                                            disabled={cantidad >= producto.stockActual}
                                            aria-label={`Aumentar cantidad de ${producto.nombre}`}
                                            className="w-8 h-8 rounded-lg border border-arena text-espresso flex items-center justify-center hover:bg-crema disabled:opacity-40 disabled:cursor-not-allowed"
                                        >
                                            <Plus size={14} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => eliminarInsumo(producto.idProducto)}
                                            aria-label={`Eliminar ${producto.nombre} de la selección`}
                                            className="w-8 h-8 rounded-lg border border-arena text-vino flex items-center justify-center hover:bg-vino-bg"
                                        >
                                            <XIcon size={14} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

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