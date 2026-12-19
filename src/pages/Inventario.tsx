import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Package,
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  LayoutGrid,
  Loader2,
  Plus,
  ScanLine,
  Search,
  X,
} from 'lucide-react';
import { BarcodeScannerModal } from '../components/BarcodeScannerModal';
import { ChecklistResurtidoMovil } from '../components/ChecklistResurtidoMovil';
import {
  buscarProductos,
  crearProducto,
  obtenerCategorias,
  registrarResurtido,
  registrarEntradaStock,
  type CategoriaDTO,
  type CategoriaProducto,
  type CrearProductoPayload,
  type ProductoDTO,
} from '../services/inventarioService';

type CategoriaFiltro = CategoriaProducto | 'TODOS';
type ModalInventario = 'producto' | 'entrada' | null;

interface FormularioProducto {
  idCategoria: string;
  categoria: CategoriaProducto | '';
  codigoSku: string;
  nombre: string;
  codigoBarras: string;
  tono: string;
  precioCompraActual: string;
  precioVenta: string;
  stockMinimo: string;
  esInsumoInterno: boolean;
  esParaVenta: boolean;
}

function crearFormularioProducto(
  codigoBarras = '',
  categoria: CategoriaProducto | '' = ''
): FormularioProducto {
  return {
    idCategoria: '',
    categoria,
    codigoSku: '',
    nombre: '',
    codigoBarras,
    tono: '',
    precioCompraActual: '',
    precioVenta: '',
    stockMinimo: '0',
    esInsumoInterno: categoria === 'TINTE' || categoria === 'INSUMO',
    esParaVenta: categoria === 'MAQUILLAJE' || categoria === 'DULCE',
  };
}

const CATEGORIAS: { value: CategoriaFiltro; label: string }[] = [
  { value: 'TODOS', label: 'Todos' },
  { value: 'TINTE', label: 'Tintes' },
  { value: 'MAQUILLAJE', label: 'Maquillaje' },
  { value: 'DULCE', label: 'Dulces' },
  { value: 'INSUMO', label: 'Insumos' },
];

