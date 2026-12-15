/**
 * Encabezado editorial de las páginas interiores. La etiqueta y el párrafo entran con CSS
 * desde el primer pintado (no esperan a GSAP): así el texto más grande de la vista (LCP)
 * aparece de inmediato también en teléfonos lentos.
 */
export function PageIntro({ label, title, lead, children }: { label: string; title: React.ReactNode; lead?: string; children?: React.ReactNode }) {
  return (
    <header className="wrap pt-[calc(var(--header-h)+64px)] pb-14 md:pt-[calc(var(--header-h)+110px)] md:pb-20">
      <p className="label intro-rise mb-8 text-ash">
        {label}
      </p>
      <h1 className="display max-w-[14ch] text-[clamp(3.4rem,10vw,10rem)]" data-split>
        {title}
      </h1>
      {lead && (
        <p className="intro-rise mt-10 max-w-xl text-lg leading-relaxed text-bone-2 [--rise-delay:.35s] md:text-xl">
          {lead}
        </p>
      )}
      {children}
    </header>
  );
}
