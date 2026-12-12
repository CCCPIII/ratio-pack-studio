import { RATIO_PRESETS } from '../lib/ratios';
import { StaticPageShell } from './SiteChrome';

export function RatioReferenceSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-2xs sm:p-8">
        <h2 className="font-serif-editorial text-2xl font-bold text-zinc-900">
          Standard Wall Art Print Ratios &amp; 300 DPI Pixel Chart
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-zinc-600">
          Every digital download listing on Etsy, Shopify, or Gumroad covers 95% of buyer frames
          when packaged into five core aspect ratios. Below are the exact 300 DPI dimensions
          exported by RatioPack Studio.
        </p>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-xs font-semibold tracking-wider text-zinc-500 uppercase">
                <th className="py-3 pr-4">Ratio</th>
                <th className="py-3 pr-4">Max Print (300 DPI)</th>
                <th className="py-3 pr-4">Portrait Pixels</th>
                <th className="py-3 pr-4">US/Canada Frame Sizes</th>
                <th className="py-3">Metric / International</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {RATIO_PRESETS.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-4 font-semibold text-zinc-900">{p.label}</td>
                  <td className="tabular-nums py-3 pr-4 text-zinc-700">
                    {p.targetInches[0]}&quot; × {p.targetInches[1]}&quot;
                  </td>
                  <td className="tabular-nums py-3 pr-4 font-mono text-xs text-zinc-700">
                    {Math.round(p.targetInches[0] * 300)} × {Math.round(p.targetInches[1] * 300)} px
                  </td>
                  <td className="py-3 pr-4 text-zinc-600">{p.printSizesInches.join(', ')}</td>
                  <td className="py-3 text-zinc-600">{p.printSizesCm.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export const STUDIO_FAQS: Array<{ q: string; a: string }> = [
  {
    q: 'Does RatioPack Studio upload my artwork to any server?',
    a: 'No. Every resize, crop, JFIF 300 DPI header injection, Buyer Size Guide generation, and ZIP packaging step happens inside your own browser using HTML5 Canvas and JavaScript. Your unreleased listings never leave your device.',
  },
  {
    q: 'Why can’t buyers just print a 4:5 image at 11×14 or 2:3?',
    a: 'Different frame proportions crop differently. For example, 8×10 (4:5) is noticeably wider than 12×18 (2:3) or A3 (ISO). Providing separate pre-cropped ratio files prevents print shops from slicing off important artwork edges or signatures.',
  },
  {
    q: 'Do exported JPEGs actually carry a 300 DPI metadata tag?',
    a: 'Yes. HTML5 canvas exports usually default to 72 or 96 DPI metadata. RatioPack Studio patches the JFIF APP0 density header directly in the JPEG binary so Photoshop, Lightroom, Illustrator, and print lab kiosks read 300 DPI.',
  },
  {
    q: 'What is included in the one-click Etsy ZIP Pack?',
    a: 'Your ZIP contains every selected ratio JPEG tagged at 300 DPI, an optional high-resolution Buyer Print Size Guide PNG customized with your shop name, and a plain-text README_Print_Sizes.txt file.',
  },
  {
    q: 'What if my original file is smaller than 24×36 inches at 300 DPI?',
    a: 'The live 300 DPI Sharpness Diagnostics panel flags each ratio in green (300+ DPI), amber (200–299 DPI), or red (<200 DPI) and tells you the exact maximum crisp print size in inches so you never oversell a blurry enlargement.',
  },
];

export function InlineFaqSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-2xs sm:p-8">
        <h2 className="font-serif-editorial text-2xl font-bold text-zinc-900">
          Frequently Asked Questions
        </h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {STUDIO_FAQS.map((item) => (
            <div key={item.q} className="rounded-lg border border-zinc-200/80 bg-[#FAF9F6] p-4">
              <h3 className="text-sm font-bold text-zinc-900">{item.q}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">{item.a}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function GuidePage() {
  return (
    <StaticPageShell
      active="guide"
      eyebrow="Seller Playbook"
      title="Complete Wall Art Print Ratios & 300 DPI Packaging Guide"
      description="How independent Etsy, Shopify, and fine-art print sellers structure digital download packs so buyers can print cleanly at home or through local print shops."
    >
      <section className="space-y-3">
        <h2 className="font-serif-editorial text-2xl font-bold text-zinc-900">
          1. The 5 Core Aspect Ratios Every Wall Art Listing Needs
        </h2>
        <p className="text-sm leading-relaxed text-zinc-700">
          Instead of exporting 25 redundant files that exceed Etsy’s 20 MB per-file upload limit, top
          printable shops export one maximum-size 300 DPI master file per aspect ratio:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-zinc-700">
          <li>
            <strong>2:3 Ratio (24×36&quot; master):</strong> Covers 4×6, 6×9, 8×12, 10×15, 12×18,
            16×24, 20×30, and 24×36 inches.
          </li>
          <li>
            <strong>3:4 Ratio (18×24&quot; master):</strong> Covers 6×8, 9×12, 12×16, 15×20, and
            18×24 inches.
          </li>
          <li>
            <strong>4:5 Ratio (16×20&quot; master):</strong> Covers 4×5, 8×10, 12×15, and 16×20
            inches (the #1 US frame size).
          </li>
          <li>
            <strong>11×14 Size (11×14&quot; master):</strong> Dedicated mat-friendly frame proportion
            that cannot scale cleanly from 4:5 or 2:3.
          </li>
          <li>
            <strong>ISO A-Series (A2 master):</strong> Covers A5, A4, A3, and A2 for UK, European,
            and Australian customers.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif-editorial text-2xl font-bold text-zinc-900">
          2. Why DPI Metadata Matters for Print Shops
        </h2>
        <p className="text-sm leading-relaxed text-zinc-700">
          Print kiosks at Staples, FedEx, Officeworks, and local frame shops often inspect a JPEG’s
          JFIF header to verify resolution. Exporting straight from many web apps leaves the tag at
          72 DPI, triggering unnecessary low-resolution warnings even when your pixel dimensions are
          4800×6000. RatioPack Studio patches the JFIF APP0 header to 300 DPI on every exported file.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif-editorial text-2xl font-bold text-zinc-900">
          3. Reducing Support Messages with a Buyer Print Size Guide
        </h2>
        <p className="text-sm leading-relaxed text-zinc-700">
          Most support messages from printable buyers happen because they open a ZIP folder and
          don’t know which file fits an 8×10 or A3 frame. Including the generated{' '}
          <code>Print_Size_Guide.png</code> right inside the ZIP eliminates confusion and makes your
          download look like a boutique brand.
        </p>
      </section>
    </StaticPageShell>
  );
}

export function FaqPage() {
  return (
    <StaticPageShell
      active="faq"
      eyebrow="Help Center"
      title="Frequently Asked Questions"
      description="Answers about 300 DPI calculations, JFIF metadata headers, Etsy ZIP size limits, and browser-only privacy."
    >
      <div className="space-y-5">
        {STUDIO_FAQS.map((item) => (
          <article key={item.q} className="rounded-xl border border-zinc-200 bg-white p-5">
            <h2 className="text-base font-bold text-zinc-900">{item.q}</h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">{item.a}</p>
          </article>
        ))}
      </div>
    </StaticPageShell>
  );
}

export function AboutPage() {
  return (
    <StaticPageShell
      active="about"
      eyebrow="About"
      title="Built for Digital Art Sellers Who Value Craft & Speed"
      description="RatioPack Studio replaces repetitive Canva and Photoshop resizing chores with a fast, private, client-side workbench."
    >
      <section className="space-y-3 text-sm leading-relaxed text-zinc-700">
        <p>
          Preparing five to seven aspect ratios for every new wall art listing used to require manual
          artboards, separate exports, DPI checks, and a separate buyer instruction graphic.
        </p>
        <p>
          RatioPack Studio runs 100% inside modern browser APIs (HTML5 Canvas, binary JFIF header
          patching, and client-side ZIP archiving). Because there is no upload queue or cloud server,
          large 4K+ files stay fast and private on your own machine.
        </p>
      </section>
    </StaticPageShell>
  );
}

export function PrivacyPage() {
  return (
    <StaticPageShell
      active="privacy"
      eyebrow="Privacy Policy"
      title="Zero-Upload Privacy Policy"
      description="Effective Date: December 13, 2026"
    >
      <section className="space-y-4 text-sm leading-relaxed text-zinc-700">
        <div>
          <h2 className="text-base font-bold text-zinc-900">1. Artwork &amp; Files Stay on Your Device</h2>
          <p className="mt-1">
            RatioPack Studio processes all images, crops, size guides, and ZIP archives locally in
            your browser memory. We do not upload, store, inspect, or transmit your artwork files to
            any backend server or third-party AI service.
          </p>
        </div>
        <div>
          <h2 className="text-base font-bold text-zinc-900">2. Accounts &amp; Personal Data</h2>
          <p className="mt-1">
            You do not need an account to use RatioPack Studio. Your shop name and file prefix
            inputs stay in your active browser session.
          </p>
        </div>
        <div>
          <h2 className="text-base font-bold text-zinc-900">3. Static Hosting &amp; Analytics</h2>
          <p className="mt-1">
            This site is served as static files via Cloudflare Pages. Standard HTTP access logs may
            be processed by Cloudflare for security and DDoS protection. If privacy-friendly
            aggregated analytics or advertising tags are added in the future, this policy will be
            updated before activation.
          </p>
        </div>
      </section>
    </StaticPageShell>
  );
}
