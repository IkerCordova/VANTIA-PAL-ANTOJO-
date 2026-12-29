import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="grid min-h-[60dvh] place-items-center p-8 text-center">
      <div>
        <h1 className="text-lg font-semibold">Esta página no existe</h1>
        <Link href="/" className="mt-3 inline-block underline underline-offset-4">Volver al Overview</Link>
      </div>
    </div>
  );
}
