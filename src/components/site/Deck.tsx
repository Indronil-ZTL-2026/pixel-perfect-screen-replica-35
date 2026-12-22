import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, type ReactNode } from "react";

import { Button } from "@/components/ui/button";

export type Slide = { kicker: string; title: string; body: ReactNode };

/** A slide deck with next and previous buttons, arrow-key support and a slide list. */
export function Deck({ name, slides, index, onGo }: { name: string; slides: Slide[]; index: number; onGo: (index: number) => void }) {
  const safe = Math.min(slides.length - 1, Math.max(0, index));
  const slide = slides[safe];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (e.key === "ArrowRight" && safe < slides.length - 1) onGo(safe + 1);
      if (e.key === "ArrowLeft" && safe > 0) onGo(safe - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [safe, slides.length, onGo]);

  if (!slide) return null;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h1 className="min-w-0 text-lg font-semibold text-muted-foreground">{name}</h1>
        <p className="shrink-0 text-sm font-semibold text-muted-foreground" aria-live="polite">
          Slide {safe + 1} of {slides.length}
        </p>
      </div>
      <article key={safe} aria-roledescription="slide" aria-label={`${safe + 1} of ${slides.length}: ${slide.title}`} className="mt-3 min-h-[30rem] rounded-[2rem] border border-border bg-card p-6 shadow-lift animate-queue-pop md:p-12">
        <p className="text-sm font-bold uppercase tracking-widest text-primary">
          {String(safe + 1).padStart(2, "0")} · {slide.kicker}
        </p>
        <h2 className="mt-3 max-w-4xl text-3xl font-bold text-primary-deep md:text-5xl">{slide.title}</h2>
        <div className="mt-6 text-lg text-foreground">{slide.body}</div>
      </article>
      <div className="no-print mt-5 grid grid-cols-2 gap-3 sm:flex sm:items-center sm:justify-between">
        <Button size="xl" variant="outline" disabled={safe === 0} onClick={() => onGo(safe - 1)}>
          <ChevronLeft /> Previous
        </Button>
        <Button size="xl" disabled={safe === slides.length - 1} onClick={() => onGo(safe + 1)} className="sm:order-3">
          Next <ChevronRight />
        </Button>
        <ol className="col-span-2 flex flex-wrap justify-center gap-1.5 sm:order-2" aria-label="All slides">
          {slides.map((s, i) => (
            <li key={s.title}>
              <button type="button" onClick={() => onGo(i)} aria-label={`Slide ${i + 1}: ${s.kicker}`} aria-current={i === safe ? "true" : undefined} className={`size-9 rounded-full text-sm font-bold transition-colors ${i === safe ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-accent"}`}>
                {i + 1}
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item, i) => (
        <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
          <span className="mt-2.5 size-2.5 rounded-full bg-coral" aria-hidden="true" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function Cards({ items, cols = 2 }: { items: { title: string; text: ReactNode }[]; cols?: 2 | 3 | 4 }) {
  const grid = cols === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : cols === 3 ? "md:grid-cols-3" : "md:grid-cols-2";
  return (
    <div className={`grid gap-3 ${grid}`}>
      {items.map((item) => (
        <div key={item.title} className="rounded-2xl bg-secondary/70 p-4">
          <h3 className="text-lg font-bold text-primary-deep">{item.title}</h3>
          <div className="mt-1 text-base text-muted-foreground">{item.text}</div>
        </div>
      ))}
    </div>
  );
}
