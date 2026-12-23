import Link from "next/link";

export default function NoEncontrada() {
  return (
    <div className="hoja-lg border border-gris-300 px-6 py-16 text-center">
      <h1 className="text-[26px]">Esta solicitud ya no existe</h1>
      <p className="mt-3 text-gris-600">Es posible que alguien la haya eliminado.</p>
      <Link href="/admin/solicitudes" className="boton boton-negro mt-7">Ver solicitudes</Link>
    </div>
  );
}
