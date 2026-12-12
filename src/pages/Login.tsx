import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Scissors, User, Lock, AlertCircle, ArrowRight } from 'lucide-react';

export const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const cleanUsername = username.trim();

    try {
      const response = await fetch('http://localhost:8080/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanUsername, password }),
      });

      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const backendMessage =
            typeof data === 'object' &&
            data !== null &&
            'message' in data &&
            typeof data.message === 'string' &&
            data.message.trim() !== ''
                ? data.message
                : 'Usuario o contraseña incorrectos';
        throw new Error(backendMessage);
      }

      if (
          typeof data !== 'object' ||
          data === null ||
          !('jwt' in data) ||
          typeof data.jwt !== 'string' ||
          data.jwt.trim() === ''
      ) {
        throw new Error('La respuesta no contiene un token válido');
      }

      localStorage.setItem('token', data.jwt.trim());
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al conectar con el servidor');
    } finally {
      setLoading(false);
    }
  };

  return (
      <div className="min-h-screen bg-crema text-carbon flex flex-col justify-center items-center px-4 py-12">
        <div className="w-full max-w-sm">
          {/* Identidad minimalista superior */}
          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-12 h-12 rounded-xl bg-espresso text-crema flex items-center justify-center mb-4">
              <Scissors className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-caramelo font-medium">
              Gestión & Agenda
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-carbon mt-1">
              Estética Unisex
            </h1>
          </div>

          {/* Tarjeta del formulario */}
          <form
              onSubmit={handleSubmit}
              className="bg-marfil border border-arena rounded-2xl p-7 sm:p-8 space-y-5"
          >
            <div className="border-b border-arena pb-4">
              <h2 className="text-lg font-medium text-carbon">Iniciar Sesión</h2>
              <p className="text-xs text-cafe mt-0.5">
                Ingresa tus credenciales para acceder al panel.
              </p>
            </div>

            {error && (
                <div className="flex items-start gap-2.5 bg-vino-bg border border-vino/20 text-vino text-xs rounded-lg p-3.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="username" className="block text-xs font-medium text-cafe">
                Usuario
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-cafe-claro absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                    id="username"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Tu usuario"
                    className="w-full min-h-[48px] bg-crema border border-arena rounded-lg pl-10 pr-3.5 text-sm text-carbon placeholder:text-cafe-claro focus:outline-none focus:border-espresso focus:bg-marfil transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-xs font-medium text-cafe">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-cafe-claro absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                    id="password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[48px] bg-crema border border-arena rounded-lg pl-10 pr-3.5 text-sm text-carbon placeholder:text-cafe-claro focus:outline-none focus:border-espresso focus:bg-marfil transition-colors"
                />
              </div>
            </div>

            <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 bg-espresso text-crema text-sm font-medium rounded-lg hover:bg-espresso-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              <span>{loading ? 'Ingresando...' : 'Entrar'}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <p className="text-center text-[11px] text-cafe-claro mt-6">
            Acceso exclusivo para personal autorizado
          </p>
        </div>
      </div>
  );
};
