import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Package,
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  LayoutGrid,
  Loader2,
  Plus,
  Search,
} from 'lucide-react';
import { ChecklistResurtidoMovil } from '../components/ChecklistResurtidoMovil';
import {
  buscarProductos,
  registrarResurtido,
  type CategoriaProducto,
  type ProductoDTO,
} from '../services/inventarioService';

type CategoriaFiltro = CategoriaProducto | 'TODOS';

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
  const [surtidoEnCursoId, setSurtidoEnCursoId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(
      null
  );

  const token = localStorage.getItem('token') ?? '';

  const cargarProductos = useCallback(async () => {
    setCargando(true);
    try {
      const data = await buscarProductos(token, {
        q: busquedaAplicada || undefined,
        categoria: categoriaActiva === 'TODOS' ? undefined : categoriaActiva,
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

  useEffect(() => {
    if (vista === 'catalogo') {
      void Promise.resolve().then(cargarProductos);
    }
  }, [vista, cargarProductos]);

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

          <div className="inline-flex bg-crema-suave border border-arena rounded-xl p-1 gap-1 self-start sm:self-auto">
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
      </div>
  );
}

export default Inventario;