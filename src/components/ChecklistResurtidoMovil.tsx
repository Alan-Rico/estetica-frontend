import { useCallback, useEffect, useState } from 'react';
import { CheckSquare, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  obtenerProductosPorReponer,
  registrarResurtido,
  type ProductoDTO,
} from '../services/inventarioService';

interface Props {
  token: string;
}

export function ChecklistResurtidoMovil({ token }: Props) {
  const [productos, setProductos] = useState<ProductoDTO[]>([]);
  const [seleccionados, setSeleccionados] = useState<Record<number, boolean>>({});
  const [cantidades, setCantidades] = useState<Record<number, number>>({});
  const [registrarGasto, setRegistrarGasto] = useState<Record<number, boolean>>({});
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cargarLista = useCallback(async () => {
    try {
      const data = await obtenerProductosPorReponer(token);
      setProductos(data);

      const cantidadesIniciales: Record<number, number> = {};
      const gastosIniciales: Record<number, boolean> = {};

      for (const p of data) {
        const faltante = Math.max(1, p.stockMinimo - p.stockActual);
        cantidadesIniciales[p.idProducto] = faltante;
        gastosIniciales[p.idProducto] = Boolean(p.precioCompraActual);
      }

      setCantidades(cantidadesIniciales);
      setRegistrarGasto(gastosIniciales);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar');
    } finally {
      setCargando(false);
    }
  }, [token]);

  useEffect(() => {
    void Promise.resolve().then(cargarLista);
  }, [cargarLista]);

  function toggleProducto(id: number) {
    setSeleccionados((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function cambiarCantidad(id: number, valor: number) {
    setCantidades((prev) => ({
      ...prev,
      [id]: Number.isNaN(valor) ? 1 : Math.max(1, valor),
    }));
  }

  function toggleGasto(id: number) {
    setRegistrarGasto((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function confirmarResurtido() {
    const marcados = productos.filter((p) => seleccionados[p.idProducto]);

    if (marcados.length === 0) {
      setError('Marca al menos un producto en el checklist.');
      return;
    }

    setEnviando(true);
    setError(null);
    setMensaje(null);

    let seRegistroAlMenosUno = false;
    let errorRegistro: string | null = null;

    try {
      for (const prod of marcados) {
        const cantidad = cantidades[prod.idProducto] ?? 1;
        const incluyeGasto = Boolean(registrarGasto[prod.idProducto]);
        const montoGasto =
            incluyeGasto && prod.precioCompraActual != null
                ? Number((cantidad * prod.precioCompraActual).toFixed(2))
                : undefined;

        await registrarResurtido(
            prod.idProducto,
            {
              cantidadAgregada: cantidad,
              registrarEgreso: incluyeGasto,
              montoDesembolso: montoGasto,
            },
            token
        );
        seRegistroAlMenosUno = true;
      }

      setSeleccionados({});
      setMensaje('Resurtido registrado y stock actualizado.');
    } catch (err) {
      errorRegistro = err instanceof Error ? err.message : 'Error al guardar resurtido';
    } finally {
      if (seRegistroAlMenosUno) {
        await cargarLista();
      }
      if (errorRegistro) {
        setError(errorRegistro);
      }
      setEnviando(false);
    }
  }

  if (cargando) {
    return <p className="py-8 text-center text-sm text-cafe">Cargando productos por reponer...</p>;
  }

  return (
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex items-center justify-between bg-marfil border border-arena rounded-2xl p-5">
          <div className="flex items-center gap-2.5">
            <CheckSquare size={18} className="text-caramelo" />
            <h2 className="text-base font-semibold text-carbon">Checklist de Resurtido</h2>
          </div>
          <span className="rounded-full bg-terracota-bg text-terracota px-3 py-1 text-xs font-medium tabular-nums">
          {productos.length} por reponer
        </span>
        </div>

        {error && (
            <div className="flex items-center gap-2 rounded-xl bg-vino-bg border border-vino/20 p-3.5 text-xs text-vino">
              <AlertCircle size={15} className="shrink-0" />
              <span>{error}</span>
            </div>
        )}
        {mensaje && (
            <div className="flex items-center gap-2 rounded-xl bg-oliva-bg border border-oliva/20 p-3.5 text-xs text-oliva">
              <CheckCircle2 size={15} className="shrink-0" />
              <span>{mensaje}</span>
            </div>
        )}

        {productos.length === 0 ? (
            <div className="rounded-2xl bg-marfil border border-arena p-8 text-center text-sm text-cafe">
              Todo el inventario está por encima del stock mínimo.
            </div>
        ) : (
            <>
              <ul className="space-y-3">
                {productos.map((prod) => {
                  const checked = Boolean(seleccionados[prod.idProducto]);
                  const cant = cantidades[prod.idProducto] ?? 1;
                  const subtotal =
                      prod.precioCompraActual != null ? cant * prod.precioCompraActual : null;

                  return (
                      <li
                          key={prod.idProducto}
                          className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
                              checked
                                  ? 'border-espresso bg-crema-suave/60'
                                  : 'border-arena bg-marfil'
                          }`}
                      >
                        <div className="flex items-start gap-3.5">
                          <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleProducto(prod.idProducto)}
                              className="mt-1 h-5 w-5 rounded border-arena accent-espresso cursor-pointer"
                          />

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-semibold text-carbon text-sm sm:text-base">
                                {prod.nombre}
                              </p>
                              {prod.codigoSku && (
                                  <span className="text-[11px] text-cafe-claro tabular-nums">
                            {prod.codigoSku}
                          </span>
                              )}
                            </div>

                            {prod.nombreCategoria && (
                                <p className="text-xs text-cafe mt-0.5">{prod.nombreCategoria}</p>
                            )}

                            <p className="mt-1.5 text-xs text-cafe tabular-nums">
                              Stock actual:{' '}
                              <span className="font-semibold text-terracota">{prod.stockActual}</span>{' '}
                              / Mínimo:{' '}
                              <span className="font-semibold text-carbon">{prod.stockMinimo}</span>
                            </p>

                            <div className="mt-3 pt-3 border-t border-arena/70 flex flex-wrap items-center justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-3">
                                <label className="flex items-center gap-2 text-xs font-medium text-cafe">
                                  <span>Cantidad:</span>
                                  <input
                                      type="number"
                                      min={1}
                                      value={cant}
                                      onChange={(e) =>
                                          cambiarCantidad(prod.idProducto, Number(e.target.value))
                                      }
                                      className="w-20 rounded-lg bg-crema border border-arena px-2.5 py-1.5 text-sm text-carbon tabular-nums focus:outline-none focus:border-espresso"
                                  />
                                </label>

                                {subtotal != null && (
                                    <span className="text-xs text-cafe tabular-nums">
                              Costo est.:{' '}
                                      <strong className="text-carbon">${subtotal.toFixed(2)}</strong>
                            </span>
                                )}
                              </div>

                              <label className="flex items-center gap-2 text-xs text-cafe cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={Boolean(registrarGasto[prod.idProducto])}
                                    onChange={() => toggleGasto(prod.idProducto)}
                                    className="h-4 w-4 rounded accent-espresso"
                                />
                                <span>Registrar gasto en caja</span>
                              </label>
                            </div>
                          </div>
                        </div>
                      </li>
                  );
                })}
              </ul>

              <div className="bg-marfil border border-arena rounded-2xl p-4 flex justify-end">
                <button
                    type="button"
                    disabled={enviando}
                    onClick={confirmarResurtido}
                    className="btn-espresso w-full sm:w-auto min-h-[46px] px-6"
                >
                  {enviando ? 'Guardando...' : 'Confirmar resurtido seleccionado'}
                </button>
              </div>
            </>
        )}
      </div>
  );
}