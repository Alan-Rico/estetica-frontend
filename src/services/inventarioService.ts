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