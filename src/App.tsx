import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Outlet, Link } from 'react-router-dom';
import axios from 'axios';
import {
    LayoutDashboard,
    CalendarDays,
    Sparkles,
    Package,
    Users,
    Wallet,
    FileSpreadsheet,
    LogOut,
    Menu,
    X,
    Scissors,
    TrendingUp,
    Clock,
    ArrowUpRight,
    AlertTriangle,
    CheckCircle2,
    Plus,
} from 'lucide-react';
import { Login } from './pages/Login';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RadarRetoqueCard } from './components/RadarRetoqueCard';
import Citas from './pages/Citas.jsx';
import Servicios from './pages/Servicios';
import Finanzas from './pages/Finanzas';
import Reportes from './pages/Reportes';
import Inventario from './pages/Inventario';
import Clientes from './pages/Clientes';

const API_BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api/v1').replace(/\/+$/, '');

interface CitaResumen {
    idCita: number;
    clienteNombre: string;
    servicio: string;
    fechaHoraInicio: string;
    fechaHoraFin: string;
    estado?: string;
}

interface ServicioRealizadoResumen {
    idServicioRealizado: number;
    fecha: string;
    precioCobrado: number;
}

function Dashboard() {
    const [cargando, setCargando] = useState(true);
    const [ingresosTotales, setIngresosTotales] = useState<number>(0);
    const [ingresosHoy, setIngresosHoy] = useState<number>(0);
    const [totalServicios, setTotalServicios] = useState<number>(0);
    const [serviciosHoy, setServiciosHoy] = useState<number>(0);
    const [proximasCitas, setProximasCitas] = useState<CitaResumen[]>([]);
    const [productosPorReponer, setProductosPorReponer] = useState<number>(0);

    const hoyISO = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD en zona horaria local

    useEffect(() => {
        let activo = true;

        const cargarResumen = async () => {
            const token = localStorage.getItem('token')?.trim();
            if (!token) {
                if (activo) setCargando(false);
                return;
            }

            const headers = { Authorization: `Bearer ${token}` };

            try {
                const [resServicios, resCitas, resStock] = await Promise.allSettled([
                    axios.get<ServicioRealizadoResumen[]>(`${API_BASE}/servicios-realizados`, { headers }),
                    axios.get<CitaResumen[]>(`${API_BASE}/citas`, { headers }),
                    axios.get<unknown[]>(`${API_BASE}/productos/por-reponer`, { headers }),
                ]);

                if (!activo) return;

                // 1. Métricas de servicios realizados e ingresos
                if (resServicios.status === 'fulfilled') {
                    const lista = resServicios.value.data;
                    setTotalServicios(lista.length);
                    setIngresosTotales(
                        lista.reduce((acc, item) => acc + (Number(item.precioCobrado) || 0), 0)
                    );

                    const deHoy = lista.filter((item) => item.fecha === hoyISO);
                    setServiciosHoy(deHoy.length);
                    setIngresosHoy(
                        deHoy.reduce((acc, item) => acc + (Number(item.precioCobrado) || 0), 0)
                    );
                }

                // 2. Próximas citas ordenadas cronológicamente
                if (resCitas.status === 'fulfilled') {
                    const ahora = new Date();
                    const futuras = resCitas.value.data
                        .filter((c) => c.fechaHoraInicio && new Date(c.fechaHoraInicio) >= ahora)
                        .sort(
                            (a, b) =>
                                new Date(a.fechaHoraInicio).getTime() - new Date(b.fechaHoraInicio).getTime()
                        );
                    setProximasCitas(futuras);
                }

                // 3. Productos con alerta de stock
                if (resStock.status === 'fulfilled') {
                    setProductosPorReponer(resStock.value.data.length);
                }
            } finally {
                if (activo) setCargando(false);
            }
        };

        void cargarResumen();
        return () => {
            activo = false;
        };
    }, [hoyISO]);

    const fechaFormateada = new Date().toLocaleDateString('es-MX', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
    });

    const siguienteCita = proximasCitas[0] ?? null;

    return (
        <div className="space-y-8 pb-16">
            {/* Encabezado Editorial con Acción Rápida */}
            <header className="border-b border-arena pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <p className="text-xs uppercase tracking-[0.18em] text-caramelo font-medium capitalize">
                        {fechaFormateada}
                    </p>
                    <h1 className="text-2xl sm:text-3xl font-semibold text-carbon tracking-tight mt-1">
                        Panel Principal
                    </h1>
                    <p className="text-sm text-cafe mt-1">
                        Vista general de ingresos, citas próximas y seguimiento de clientas.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <Link to="/citas" className="btn-outline">
                        <CalendarDays size={15} className="text-caramelo" />
                        <span>Agendar cita</span>
                    </Link>
                    <Link to="/servicios" className="btn-espresso">
                        <Plus size={16} />
                        <span>Registrar servicio</span>
                    </Link>
                </div>
            </header>

            {/* Fila de 4 Tarjetas KPI */}
            <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                {/* KPI 1: Ingresos Acumulados */}
                <Link
                    to="/finanzas"
                    className="group bg-crema-suave border border-champagne rounded-2xl p-5 flex flex-col justify-between hover:border-espresso transition-colors"
                >
                    <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider font-medium text-espresso flex items-center gap-1.5">
              <TrendingUp size={14} className="text-caramelo" />
              <span>Ingresos Servicios</span>
            </span>
                        <ArrowUpRight
                            size={15}
                            className="text-cafe group-hover:text-espresso group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                        />
                    </div>

                    <div className="mt-4">
                        <p className="text-2xl sm:text-3xl font-semibold text-carbon tabular-nums">
                            {cargando
                                ? '—'
                                : `$${ingresosTotales.toLocaleString('es-MX', {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                })}`}
                        </p>
                        <p className="text-xs text-cafe mt-1.5 tabular-nums">
                            Hoy:{' '}
                            <span className="font-medium text-oliva">
                +$
                                {ingresosHoy.toLocaleString('es-MX', {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                })}
              </span>
                        </p>
                    </div>
                </Link>

                {/* KPI 2: Servicios Realizados */}
                <Link
                    to="/servicios"
                    className="group bg-marfil border border-arena rounded-2xl p-5 flex flex-col justify-between hover:border-champagne transition-colors"
                >
                    <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider font-medium text-cafe flex items-center gap-1.5">
              <Sparkles size={14} className="text-caramelo" />
              <span>Servicios Realizados</span>
            </span>
                        <ArrowUpRight
                            size={15}
                            className="text-cafe-claro group-hover:text-espresso group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                        />
                    </div>

                    <div className="mt-4">
                        <p className="text-2xl sm:text-3xl font-semibold text-carbon tabular-nums">
                            {cargando ? '—' : totalServicios}
                        </p>
                        <p className="text-xs text-cafe mt-1.5 tabular-nums">
                            {serviciosHoy === 1
                                ? '1 atención registrada hoy'
                                : `${serviciosHoy} atenciones registradas hoy`}
                        </p>
                    </div>
                </Link>

                {/* KPI 3: Próximas Citas */}
                <Link
                    to="/citas"
                    className="group bg-marfil border border-arena rounded-2xl p-5 flex flex-col justify-between hover:border-champagne transition-colors"
                >
                    <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider font-medium text-cafe flex items-center gap-1.5">
              <CalendarDays size={14} className="text-caramelo" />
              <span>Próximas Citas</span>
            </span>
                        <ArrowUpRight
                            size={15}
                            className="text-cafe-claro group-hover:text-espresso group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                        />
                    </div>

                    <div className="mt-4">
                        <p className="text-2xl sm:text-3xl font-semibold text-carbon tabular-nums">
                            {cargando ? '—' : proximasCitas.length}
                        </p>
                        <p className="text-xs text-cafe mt-1.5 truncate tabular-nums">
                            {siguienteCita
                                ? `Siguiente: ${new Date(siguienteCita.fechaHoraInicio).toLocaleTimeString('es-MX', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                })} (${siguienteCita.clienteNombre})`
                                : 'Sin citas próximas agendadas'}
                        </p>
                    </div>
                </Link>

                {/* KPI 4: Estado de Inventario */}
                <Link
                    to="/inventario"
                    className="group bg-marfil border border-arena rounded-2xl p-5 flex flex-col justify-between hover:border-champagne transition-colors"
                >
                    <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider font-medium text-cafe flex items-center gap-1.5">
              <Package size={14} className="text-caramelo" />
              <span>Inventario</span>
            </span>
                        <ArrowUpRight
                            size={15}
                            className="text-cafe-claro group-hover:text-espresso group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                        />
                    </div>

                    <div className="mt-4">
                        <p className="text-2xl sm:text-3xl font-semibold text-carbon tabular-nums">
                            {cargando ? '—' : productosPorReponer}
                        </p>
                        <p className="text-xs mt-1.5 flex items-center gap-1.5">
                            {productosPorReponer > 0 ? (
                                <span className="text-terracota font-medium inline-flex items-center gap-1">
                  <AlertTriangle size={12} />
                                    {productosPorReponer === 1 ? 'producto por reponer' : 'productos por reponer'}
                </span>
                            ) : (
                                <span className="text-oliva font-medium inline-flex items-center gap-1">
                  <CheckCircle2 size={12} />
                  Stock en niveles óptimos
                </span>
                            )}
                        </p>
                    </div>
                </Link>
            </section>

            {/* Zona Principal en 2 Columnas: Próximas Citas + Radar de Retoque */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
                {/* Columna Izquierda: Agenda Próxima */}
                <div className="lg:col-span-5 bg-marfil border border-arena rounded-2xl p-6">
                    <div className="flex items-center justify-between gap-3 border-b border-arena pb-4 mb-4">
                        <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-crema-suave border border-arena text-espresso flex items-center justify-center shrink-0">
                <Clock size={18} strokeWidth={1.8} />
              </span>
                            <div>
                                <h2 className="font-semibold text-carbon text-base tracking-tight">
                                    Próximas Citas
                                </h2>
                                <p className="text-xs text-cafe mt-0.5">Agenda inmediata del estudio</p>
                            </div>
                        </div>

                        <Link
                            to="/citas"
                            className="text-xs font-medium text-caramelo hover:text-espresso transition-colors"
                        >
                            Ver todas →
                        </Link>
                    </div>

                    {cargando ? (
                        <p className="text-sm text-cafe py-8 text-center">Consultando agenda...</p>
                    ) : proximasCitas.length === 0 ? (
                        <div className="bg-crema border border-arena/60 rounded-xl p-6 text-center space-y-3">
                            <p className="text-sm text-cafe">No tienes citas próximas registradas.</p>
                            <Link to="/citas" className="btn-outline text-xs py-2 px-3.5">
                                Agendar nueva cita
                            </Link>
                        </div>
                    ) : (
                        <ul className="divide-y divide-arena">
                            {proximasCitas.slice(0, 4).map((cita) => {
                                const inicio = new Date(cita.fechaHoraInicio);
                                const esHoy = inicio.toLocaleDateString('en-CA') === hoyISO;

                                return (
                                    <li
                                        key={cita.idCita}
                                        className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <p className="font-medium text-sm text-carbon truncate">
                                                    {cita.clienteNombre}
                                                </p>
                                                {esHoy && (
                                                    <span className="text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full bg-oliva-bg text-oliva">
                            Hoy
                          </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-caramelo font-medium truncate mt-0.5">
                                                {cita.servicio}
                                            </p>
                                        </div>

                                        <div className="text-right shrink-0 tabular-nums">
                                            <p className="text-sm font-semibold text-espresso">
                                                {inicio.toLocaleTimeString('es-MX', {
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </p>
                                            <p className="text-[11px] text-cafe">
                                                {inicio.toLocaleDateString('es-MX', {
                                                    day: '2-digit',
                                                    month: 'short',
                                                })}
                                            </p>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>

                {/* Columna Derecha: Radar de Retoque */}
                <div className="lg:col-span-7">
                    <RadarRetoqueCard />
                </div>
            </section>
        </div>
    );
}

const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/citas', label: 'Agenda', icon: CalendarDays },
    { to: '/servicios', label: 'Servicios', icon: Sparkles },
    { to: '/clientes', label: 'Clientes', icon: Users },
    { to: '/inventario', label: 'Inventario', icon: Package },
    { to: '/finanzas', label: 'Finanzas', icon: Wallet },
    { to: '/reportes', label: 'Reportes', icon: FileSpreadsheet },
];

function Layout() {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const handleLogout = () => {
        localStorage.removeItem('token');
        window.location.href = '/login';
    };

    const renderNavLinks = (onNavigate?: () => void) => (
        <nav className="flex flex-col gap-1.5">
            {navItems.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                        `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-colors ${
                            isActive
                                ? 'bg-espresso text-crema font-medium'
                                : 'text-cafe hover:bg-arena/50 hover:text-carbon'
                        }`
                    }
                >
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                    <span>{label}</span>
                </NavLink>
            ))}
        </nav>
    );

    return (
        <div className="min-h-screen bg-crema text-carbon flex flex-col md:flex-row">
            {/* Barra superior móvil */}
            <div className="md:hidden flex items-center justify-between px-4 py-3.5 bg-crema-suave border-b border-arena">
                <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-espresso text-crema flex items-center justify-center">
                        <Scissors className="w-4 h-4" />
                    </div>
                    <span className="font-semibold tracking-tight text-carbon">Estética Studio</span>
                </div>
                <button
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    className="p-2 rounded-lg text-carbon hover:bg-arena/50"
                    aria-label="Abrir menú"
                >
                    {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
            </div>

            {/* Menú desplegable móvil */}
            {mobileMenuOpen && (
                <div className="md:hidden bg-crema-suave border-b border-arena px-4 py-4 space-y-4">
                    {renderNavLinks(() => setMobileMenuOpen(false))}
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-vino hover:bg-vino-bg transition-colors"
                    >
                        <LogOut className="w-4 h-4" strokeWidth={1.8} />
                        <span>Cerrar sesión</span>
                    </button>
                </div>
            )}

            {/* Sidebar escritorio */}
            <aside className="hidden md:flex md:w-64 md:flex-col md:justify-between bg-crema-suave border-r border-arena px-5 py-7 shrink-0">
                <div>
                    <div className="flex items-center gap-3 px-2 mb-9">
                        <div className="w-9 h-9 rounded-lg bg-espresso text-crema flex items-center justify-center">
                            <Scissors className="w-4 h-4" />
                        </div>
                        <div>
                            <h2 className="text-base font-semibold tracking-tight text-carbon leading-none">
                                Estética
                            </h2>
                            <p className="text-[11px] uppercase tracking-[0.15em] text-cafe mt-1">
                                Gestión & Agenda
                            </p>
                        </div>
                    </div>

                    {renderNavLinks()}
                </div>

                <div className="pt-6 border-t border-arena">
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-cafe hover:text-vino hover:bg-vino-bg transition-colors"
                    >
                        <LogOut className="w-4 h-4" strokeWidth={1.8} />
                        <span>Cerrar sesión</span>
                    </button>
                </div>
            </aside>

            {/* Contenido principal */}
            <main className="flex-1 px-5 py-7 sm:px-9 sm:py-9 max-w-7xl w-full mx-auto">
                <Outlet />
            </main>
        </div>
    );
}

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route element={<ProtectedRoute />}>
                    <Route element={<Layout />}>
                        <Route path="/" element={<Dashboard />} />
                        <Route path="/citas" element={<Citas />} />
                        <Route path="/servicios" element={<Servicios />} />
                        <Route path="/clientes" element={<Clientes />} />
                        <Route path="/inventario" element={<Inventario />} />
                        <Route path="/finanzas" element={<Finanzas />} />
                        <Route path="/reportes" element={<Reportes />} />
                    </Route>
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;