import { useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Outlet } from 'react-router-dom';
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

function Dashboard() {
    return (
        <div className="space-y-8">
            <header className="border-b border-arena pb-5">
                <p className="text-xs uppercase tracking-[0.18em] text-caramelo font-medium">
                    Resumen diario
                </p>
                <h1 className="text-2xl sm:text-3xl font-semibold text-carbon tracking-tight mt-1">
                    Panel Principal
                </h1>
                <p className="text-sm text-cafe mt-1">
                    Seguimiento de clientes próximos a retoque y operación del estudio.
                </p>
            </header>

            <section>
                <RadarRetoqueCard />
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