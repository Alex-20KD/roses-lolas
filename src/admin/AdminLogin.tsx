import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { login } from '../lib/api';
import { LOGO } from '../lib/assets';

interface AdminLoginProps {
  onLoggedIn: (email: string) => void;
}

export default function AdminLogin({ onLoggedIn }: AdminLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    if (!email.trim() || !password) {
      setError('Escribe tu correo y contraseña.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await login(email.trim(), password);
      onLoggedIn(res.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#FBF6F3] px-4 py-10">
      <div
        className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-blush blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-28 -left-24 h-80 w-80 rounded-full bg-[#F7E3D5] blur-3xl"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-md">
        <div className="animate-fade-up rounded-[32px] border border-line/70 bg-white/90 p-7 shadow-[0_35px_70px_-45px_rgba(109,22,51,0.55)] backdrop-blur sm:p-9">
          <div className="text-center">
            <img
              src={LOGO}
              alt="Roses Lolas"
              width={562}
              height={280}
              className="mx-auto h-20 w-auto"
            />
            <p className="mt-4 font-script text-3xl leading-none text-brand">Hola de nuevo</p>
            <h1 className="mt-1.5 font-display text-3xl leading-tight font-semibold text-wine">
              Panel de administración
            </h1>
            <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted">
              Ingresa para gestionar tus pedidos, productos, precios y ajustes de la tienda.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
            <div>
              <label htmlFor="admin-email" className="label-rl">
                Correo electrónico
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  inputMode="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="admin@roseslolas.com"
                  className="input-rl pl-11"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="label-rl">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Tu contraseña"
                  className="input-rl pr-12 pl-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute top-1/2 right-3 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-blush hover:text-brand"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-[#f3c4d0] bg-[#fdecef] px-4 py-3 text-sm leading-relaxed text-[#9b1c3a]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Ingresando…
                </>
              ) : (
                'Ingresar'
              )}
            </button>
          </form>
        </div>

        <div className="mt-5 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-brand"
          >
            <ArrowLeft className="h-4 w-4" /> Volver a la tienda
          </Link>
        </div>
      </div>
    </div>
  );
}
