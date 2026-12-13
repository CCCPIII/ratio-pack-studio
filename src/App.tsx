import {
  AboutPage,
  FaqPage,
  GuidePage,
  InlineFaqSection,
  PrivacyPage,
  RatioReferenceSection,
} from './components/PageSections';
import { SiteFooter, SiteNavbar, type NavKey } from './components/SiteChrome';
import { StudioWorkbench, type StudioInitialConfig } from './components/StudioWorkbench';

export type PageRoute =
  | 'home'
  | 'etsy'
  | 'dpi'
  | 'iso'
  | 'guide'
  | 'faq'
  | 'about'
  | 'privacy'
  | 'not-found';

const PAGE_CONFIGS: Record<'home' | 'etsy' | 'dpi' | 'iso', StudioInitialConfig> = {
  home: {
    badgeText: '100% Browser-Side • True 300 DPI JFIF Headers',
    heroTitle: 'Crop & Package Wall Art Into 5+ Print Ratios in Seconds',
    heroSubtitle:
      'Preview focal crops for 2:3, 3:4, 4:5, 11×14, and ISO A-Series frames, verify 300 DPI sharpness, and download a ready-to-sell Etsy ZIP pack with a matching Buyer Print Size Guide.',
  },
  etsy: {
    badgeText: 'Etsy Printable Listing Packager',
    heroTitle: 'Etsy Digital Wall Art 5-Ratio ZIP Packager',
    heroSubtitle:
      'Generate the exact 5 master files Etsy buyers expect (2:3, 3:4, 4:5, 11×14, ISO A-Series) at 300 DPI, complete with a branded Print Size Guide PNG and README inside one clean ZIP.',
    initialPresetIds: ['2x3', '3x4', '4x5', '11x14', 'iso-a'],
    defaultActiveId: '2x3',
  },
  dpi: {
    badgeText: '300 DPI Print Resolution Diagnostics',
    heroTitle: '300 DPI Print Size & Sharpness Checker',
    heroSubtitle:
      'Check the real maximum crisp print size (inches & cm) of any artwork before listing or sending to a print lab, and export 300 DPI JFIF-tagged JPEGs.',
    initialPresetIds: ['2x3', '3x4', '4x5', '11x14', 'iso-a', '5x7'],
    defaultActiveId: '4x5',
  },
  iso: {
    badgeText: 'International ISO 216 Paper Formats',
    heroTitle: 'ISO A1–A5 International Print Ratio Cropper',
    heroSubtitle:
      'Frame your artwork accurately for A5, A4, A3, A2, and A1 paper sizes (1:1.4142 aspect ratio) alongside US frame ratios without awkward border clipping.',
    initialPresetIds: ['iso-a', '2x3', '4x5'],
    defaultActiveId: 'iso-a',
  },
};

export function resolvePageRoute(pathname: string): PageRoute {
  const clean = pathname.toLowerCase().replace(/index\.html$/, '').replace(/\/+$/, '') || '/';
  if (clean === '/') return 'home';
  if (clean === '/etsy-wall-art-sizes') return 'etsy';
  if (clean === '/300-dpi-print-size-checker') return 'dpi';
  if (clean === '/iso-a-series-print-ratios') return 'iso';
  if (clean === '/guide') return 'guide';
  if (clean === '/faq') return 'faq';
  if (clean === '/about') return 'about';
  if (clean === '/privacy') return 'privacy';
  return 'not-found';
}

export default function App({ initialRoute }: { initialRoute?: PageRoute } = {}) {
  const attrPage =
    typeof document !== 'undefined'
      ? (document.documentElement.dataset.page as PageRoute | undefined)
      : undefined;
  const route =
    initialRoute ||
    attrPage ||
    (typeof window !== 'undefined' ? resolvePageRoute(window.location.pathname) : 'home');

  if (route === 'guide') return <GuidePage />;
  if (route === 'faq') return <FaqPage />;
  if (route === 'about') return <AboutPage />;
  if (route === 'privacy') return <PrivacyPage />;
  if (route === 'not-found') {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteNavbar active="home" />
        <main className="mx-auto flex max-w-2xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
          <div className="text-xs font-bold tracking-widest text-[#C84B31] uppercase">404</div>
          <h1 className="font-serif-editorial mt-2 text-3xl font-bold text-zinc-900">
            Page Not Found
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            The requested print studio page does not exist. Jump back to the main packager below.
          </p>
          <a
            href="/"
            className="mt-6 rounded-lg bg-[#C84B31] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#b13f27]"
          >
            Open RatioPack Studio
          </a>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const navKey: NavKey = route;
  return (
    <div className="min-h-screen flex flex-col">
      <SiteNavbar active={navKey} />
      <main className="flex-1">
        <StudioWorkbench config={PAGE_CONFIGS[route]} />
        <RatioReferenceSection />
        <InlineFaqSection />
      </main>
      <SiteFooter />
    </div>
  );
}
