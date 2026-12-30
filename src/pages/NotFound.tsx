import { Link } from 'react-router-dom';
import { ArrowLeft, Flower2 } from 'lucide-react';

export default function NotFound() {
  return (
    <section className="container-rl flex flex-col items-center py-20 text-center sm:py-28">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-blush text-brand">
        <Flower2 className="h-9 w-9" />
      </span>
      <p className="mt-6 font-script text-4xl leading-none text-brand">Ups…</p>
      <h1 className="mt-2 font-display text-4xl leading-tight font-semibold text-wine sm:text-5xl">
        Esta página no existe
      </h1>
      <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">
        Quizá el enlace cambió o la página se fue volando como una mariposa. Vuelve al inicio o
        explora nuestro catálogo de flores y detalles.
      </p>
      <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
        <Link to="/" className="btn-primary">
          <ArrowLeft className="h-4 w-4" /> Ir al inicio
        </Link>
        <Link to="/catalogo" className="btn-outline">
          Ver catálogo
        </Link>
      </div>
    </section>
  );
}
