"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Compare prices" },
  { href: "/quality", label: "Data quality" },
  { href: "/method", label: "Method" },
];

export default function Nav() {
  const path = usePathname();
  return (
    <header className="nav">
      <div className="wrap">
        <Link href="/" className="wordmark" aria-label="Sticker Shock home">
          <svg width="20" height="20" viewBox="0 0 32 32" aria-hidden="true">
            <line x1="3" y1="17" x2="29" y2="17" stroke="currentColor" strokeWidth="2" />
            <rect x="19" y="8" width="3" height="18" fill="var(--accent)" />
          </svg>
          <span>Sticker Shock</span>
        </Link>
        <nav className="nav-links" aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>
        <span className="nav-meta">CMS hospital price files, northern NJ and NYC</span>
      </div>
    </header>
  );
}
