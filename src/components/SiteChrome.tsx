import type { ReactNode } from 'react';
import { Frame, ShieldCheck } from 'lucide-react';

export type NavKey =
  | 'home'
  | 'etsy'
  | 'dpi'
  | 'iso'
  | 'guide'
  | 'faq'
  | 'about'
  | 'privacy';

const NAV_LINKS: Array<{ key: NavKey; label: string; href: string }> = [
  { key: 'home', label: 'Studio', href: '/' },
  { key: 'etsy', label: 'Etsy 5-Ratio Pack', href: '/etsy-wall-art-sizes/' },
  { key: 'dpi', label: '300 DPI Checker', href: '/300-dpi-print-size-checker/' },
  { key: 'iso', label: 'ISO A-Series', href: '/iso-a-series-print-ratios/' },
  { key: 'guide', label: 'Print Guide', href: '/guide/' },
  { key: 'faq', label: 'FAQ', href: '/faq/' },
];

export function SiteNavbar({ active }: { active: NavKey }) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/90 bg-[#FAF9F6]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <a href="/" className="flex items-center gap-2.5 text-zinc-900 no-underline">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#C84B31] text-white shadow-xs">
            <Frame className="h-5 w-5" />
          </span>
          <div>
            <span className="font-serif-editorial text-lg font-bold tracking-tight">
              RatioPack Studio
            </span>
            <span className="hidden text-xs text-zinc-500 sm:block">
              300 DPI Wall Art Cropper &amp; Etsy ZIP Packager
            </span>
          </div>
        </a>

        <nav className="flex flex-wrap items-center gap-1 text-sm">
          {NAV_LINKS.map((item) => {
            const isActive = active === item.key;
            return (
              <a
                key={item.key}
                href={item.href}
                className={`rounded-md px-2.5 py-1.5 font-medium transition-colors ${
                  isActive
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-900'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 lg:flex">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>100% Browser-Side • Zero Uploads</span>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-zinc-200 bg-[#F4F1EA]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="font-serif-editorial text-base font-bold text-zinc-900">
              RatioPack Studio
            </div>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              Client-side 300 DPI print ratio cropper, sharpness checker, and Etsy ZIP packager.
              Your high-resolution artwork never leaves your computer.
            </p>
          </div>
          <div>
            <div className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              Tools
            </div>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href="/" className="text-zinc-700 hover:text-[#C84B31]">
                  Multi-Ratio ZIP Packager
                </a>
              </li>
              <li>
                <a href="/etsy-wall-art-sizes/" className="text-zinc-700 hover:text-[#C84B31]">
                  Etsy Digital Wall Art Sizes
                </a>
              </li>
              <li>
                <a href="/300-dpi-print-size-checker/" className="text-zinc-700 hover:text-[#C84B31]">
                  300 DPI Print Size Checker
                </a>
              </li>
              <li>
                <a href="/iso-a-series-print-ratios/" className="text-zinc-700 hover:text-[#C84B31]">
                  ISO A-Series Print Converter
                </a>
              </li>
            </ul>
          </div>
          <div>
            <div className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              Resources
            </div>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href="/guide/" className="text-zinc-700 hover:text-[#C84B31]">
                  Seller Print &amp; Framing Guide
                </a>
              </li>
              <li>
                <a href="/faq/" className="text-zinc-700 hover:text-[#C84B31]">
                  Frequently Asked Questions
                </a>
              </li>
            </ul>
          </div>
          <div>
            <div className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              Trust &amp; Legal
            </div>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href="/about/" className="text-zinc-700 hover:text-[#C84B31]">
                  About RatioPack Studio
                </a>
              </li>
              <li>
                <a href="/privacy/" className="text-zinc-700 hover:text-[#C84B31]">
                  Privacy Policy (Zero Uploads)
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-8 border-t border-zinc-300/70 pt-6 text-xs text-zinc-500">
          © {new Date().getFullYear()} RatioPack Studio. Built for independent printmakers and digital art sellers.
        </div>
      </div>
    </footer>
  );
}

export function StaticPageShell({
  active,
  title,
  eyebrow,
  description,
  children,
}: {
  active: NavKey;
  title: string;
  eyebrow: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteNavbar active={active} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <div className="border-b border-zinc-200 pb-6">
          <div className="text-xs font-semibold tracking-wider text-[#C84B31] uppercase">
            {eyebrow}
          </div>
          <h1 className="font-serif-editorial mt-2 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-zinc-600">{description}</p>
        </div>
        <div className="mt-8 space-y-8 text-zinc-800">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}
