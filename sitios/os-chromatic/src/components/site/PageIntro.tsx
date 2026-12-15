/** Encabezado editorial de las páginas interiores. */
export function PageIntro({ label, title, lead, children }: { label: string; title: React.ReactNode; lead?: string; children?: React.ReactNode }) {
  return (
    <header className="wrap pt-[calc(var(--header-h)+64px)] pb-14 md:pt-[calc(var(--header-h)+110px)] md:pb-20">
      <p className="label mb-8 text-ash" data-reveal>
        {label}
      </p>
      <h1 className="display max-w-[14ch] text-[clamp(3.4rem,10vw,10rem)]" data-split>
        {title}
      </h1>
      {lead && (
        <p className="mt-10 max-w-xl text-lg leading-relaxed text-bone-2 md:text-xl" data-reveal>
          {lead}
        </p>
      )}
      {children}
    </header>
  );
}
