import { useCallback, useEffect, useState } from 'react';
import {
  Package,
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  LayoutGrid,
  Loader2,
} from 'lucide-react';
import { ChecklistResurtidoMovil } from '../components/ChecklistResurtidoMovil';
import {
  obtenerProductos,
  registrarResurtido,
  type ProductoDTO,
} from '../services/inventarioService';

function Inventario() {
  const [productos, setProductos] = useState<ProductoDTO[]>([]);
  const [vista, setVista] = useState<'catalogo' | 'resurtido'>('catalogo');
  const [cargando, setCargando] = useState(true);
  const [surtidoEnCursoId, setSurtidoEnCursoId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(
    null
  );

  const token = localStorage.getItem('token') ?? '';

  const cargarProductos = useCallback(async () => {
    try {
      const data = await obtenerProductos(token);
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
  }, [token]);

  useEffect(() => {
    if (vista === 'catalogo') {
      void Promise.resolve().then(cargarProductos);
    }
  }, [vista, cargarProductos]);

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
    <div className="bg-gray-100 min-h-screen pb-10">
      {/* Header adaptable */}
      <div className="bg-blue-600 text-white p-6 shadow-md mb-8 lg:px-12">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Package size={28} />
              Inventario
            </h1>
            <p className="text-blue-100 text-sm mt-1">Gestión de stock de la estética</p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setVista('catalogo')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                vista === 'catalogo'
                  ? 'bg-white text-blue-700'
                  : 'bg-blue-700 text-blue-100 hover:bg-blue-800'
              }`}
            >
              <LayoutGrid size={16} />
              Catálogo
            </button>
            <button
              type="button"
              onClick={() => setVista('resurtido')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                vista === 'resurtido'
                  ? 'bg-white text-blue-700'
                  : 'bg-blue-700 text-blue-100 hover:bg-blue-800'
              }`}
            >
              <ClipboardCheck size={16} />
              Checklist Resurtido
            </button>
          </div>
        </div>
      </div>

      {/* Contenedor centralizado para el contenido */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        {feedback && vista === 'catalogo' && (
          <div
            className={`rounded-lg px-4 py-3 text-sm font-medium ${
              feedback.tipo === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {feedback.texto}
          </div>
        )}

        {vista === 'resurtido' ? (
          <ChecklistResurtidoMovil token={token} />
        ) : cargando ? (
          <p className="text-center text-gray-500 mt-10 text-lg">Cargando productos...</p>
        ) : productos.length === 0 ? (
          <p className="text-center text-gray-500 mt-10 text-lg">
            No hay productos registrados.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {productos.map((producto) => {
              const estaSurtidoCargando = surtidoEnCursoId === producto.idProducto;
              return (
                <div
                  key={producto.idProducto}
                  className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex justify-between items-center hover:shadow-md transition-shadow"
                >
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">{producto.nombre}</h3>
                    <p className="text-gray-500 text-sm mb-3">
                      SKU: {producto.codigoSku ?? 'N/A'} • $
                      {producto.precioVenta != null ? producto.precioVenta : '0.00'}
                    </p>

                    {producto.alertaStockBajo ? (
                      <span className="inline-flex items-center gap-1 bg-red-100 text-red-700 text-xs font-bold px-2 py-1 rounded-full">
                        <AlertCircle size={14} />
                        ¡Stock Bajo! ({producto.stockActual} disp.)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-green-100 text-green-700 text-xs font-bold px-2 py-1 rounded-full">
                        <CheckCircle2 size={14} />
                        Stock OK ({producto.stockActual} disp.)
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={estaSurtidoCargando}
                    onClick={() => surtirRapido(producto.idProducto)}
                    title="Agregar 1 unidad al stock"
                    className="bg-blue-50 text-blue-600 font-bold w-12 h-12 rounded-full flex justify-center items-center hover:bg-blue-600 hover:text-white transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                  >
                    {estaSurtidoCargando ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      '+'
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default Inventario;