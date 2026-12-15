import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="grid min-h-svh place-items-center bg-ink px-6 text-bone">
      <div className="max-w-xl">
        <p className="label mb-6 text-ash">Error 404</p>
        <h1 className="display text-[clamp(3rem,9vw,7rem)] leading-[0.9]">
          Esta página <span className="display-italic">no existe</span>
        </h1>
        <p className="mt-6 text-lg text-bone-2">El enlace puede estar mal escrito o la pieza ya no está publicada.</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/" className="btn btn-solid">Volver al inicio</Link>
          <Link href="/portafolio" className="btn btn-line">Ver portafolio</Link>
        </div>
      </div>
    </main>
  );
}
