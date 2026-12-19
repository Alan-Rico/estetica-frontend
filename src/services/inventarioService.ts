export type CategoriaProducto = "TINTE" | "MAQUILLAJE" | "DULCE" | "INSUMO";

export interface ProductoDTO {
  idProducto: number;
  nombreCategoria: string | null;
  categoria: CategoriaProducto | null;
  codigoSku: string | null;
  codigoBarras: string | null;
  nombre: string;
  tono: string | null;
  precioCompraActual: number | null;
  precioVenta: number | null;
  stockActual: number;
  stockMinimo: number;
  esInsumoInterno: boolean | null;
  esParaVenta: boolean | null;
  activo: boolean;
  alertaStockBajo: boolean | null;
}

export interface CategoriaDTO {
  idCategoria: number;
  nombre: string;
}

export interface CrearProductoPayload {
  idCategoria: number;
  categoria: CategoriaProducto;
  codigoSku: string;
  nombre: string;
  codigoBarras: string | null;
  tono: string | null;
  precioCompraActual: number;
  precioVenta: number;
  stockMinimo: number;
  esInsumoInterno: boolean;
  esParaVenta: boolean;
}

export interface EntradaStockPayload {
  cantidad: number;
  motivo?: string;
}

export interface ResurtidoPayload {
  cantidadAgregada: number;
  registrarEgreso?: boolean;
  montoDesembolso?: number;
}

const API_BASE = (
  import.meta.env.VITE_API_URL ?? "http://localhost:8080/api/v1"
).replace(/\/+$/, "");

function authHeaders(token: string): HeadersInit {
  const jwt = token.trim();
  if (!jwt) {
    throw new Error("No hay una sesión activa. Inicia sesión nuevamente.");
  }

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${jwt}`,
  };
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

async function leerMensajeError(response: Response, mensajePredeterminado: string): Promise<string> {
  const body = await response.text();
  if (!body.trim()) {
    return mensajePredeterminado;
  }

  try {
    const data: unknown = JSON.parse(body);
    if (typeof data === "string" && data.trim()) {
      return data;
    }
    if (esObjeto(data)) {
      for (const campo of ["mensaje", "message", "detail"]) {
        const mensaje = data[campo];
        if (typeof mensaje === "string" && mensaje.trim()) {
          return mensaje;
        }
      }
      if (esObjeto(data.errores)) {
        const errores = Object.values(data.errores).filter(
          (mensaje): mensaje is string => typeof mensaje === "string"
        );
        if (errores.length > 0) {
          return errores.join(" ");
        }
      }
      return mensajePredeterminado;
    }
  } catch {
    return body;
  }

  return mensajePredeterminado;
}

export interface BuscarProductosParams {
  q?: string;
  categoria?: CategoriaProducto;
}

export async function buscarProductos(
  token: string,
  params: BuscarProductosParams = {}
): Promise<ProductoDTO[]> {
  const query = new URLSearchParams();
  if (params.q) {
    query.set("q", params.q);
  }
  if (params.categoria) {
    query.set("categoria", params.categoria);
  }

  const suffix = query.toString();
  const url = `${API_BASE}/productos/buscar${suffix ? `?${suffix}` : ""}`;
  const res = await fetch(url, { headers: authHeaders(token) });
  if (!res.ok) {
    throw new Error("No se pudieron buscar los productos");
  }
  return res.json();
}

export async function obtenerCategorias(token: string): Promise<CategoriaDTO[]> {
  const res = await fetch(`${API_BASE}/categorias`, { headers: authHeaders(token) });
  if (!res.ok) {
    throw new Error(await leerMensajeError(res, "No se pudieron cargar las categorías"));
  }
  return res.json();
}

export async function crearProducto(
  token: string,
  payload: CrearProductoPayload
): Promise<ProductoDTO> {
  const res = await fetch(`${API_BASE}/productos`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const mensajePredeterminado = res.status === 409
      ? "Ya existe un producto con ese código de barras o SKU."
      : res.status === 400
        ? "Los datos del producto no son válidos. Revisa el código de barras y los campos requeridos."
        : `No se pudo crear el producto (HTTP ${res.status}).`;
    throw new Error(await leerMensajeError(res, mensajePredeterminado));
  }
  return res.json();
}

export async function registrarEntradaStock(
  idProducto: number,
  payload: EntradaStockPayload,
  token: string
): Promise<ProductoDTO> {
  const res = await fetch(`${API_BASE}/productos/${idProducto}/entrada`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await leerMensajeError(
      res,
      `No se pudo registrar la entrada de stock (HTTP ${res.status}).`
    ));
  }
  return res.json();
}

export async function obtenerProductos(token: string): Promise<ProductoDTO[]> {
  const res = await fetch(`${API_BASE}/productos`, {
    headers: authHeaders(token),
  });
  if (!res.ok) {
    throw new Error("No se pudieron cargar los productos");
  }
  return res.json();
}

export async function obtenerProductosPorReponer(
  token: string
): Promise<ProductoDTO[]> {
  const res = await fetch(`${API_BASE}/productos/por-reponer`, {
    headers: authHeaders(token),
  });
  if (!res.ok) {
    throw new Error("No se pudieron cargar los productos por reponer");
  }
  return res.json();
}

export async function registrarResurtido(
  idProducto: number,
  payload: ResurtidoPayload,
  token: string
): Promise<void> {
  const res = await fetch(`${API_BASE}/productos/${idProducto}/resurtido`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const responseBody = await res.text();
    const detail = responseBody.trim() ? ` ${responseBody}` : "";
    throw new Error(
      `No se pudo registrar el resurtido (HTTP ${res.status} ${res.statusText}).${detail}`
    );
  }
}