function Inventario() {
  const [productos, setProductos] = useState<ProductoDTO[]>([]);
  const [vista, setVista] = useState<'catalogo' | 'resurtido'>('catalogo');
  const [cargando, setCargando] = useState(true);
  const [categoriaActiva, setCategoriaActiva] = useState<CategoriaFiltro>('TODOS');
  const [busqueda, setBusqueda] = useState('');
  const [busquedaAplicada, setBusquedaAplicada] = useState('');
  const [categorias, setCategorias] = useState<CategoriaDTO[]>([]);
  const [cargandoCategorias, setCargandoCategorias] = useState(true);
  const [surtidoEnCursoId, setSurtidoEnCursoId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(
      null
  );
  const [modal, setModal] = useState<ModalInventario>(null);
  const [scannerAbierto, setScannerAbierto] = useState(false);
  const [buscandoCodigo, setBuscandoCodigo] = useState(false);
  const [guardandoModal, setGuardandoModal] = useState(false);
  const [errorModal, setErrorModal] = useState('');
  const [formularioProducto, setFormularioProducto] = useState<FormularioProducto>(
    () => crearFormularioProducto()
  );
  const [productoEntrada, setProductoEntrada] = useState<ProductoDTO | null>(null);
  const [cantidadEntrada, setCantidadEntrada] = useState('');

  const token = localStorage.getItem('token') ?? '';

  const cargarProductos = useCallback(async (
    consulta = busquedaAplicada,
    categoria = categoriaActiva
  ) => {
    setCargando(true);
    try {
      const data = await buscarProductos(token, {
        q: consulta || undefined,
        categoria: categoria === 'TODOS' ? undefined : categoria,
      });
      setProductos(data);
      return true;
    } catch (error) {
      console.error('Error al cargar productos:', error);
      setFeedback({
        tipo: 'error',
        texto: 'No se pudo cargar el inventario. Verifica el backend o tu sesión.',
      });
      return false;
    } finally {
      setCargando(false);
    }
  }, [token, busquedaAplicada, categoriaActiva]);

  const cargarCategorias = useCallback(async () => {
    try {
      setCategorias(await obtenerCategorias(token));
    } catch (error) {
      console.error('Error al cargar categorías de inventario:', error);
      setFeedback({
        tipo: 'error',
        texto: 'No se pudieron cargar las categorías para dar de alta productos.',
      });
    } finally {
      setCargandoCategorias(false);
    }
  }, [token]);

  useEffect(() => {
    if (vista === 'catalogo') {
      void Promise.resolve().then(() => cargarProductos());
    }
  }, [vista, cargarProductos]);

  useEffect(() => {
    void Promise.resolve().then(cargarCategorias);
  }, [cargarCategorias]);

  const handleBuscar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const consulta = busqueda.trim();
    setBusqueda('');
    if (consulta === busquedaAplicada) {
      void cargarProductos();
    } else {
      setBusquedaAplicada(consulta);
    }
  };

  const abrirAltaProducto = () => {
    setVista('catalogo');
    setErrorModal('');
    setFormularioProducto(
      crearFormularioProducto(
        '',
        categoriaActiva === 'TODOS' ? '' : categoriaActiva
      )
    );
    setModal('producto');
  };

  const cerrarScanner = useCallback(() => setScannerAbierto(false), []);

  const buscarCodigoEscaneado = useCallback(async (codigoLeido: string) => {
    const codigoBarras = codigoLeido.trim();
    if (!codigoBarras) {
      return;
    }

    setBuscandoCodigo(true);
    setFeedback(null);
    try {
      const encontrados = await buscarProductos(token, { q: codigoBarras });
      const existente = encontrados.find(
        (producto) => producto.codigoBarras?.trim() === codigoBarras
      );

      if (existente) {
        const categoria = existente.categoria ?? 'TODOS';
        setCategoriaActiva(categoria);
        setBusqueda(codigoBarras);
        setBusquedaAplicada(codigoBarras);
        setProductoEntrada(existente);
        setCantidadEntrada('');
        setErrorModal('');
        setModal('entrada');
      } else {
        setFormularioProducto(
          crearFormularioProducto(
            codigoBarras,
            categoriaActiva === 'TODOS' ? '' : categoriaActiva
          )
        );
        setErrorModal('');
        setModal('producto');
      }
    } catch (error) {
      console.error('Error al buscar el código escaneado:', error);
      setFeedback({
        tipo: 'error',
        texto: error instanceof Error ? error.message : 'No se pudo consultar el código de barras.',
      });
    } finally {
      setBuscandoCodigo(false);
    }
  }, [categoriaActiva, token]);

  const guardarProducto = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorModal('');

    const idCategoria = Number(formularioProducto.idCategoria);
    const categoria = formularioProducto.categoria;
    const precioCompraActual = Number(formularioProducto.precioCompraActual);
    const precioVenta = Number(formularioProducto.precioVenta);
    const stockMinimo = Number(formularioProducto.stockMinimo);

    if (!Number.isInteger(idCategoria) || idCategoria <= 0 || !categoria) {
      setErrorModal('Selecciona la categoría del producto y su categoría de inventario.');
      return;
    }
    if (
      !Number.isFinite(precioCompraActual) ||
      !Number.isFinite(precioVenta) ||
      !Number.isInteger(stockMinimo) ||
      stockMinimo < 0
    ) {
      setErrorModal('Revisa los precios y el stock mínimo ingresados.');
      return;
    }

    const payload: CrearProductoPayload = {
      idCategoria,
      categoria,
      codigoSku: formularioProducto.codigoSku.trim(),
      nombre: formularioProducto.nombre.trim(),
      codigoBarras: formularioProducto.codigoBarras.trim() || null,
      tono: categoria === 'TINTE' ? formularioProducto.tono.trim() || null : null,
      precioCompraActual,
      precioVenta,
      stockMinimo,
      esInsumoInterno: formularioProducto.esInsumoInterno,
      esParaVenta: formularioProducto.esParaVenta,
    };

    setGuardandoModal(true);
    setFeedback(null);
    try {
      const creado = await crearProducto(token, payload);
      const categoriaRefresco = creado.categoria ?? categoria;
      const busquedaRefresco = creado.codigoBarras ?? '';
      setModal(null);
      setFormularioProducto(crearFormularioProducto());
      setCategoriaActiva(categoriaRefresco);
      setBusqueda(busquedaRefresco);
      setBusquedaAplicada(busquedaRefresco);
      const catalogoActualizado = await cargarProductos(busquedaRefresco, categoriaRefresco);
      if (catalogoActualizado) {
        setFeedback({
          tipo: 'ok',
          texto: `Producto "${creado.nombre}" creado correctamente.`,
        });
      }
    } catch (error) {
      console.error('Error al crear producto:', error);
      setErrorModal(
        error instanceof Error
          ? error.message
          : 'No se pudo crear el producto. Revisa los datos e inténtalo nuevamente.'
      );
    } finally {
      setGuardandoModal(false);
    }
  };

  const guardarEntradaStock = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorModal('');
    if (!productoEntrada) {
      setErrorModal('No se seleccionó un producto para resurtir.');
      return;
    }

    const cantidad = Number(cantidadEntrada);
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      setErrorModal('Ingresa una cantidad entera mayor a cero.');
      return;
    }

    setGuardandoModal(true);
    setFeedback(null);
    try {
      const productoActualizado = await registrarEntradaStock(
        productoEntrada.idProducto,
        { cantidad },
        token
      );
      const categoriaRefresco = productoActualizado.categoria ?? productoEntrada.categoria ?? 'TODOS';
      const busquedaRefresco =
        productoActualizado.codigoBarras ?? productoEntrada.codigoBarras ?? '';
      setModal(null);
      setProductoEntrada(null);
      setCantidadEntrada('');
      setCategoriaActiva(categoriaRefresco);
      setBusqueda(busquedaRefresco);
      setBusquedaAplicada(busquedaRefresco);
      const catalogoActualizado = await cargarProductos(busquedaRefresco, categoriaRefresco);
      if (catalogoActualizado) {
        setFeedback({
          tipo: 'ok',
          texto: `Entrada de ${cantidad} ${cantidad === 1 ? 'pieza' : 'piezas'} registrada para "${productoActualizado.nombre}".`,
        });
      }
    } catch (error) {
      console.error('Error al registrar entrada de stock:', error);
      setErrorModal(
        error instanceof Error
          ? error.message
          : 'No se pudo registrar la entrada de stock.'
      );
    } finally {
      setGuardandoModal(false);
    }
  };

  const surtirRapido = async (idProducto: number) => {
    setSurtidoEnCursoId(idProducto);
    setFeedback(null);
    try {
      await registrarResurtido(
          idProducto,
          { cantidadAgregada: 1, registrarEgreso: false },
          token
      );
      const datosActualizados = await cargarProductos();
      if (datosActualizados) {
        setFeedback({ tipo: 'ok', texto: 'Stock actualizado (+1 unidad).' });
      }
    } catch (error) {
      console.error('Error al resurtir producto:', error);
      setFeedback({
        tipo: 'error',
        texto:
            error instanceof Error
                ? error.message
                : 'No se pudo registrar el resurtido rápido.',
      });
    } finally {
      setSurtidoEnCursoId(null);
    }
  };

  return (
      <div className="space-y-8 pb-16">
        {/* Encabezado minimalista con selector segmentado */}
        <header className="border-b border-arena pb-5 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-caramelo font-medium">
              Insumos & Productos
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold text-carbon tracking-tight mt-1 flex items-center gap-2.5">
              <Package className="w-6 h-6 text-espresso" strokeWidth={1.8} />
              <span>Inventario</span>
            </h1>
            <p className="text-sm text-cafe mt-1">Control de existencias y reposición rápida</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <div className="inline-flex bg-crema-suave border border-arena rounded-xl p-1 gap-1">
              <button
                  type="button"
                  onClick={() => setVista('catalogo')}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      vista === 'catalogo'
                          ? 'bg-espresso text-crema'
                          : 'text-cafe hover:text-carbon'
                  }`}
              >
                <LayoutGrid size={15} />
                <span>Catálogo</span>
              </button>
              <button
                  type="button"
                  onClick={() => setVista('resurtido')}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      vista === 'resurtido'
                          ? 'bg-espresso text-crema'
                          : 'text-cafe hover:text-carbon'
                  }`}
              >
                <ClipboardCheck size={15} />
                <span>Checklist Resurtido</span>
              </button>
            </div>
            <button
                type="button"
                onClick={abrirAltaProducto}
                className="btn-espresso min-h-[42px] px-4"
            >
              <Plus size={16} />
              <span>Nuevo Producto</span>
            </button>
          </div>
        </header>

        {/* Contenido */}
        <div className="space-y-5">
          {feedback && vista === 'catalogo' && (
              <div
                  className={`rounded-xl px-4 py-3 text-xs font-medium border flex items-center gap-2 ${
                      feedback.tipo === 'ok'
                          ? 'bg-oliva-bg text-oliva border-oliva/20'
                          : 'bg-vino-bg text-vino border-vino/20'
                  }`}
              >
                {feedback.tipo === 'ok' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
                <span>{feedback.texto}</span>
              </div>
          )}

          {vista === 'resurtido' ? (
              <ChecklistResurtidoMovil token={token} />
          ) : (
            <>
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2" role="tablist" aria-label="Categorías de inventario">
                  {CATEGORIAS.map((categoria) => (
                    <button
                      key={categoria.value}
                      type="button"
                      role="tab"
                      aria-selected={categoriaActiva === categoria.value}
                      onClick={() => setCategoriaActiva(categoria.value)}
                      className={`rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${
                        categoriaActiva === categoria.value
                          ? 'border-espresso bg-espresso text-crema'
                          : 'border-arena bg-marfil text-cafe hover:border-champagne hover:text-carbon'
                      }`}
                    >
                      {categoria.label}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleBuscar} className="flex flex-col sm:flex-row gap-2">
                  <label htmlFor="inventario-busqueda" className="sr-only">
                    Buscar producto por nombre o código de barras
                  </label>
                  <div className="relative flex-1">
                    <Search
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cafe-claro pointer-events-none"
                    />
                    <input
                      id="inventario-busqueda"
                      type="search"
                      value={busqueda}
                      onChange={(event) => setBusqueda(event.target.value)}
                      onFocus={(event) => event.currentTarget.select()}
                      autoComplete="off"
                      placeholder="Escanea o escribe nombre / código de barras"
                      className="input-editorial min-h-[46px] pl-10"
                    />
                  </div>
                  <button type="submit" className="btn-espresso min-h-[46px] px-5">
                    <Search size={16} />
                    <span>Buscar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScannerAbierto(true)}
                    disabled={buscandoCodigo}
                    aria-label="Escanear código de barras con la cámara"
                    title="Escanear código de barras"
                    className="min-h-[46px] min-w-[46px] rounded-lg border border-arena bg-marfil text-espresso flex items-center justify-center hover:bg-crema disabled:opacity-50"
                  >
                    {buscandoCodigo ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <ScanLine size={17} />
                    )}
                  </button>
                </form>
              </div>

              {cargando ? (
              <p className="text-center text-cafe py-12 text-sm">Cargando productos...</p>
          ) : productos.length === 0 ? (
              <div className="bg-marfil border border-arena rounded-2xl p-8 text-center">
                <p className="text-sm text-cafe">
                  No se encontraron productos para esta categoría o búsqueda.
                </p>
              </div>
          ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {productos.map((producto) => {
                  const estaSurtidoCargando = surtidoEnCursoId === producto.idProducto;
                  return (
                      <div
                          key={producto.idProducto}
                          className="bg-marfil p-5 rounded-2xl border border-arena flex justify-between items-center gap-4 hover:border-champagne transition-colors"
                      >
                        <div className="min-w-0">
                          <h3 className="font-semibold text-carbon text-base truncate">
                            {producto.nombre}
                          </h3>
                          <p className="text-cafe text-xs mt-1 mb-3 tabular-nums">
                            SKU: {producto.codigoSku ?? 'N/A'} • $
                            {producto.precioVenta != null ? producto.precioVenta.toFixed(2) : '0.00'}
                          </p>
                          {producto.codigoBarras && (
                            <p className="text-cafe text-xs mb-2 tabular-nums">
                              Código de barras: {producto.codigoBarras}
                            </p>
                          )}
                          {producto.categoria === 'TINTE' && producto.tono && (
                            <p className="text-cafe text-xs mb-3">
                              Tono: {producto.tono}
                            </p>
                          )}

                          {producto.alertaStockBajo ? (
                              <span className="inline-flex items-center gap-1.5 bg-terracota-bg text-terracota text-xs font-medium px-2.5 py-1 rounded-full tabular-nums">
                        <AlertCircle size={13} />
                        Stock bajo ({producto.stockActual} disp.)
                      </span>
                          ) : (
                              <span className="inline-flex items-center gap-1.5 bg-oliva-bg text-oliva text-xs font-medium px-2.5 py-1 rounded-full tabular-nums">
                        <CheckCircle2 size={13} />
                        Stock OK ({producto.stockActual} disp.)
                      </span>
                          )}
                        </div>

                        <button
                            type="button"
                            disabled={estaSurtidoCargando}
                            onClick={() => surtirRapido(producto.idProducto)}
                            title="Agregar 1 unidad al stock"
                            className="w-11 h-11 rounded-xl bg-crema-suave border border-arena text-espresso flex justify-center items-center hover:bg-espresso hover:text-crema hover:border-espresso transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                        >
                          {estaSurtidoCargando ? (
                              <Loader2 size={17} className="animate-spin" />
                          ) : (
                              <Plus size={18} />
                          )}
                        </button>
                      </div>
                  );
                })}
              </div>
              )}
            </>
          )}
        </div>

        <BarcodeScannerModal
          open={scannerAbierto}
          onClose={cerrarScanner}
          onScan={buscarCodigoEscaneado}
        />

        {modal === 'producto' && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-carbon/60 p-4">
            <section
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-arena bg-marfil p-5 shadow-xl"
              role="dialog"
              aria-modal="true"
              aria-labelledby="nuevo-producto-title"
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h2 id="nuevo-producto-title" className="text-lg font-semibold text-carbon">
                    Nuevo Producto
                  </h2>
                  <p className="mt-1 text-xs text-cafe">
                    Completa los datos para agregarlo al catálogo.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={guardandoModal}
                  onClick={() => setModal(null)}
                  aria-label="Cerrar alta de producto"
                  className="rounded-lg border border-arena p-2 text-cafe hover:bg-crema disabled:opacity-50"
                >
                  <X size={16} />
                </button>
              </div>

              {errorModal && (
                <div className="mb-4 flex items-start gap-2 rounded-lg border border-vino/20 bg-vino-bg p-3 text-xs text-vino" role="alert">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  <span>{errorModal}</span>
                </div>
              )}
              {categorias.length === 0 && !cargandoCategorias && (
                <p className="mb-4 text-xs text-vino" role="alert">
                  No hay categorías disponibles. Verifica la conexión con el catálogo.
                </p>
              )}

              <form onSubmit={guardarProducto} className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="nuevo-producto-nombre" className="block text-xs font-medium text-cafe">
                      Nombre
                    </label>
                    <input
                      id="nuevo-producto-nombre"
                      required
                      maxLength={120}
                      value={formularioProducto.nombre}
                      onChange={(event) => setFormularioProducto((prev) => ({
                        ...prev,
                        nombre: event.target.value,
                      }))}
                      className="input-editorial min-h-[42px]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="nuevo-producto-sku" className="block text-xs font-medium text-cafe">
                      Código SKU
                    </label>
                    <input
                      id="nuevo-producto-sku"
                      required
                      maxLength={40}
                      value={formularioProducto.codigoSku}
                      onChange={(event) => setFormularioProducto((prev) => ({
                        ...prev,
                        codigoSku: event.target.value,
                      }))}
                      className="input-editorial min-h-[42px]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="nuevo-producto-codigo-barras" className="block text-xs font-medium text-cafe">
                      Código de barras (opcional)
                    </label>
                    <input
                      id="nuevo-producto-codigo-barras"
                      maxLength={60}
                      value={formularioProducto.codigoBarras}
                      onChange={(event) => setFormularioProducto((prev) => ({
                        ...prev,
                        codigoBarras: event.target.value,
                      }))}
                      className="input-editorial min-h-[42px]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="nuevo-producto-categoria-tipo" className="block text-xs font-medium text-cafe">
                      Categoría del producto
                    </label>
                    <select
                      id="nuevo-producto-categoria-tipo"
                      required
                      value={formularioProducto.categoria}
                      onChange={(event) => {
                        const categoria = event.target.value as CategoriaProducto | '';
                        setFormularioProducto((prev) => ({
                          ...prev,
                          categoria,
                          esInsumoInterno: categoria === 'TINTE' || categoria === 'INSUMO',
                          esParaVenta: categoria === 'MAQUILLAJE' || categoria === 'DULCE',
                        }));
                      }}
                      className="input-editorial min-h-[42px]"
                    >
                      <option value="">Selecciona una categoría...</option>
                      {CATEGORIAS.filter((categoria) => categoria.value !== 'TODOS').map((categoria) => (
                        <option key={categoria.value} value={categoria.value}>
                          {categoria.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <label htmlFor="nuevo-producto-categoria-inventario" className="block text-xs font-medium text-cafe">
                      Categoría de inventario
                    </label>
                    <select
                      id="nuevo-producto-categoria-inventario"
                      required
                      disabled={cargandoCategorias || categorias.length === 0}
                      value={formularioProducto.idCategoria}
                      onChange={(event) => setFormularioProducto((prev) => ({
                        ...prev,
                        idCategoria: event.target.value,
                      }))}
                      className="input-editorial min-h-[42px]"
                    >
                      <option value="">
                        {cargandoCategorias ? 'Cargando categorías...' : 'Selecciona una categoría...'}
                      </option>
                      {categorias.map((categoria) => (
                        <option key={categoria.idCategoria} value={categoria.idCategoria}>
                          {categoria.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                  {formularioProducto.categoria === 'TINTE' && (
                    <div className="space-y-1.5 sm:col-span-2">
                      <label htmlFor="nuevo-producto-tono" className="block text-xs font-medium text-cafe">
                        Marca / Tono (opcional)
                      </label>
                      <input
                        id="nuevo-producto-tono"
                        maxLength={120}
                        value={formularioProducto.tono}
                        onChange={(event) => setFormularioProducto((prev) => ({
                          ...prev,
                          tono: event.target.value,
                        }))}
                        className="input-editorial min-h-[42px]"
                      />
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <label htmlFor="nuevo-producto-compra" className="block text-xs font-medium text-cafe">
                      Precio de compra
                    </label>
                    <input
                      id="nuevo-producto-compra"
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      value={formularioProducto.precioCompraActual}
                      onChange={(event) => setFormularioProducto((prev) => ({
                        ...prev,
                        precioCompraActual: event.target.value,
                      }))}
                      className="input-editorial min-h-[42px]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="nuevo-producto-venta" className="block text-xs font-medium text-cafe">
                      Precio de venta
                    </label>
                    <input
                      id="nuevo-producto-venta"
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      value={formularioProducto.precioVenta}
                      onChange={(event) => setFormularioProducto((prev) => ({
                        ...prev,
                        precioVenta: event.target.value,
                      }))}
                      className="input-editorial min-h-[42px]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="nuevo-producto-stock-minimo" className="block text-xs font-medium text-cafe">
                      Stock mínimo
                    </label>
                    <input
                      id="nuevo-producto-stock-minimo"
                      type="number"
                      required
                      min="0"
                      step="1"
                      value={formularioProducto.stockMinimo}
                      onChange={(event) => setFormularioProducto((prev) => ({
                        ...prev,
                        stockMinimo: event.target.value,
                      }))}
                      className="input-editorial min-h-[42px]"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 sm:col-span-2">
                    <label className="inline-flex items-center gap-2 text-xs text-cafe">
                      <input
                        type="checkbox"
                        checked={formularioProducto.esInsumoInterno}
                        onChange={(event) => setFormularioProducto((prev) => ({
                          ...prev,
                          esInsumoInterno: event.target.checked,
                        }))}
                      />
                      Insumo interno
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs text-cafe">
                      <input
                        type="checkbox"
                        checked={formularioProducto.esParaVenta}
                        onChange={(event) => setFormularioProducto((prev) => ({
                          ...prev,
                          esParaVenta: event.target.checked,
                        }))}
                      />
                      Disponible para venta
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-arena pt-4">
                  <button
                    type="button"
                    disabled={guardandoModal}
                    onClick={() => setModal(null)}
                    className="min-h-[42px] rounded-lg border border-arena px-4 text-xs text-cafe hover:bg-crema disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={guardandoModal || cargandoCategorias || categorias.length === 0}
                    className="btn-espresso min-h-[42px] px-4 disabled:opacity-50"
                  >
                    {guardandoModal ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
                    <span>{guardandoModal ? 'Guardando...' : 'Guardar Producto'}</span>
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {modal === 'entrada' && productoEntrada && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-carbon/60 p-4">
            <section
              className="w-full max-w-md rounded-2xl border border-arena bg-marfil p-5 shadow-xl"
              role="dialog"
              aria-modal="true"
              aria-labelledby="entrada-stock-title"
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 id="entrada-stock-title" className="text-lg font-semibold text-carbon">
                    Agregar stock
                  </h2>
                  <p className="mt-1 text-xs text-cafe">
                    {productoEntrada.nombre} · Stock actual: {productoEntrada.stockActual}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={guardandoModal}
                  onClick={() => setModal(null)}
                  aria-label="Cerrar entrada de stock"
                  className="rounded-lg border border-arena p-2 text-cafe hover:bg-crema disabled:opacity-50"
                >
                  <X size={16} />
                </button>
              </div>

              {errorModal && (
                <div className="mb-4 flex items-start gap-2 rounded-lg border border-vino/20 bg-vino-bg p-3 text-xs text-vino" role="alert">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  <span>{errorModal}</span>
                </div>
              )}

              <form onSubmit={guardarEntradaStock} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="entrada-stock-cantidad" className="block text-xs font-medium text-cafe">
                    Piezas que entraron
                  </label>
                  <input
                    id="entrada-stock-cantidad"
                    type="number"
                    required
                    min="1"
                    step="1"
                    autoFocus
                    value={cantidadEntrada}
                    onChange={(event) => setCantidadEntrada(event.target.value)}
                    className="input-editorial min-h-[46px]"
                  />
                </div>
                <div className="flex justify-end gap-2 border-t border-arena pt-4">
                  <button
                    type="button"
                    disabled={guardandoModal}
                    onClick={() => setModal(null)}
                    className="min-h-[42px] rounded-lg border border-arena px-4 text-xs text-cafe hover:bg-crema disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={guardandoModal}
                    className="btn-espresso min-h-[42px] px-4 disabled:opacity-50"
                  >
                    {guardandoModal ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
                    <span>{guardandoModal ? 'Guardando...' : 'Registrar entrada'}</span>
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
  );
}

export default Inventario;