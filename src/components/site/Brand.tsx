import { Link } from "@tanstack/react-router";

export function BrandMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" className="fill-primary" />
      <path d="M32 13c-9 0-16 7-16 16 0 11 16 22 16 22s16-11 16-22c0-9-7-16-16-16z" className="fill-background" />
      <path d="M29 22h6v5h5v6h-5v5h-6v-5h-5v-6h5z" className="fill-coral" />
    </svg>
  );
}

export function Brand({ tone = "dark" }: { tone?: "dark" | "light" }) {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-lg" aria-label="Niramoy home">
      <BrandMark />
      <span className="flex flex-col leading-none">
        <span className={`font-display text-xl font-bold ${tone === "light" ? "text-primary-foreground" : "text-primary-deep"}`}>Niramoy</span>
        <span className={`text-xs ${tone === "light" ? "text-primary-foreground/80" : "text-muted-foreground"}`}>নিরাময়</span>
      </span>
    </Link>
  );
}
