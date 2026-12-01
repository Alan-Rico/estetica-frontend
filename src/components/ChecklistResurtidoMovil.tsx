import { useCallback, useEffect, useState } from "react";
import {
  obtenerProductosPorReponer,
  registrarResurtido,
  type ProductoDTO,
} from "../services/inventarioService";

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
      setError(err instanceof Error ? err.message : "Error al cargar");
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
      setError("Marca al menos un producto en el checklist.");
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
      setMensaje("Resurtido registrado y stock actualizado.");
    } catch (err) {
      errorRegistro =
        err instanceof Error ? err.message : "Error al guardar resurtido";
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
    return <p className="p-4 text-sm text-gray-600">Cargando productos por reponer...</p>;
  }

  return (
    <div className="mx-auto max-w-md space-y-4 p-4 pb-24">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">Checklist de Resurtido</h2>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
          {productos.length} por reponer
        </span>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}
      {mensaje && (
        <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
          {mensaje}
        </div>
      )}

      {productos.length === 0 ? (
        <div className="rounded-xl border border-gray-200 p-6 text-center text-sm text-gray-500">
          Todo el inventario está por encima del stock mínimo.
        </div>
      ) : (
        <ul className="space-y-3">
          {productos.map((prod) => {
            const checked = Boolean(seleccionados[prod.idProducto]);
            const cant = cantidades[prod.idProducto] ?? 1;
            const subtotal =
              prod.precioCompraActual != null ? cant * prod.precioCompraActual : null;

            return (
              <li
                key={prod.idProducto}
                className={`rounded-xl border p-3.5 transition ${
                  checked
                    ? "border-emerald-500 bg-emerald-50/40"
                    : "border-gray-200 bg-white"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleProducto(prod.idProducto)}
                    className="mt-1 h-5 w-5 rounded accent-emerald-600"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-gray-900">{prod.nombre}</p>
                      {prod.codigoSku && (
                        <span className="text-[11px] text-gray-400">
                          {prod.codigoSku}
                        </span>
                      )}
                    </div>

                    {prod.nombreCategoria && (
                      <p className="text-xs text-gray-500">{prod.nombreCategoria}</p>
                    )}

                    <p className="mt-1 text-xs text-gray-600">
                      Stock: <span className="font-semibold">{prod.stockActual}</span> /
                      Mínimo: <span className="font-semibold">{prod.stockMinimo}</span>
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-1.5 text-xs font-medium text-gray-700">
                        Cantidad:
                        <input
                          type="number"
                          min={1}
                          value={cant}
                          onChange={(e) =>
                            cambiarCantidad(prod.idProducto, Number(e.target.value))
                          }
                          className="w-20 rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm"
                        />
                      </label>

                      {subtotal != null && (
                        <span className="text-xs text-gray-600">
                          Costo est.: <strong>${subtotal.toFixed(2)}</strong>
                        </span>
                      )}
                    </div>

                    <label className="mt-2 flex items-center gap-2 text-xs text-gray-700">
                      <input
                        type="checkbox"
                        checked={Boolean(registrarGasto[prod.idProducto])}
                        onChange={() => toggleGasto(prod.idProducto)}
                        className="h-4 w-4 rounded accent-gray-900"
                      />
                      Registrar gasto en caja
                    </label>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {productos.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 border-t border-gray-200 bg-white p-3">
          <div className="mx-auto max-w-md">
            <button
              type="button"
              disabled={enviando}
              onClick={confirmarResurtido}
              className="w-full rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              {enviando ? "Guardando..." : "Confirmar resurtido seleccionado"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}