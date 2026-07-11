import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../utils/AuthContext';
import logo from '../images/brand-logo.svg'
import ThemeToggle from '../components/ThemeToggle';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, isAuthed } = useAuth();

  const from = useMemo(() => {
    return location.state?.from || '/';
  }, [location.state]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Si ya está logueado y cae en /login, lo enviamos al dashboard
  useEffect(() => {
    if (isAuthed) navigate(from, { replace: true });
  }, [isAuthed, from, navigate]);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signIn(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err?.message || 'No se pudo iniciar sesión');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[radial-gradient(circle_at_top_left,rgba(25,183,177,.20),transparent_32%),linear-gradient(135deg,#f8fbff,#eef8fb)] dark:bg-[radial-gradient(circle_at_top_left,rgba(25,183,177,.16),transparent_32%),linear-gradient(135deg,#030712,#111827)] px-4 py-10">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-[1fr_440px] gap-6 items-stretch">
        <section className="hidden lg:flex relative overflow-hidden rounded-3xl border border-white/70 dark:border-white/10 bg-white/70 dark:bg-gray-900/70 shadow-xl p-10 flex-col justify-between">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(11,134,209,.22),transparent_36%)]" />
          <div className="relative">
            <img src={logo} alt="Tu Marca" className="h-20 w-auto" />
            <h1 className="mt-10 text-4xl font-black tracking-tight text-gray-950 dark:text-white">
              Gestión segura para la operación de Tu Marca
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-gray-600 dark:text-gray-300">
              Accede al panel para administrar cotizaciones, pagos, vouchers, planes y usuarios internos desde una experiencia centralizada.
            </p>
          </div>
          <div className="relative grid grid-cols-3 gap-3 text-center">
            {['Cotizaciones', 'Pagos', 'Vouchers'].map((item) => (
              <div key={item} className="rounded-2xl bg-white/80 dark:bg-white/5 border border-white/80 dark:border-white/10 p-4 text-sm font-bold text-gray-700 dark:text-gray-200">
                {item}
              </div>
            ))}
          </div>
        </section>

        <div className="w-full">
          <div className="bg-white/95 dark:bg-gray-900/95 border border-white/80 dark:border-gray-700/60 rounded-3xl shadow-xl overflow-hidden">
          <div className="flex justify-end p-3"><ThemeToggle /></div>
          <div className="px-6 sm:px-8 pb-8">
            <div className="flex flex-col mb-7 text-center items-center justify-center gap-2">
              <div className='flex justify-center items-center lg:hidden'>
                <img src={logo} alt="Tu Marca" height={160} width={160} />
              </div>
              <span className="inline-flex rounded-full bg-teal-500/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-teal-700 dark:text-teal-300">BackOffice</span>
              <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Inicia sesión</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Usa tus credenciales administrativas para continuar.</p>
            </div>

            {error ? (
              <div className="mb-4 rounded-md border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-200">
                {error}
              </div>
            ) : null}

            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                <input
                  type="email"
                  className="form-input w-full"
                  placeholder="tu@email.com"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Contraseña</label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    className="form-input w-full pr-12"
                    placeholder="••••••••"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 px-3 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {showPass ? 'Ocultar' : 'Ver'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn w-full rounded-xl bg-gray-900 text-gray-100 hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-800 dark:hover:bg-white disabled:opacity-60"
              >
                {loading ? 'Entrando…' : 'Entrar'}
              </button>
            </form>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
