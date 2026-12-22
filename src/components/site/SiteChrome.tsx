import { Link } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useI18n } from "@/lib/i18n";

import { Brand } from "./Brand";
import { LangToggle } from "./LangToggle";
import { PRODUCT_PAGES } from "./pages";

const linkBase = "rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground";
const linkActive = { className: "rounded-lg px-3 py-2 text-sm font-semibold bg-secondary text-primary-deep" };

export function SiteHeader({ showLang = false }: { showLang?: boolean }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <header className="no-print sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Brand />
        <nav aria-label="Product pages" className="hidden items-center gap-0.5 lg:flex">
          {PRODUCT_PAGES.map((page) => (
            <Link key={page.to} to={page.to} className={linkBase} activeProps={linkActive} activeOptions={{ exact: true, includeSearch: false }}>
              {showLang ? t(page.label, page.labelBn) : page.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {showLang ? <LangToggle /> : null}
          <Button asChild className="hidden sm:inline-flex">
            <Link to="/demo-user">{showLang ? t("Try the demo", "ডেমো দেখুন") : "Try the demo"}</Link>
          </Button>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="lg:hidden" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetTitle className="font-display">Niramoy</SheetTitle>
              <nav aria-label="Menu" className="mt-4 flex flex-col gap-1">
                <Link to="/" onClick={() => setOpen(false)} className={linkBase} activeProps={linkActive} activeOptions={{ exact: true, includeSearch: false }}>
                  Home
                </Link>
                {PRODUCT_PAGES.map((page) => (
                  <Link key={page.to} to={page.to} onClick={() => setOpen(false)} className={linkBase} activeProps={linkActive} activeOptions={{ exact: true, includeSearch: false }}>
                    {page.label}
                  </Link>
                ))}
                <Link to="/demo-user" onClick={() => setOpen(false)} className={linkBase}>
                  Try as User
                </Link>
                <Link to="/demo-admin" onClick={() => setOpen(false)} className={linkBase}>
                  Try as Admin
                </Link>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="no-print mt-20 bg-primary-deep text-primary-foreground">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <Brand tone="light" />
          <p className="mt-4 max-w-sm text-sm text-primary-foreground/80">
            A clinic and patient queue platform for small towns in Bangladesh. This is a demo with invented patients only. It is not for emergencies: call 999.
          </p>
        </div>
        <nav aria-label="Product pages in footer">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-primary-foreground/70">Product pages</h2>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {PRODUCT_PAGES.map((page) => (
              <li key={page.to}>
                <Link to={page.to} className="underline-offset-4 hover:underline">
                  {page.label}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/docs/prompt" className="underline-offset-4 hover:underline">
                Master prompt
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Demo">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-primary-foreground/70">Demo</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link to="/demo-user" className="underline-offset-4 hover:underline">
                Try as User
              </Link>
            </li>
            <li>
              <Link to="/demo-admin" className="underline-offset-4 hover:underline">
                Try as Admin
              </Link>
            </li>
            <li>
              <Link to="/app" className="underline-offset-4 hover:underline">
                Open the app
              </Link>
            </li>
            <li>
              <Link to="/admin" className="underline-offset-4 hover:underline">
                Admin
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}

export function PageShell({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro: string; children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main>
        <section className="border-b border-border bg-secondary/50">
          <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">{eyebrow}</p>
            <h1 className="mt-2 max-w-3xl text-4xl font-bold text-primary-deep md:text-5xl">{title}</h1>
            <p className="mt-4 max-w-3xl text-lg text-muted-foreground">{intro}</p>
          </div>
        </section>
        <div className="mx-auto max-w-6xl space-y-14 px-4 py-12">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function Section({ title, lead, children, id }: { title: string; lead?: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-2xl font-bold text-primary-deep md:text-3xl">{title}</h2>
      {lead ? <p className="mt-2 max-w-3xl text-muted-foreground">{lead}</p> : null}
      <div className="mt-6">{children}</div>
    </section>
  );
}

export function Assumption({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-baseline gap-1.5">
      <span className="rounded-md bg-coral-soft px-1.5 py-0.5 text-xs font-bold uppercase tracking-wide text-coral-foreground">Assumption</span>
      <span>{children}</span>
    </span>
  );
}

export function DataTable({ head, rows, caption }: { head: string[]; rows: ReactNode[][]; caption: string }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-soft">
      <table className="w-full min-w-[640px] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-secondary text-secondary-foreground">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-3 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-border align-top">
              {row.map((cell, j) => (
                <td key={j} className={`px-4 py-3 ${j === 0 ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
