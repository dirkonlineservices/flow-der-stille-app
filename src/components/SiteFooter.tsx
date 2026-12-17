import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, CreditCard, Landmark, Mail } from 'lucide-react';
import { ProductDisclaimerTrigger } from './ProductDisclaimerTrigger';

type FooterLink = { to: string; label: string };

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Entdecken',
    links: [
      { to: '/ruhe-shop', label: 'Ruhe-Shop' },
      { to: '/hoerbuecher', label: 'Hörbücher' },
      { to: '/meditation', label: 'Meditation' },
      { to: '/selbsthypnose', label: 'Selbsthypnose' },
      { to: '/ueber-uns', label: 'Über uns' },
      { to: '/adventskalender', label: 'Adventskalender' },
      { to: '/klangproben', label: 'Klangproben' },
      { to: '/app', label: 'App für iPhone und Android' },
      { to: '/faq', label: 'FAQ' },
    ],
  },
  {
    title: 'Kauf und Konto',
    links: [
      { to: '/versand', label: 'Versand und Lieferung' },
      { to: '/rueckgaberichtlinie', label: 'Rückgaberichtlinie' },
      { to: '/online-widerruf', label: 'Online-Widerruf' },
      { to: '/konto-loeschen', label: 'Konto löschen' },
    ],
  },
  {
    title: 'Rechtliches',
    links: [
      { to: '/impressum', label: 'Impressum' },
      { to: '/datenschutz', label: 'Datenschutz' },
      { to: '/agb', label: 'AGB' },
      { to: '/rechtliches', label: 'Rechtliche Hinweise' },
      { to: '/impressum#ki-transparenz', label: 'KI-Transparenz' },
    ],
  },
];

// Same frame for every payment mark: white, thin border, fixed height.
const Badge: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <span
    role="img"
    aria-label={title}
    title={title}
    className="inline-flex h-8 min-w-[3.25rem] items-center justify-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 leading-none select-none"
  >
    {children}
  </span>
);

const word = 'font-sans font-extrabold tracking-tight text-[13px]';

const PayPalBadge = () => (
  <Badge title="PayPal">
    <span className={`${word} text-[#003087]`}>
      Pay<span className="text-[#0079C1]">Pal</span>
    </span>
  </Badge>
);

const CardBadge = () => (
  <Badge title="Kredit- oder Debitkarte (über PayPal, ohne PayPal-Konto)">
    <CreditCard size={15} className="text-[#1A1F71]" aria-hidden="true" />
    <span className={`${word} text-[12px] text-[#1A1F71]`}>Karte</span>
  </Badge>
);

const DebitBadge = () => (
  <Badge title="Lastschrift (über PayPal)">
    <Landmark size={14} className="text-[#003A70]" aria-hidden="true" />
    <span className={`${word} text-[12px] text-[#003A70]`}>Lastschrift</span>
  </Badge>
);

const ApplePayBadge = () => (
  <Badge title="Apple Pay (in der iPhone-App)">
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" fill="#000" aria-hidden="true">
      <path d="M16.37 12.73c-.02-2.13 1.74-3.16 1.82-3.21-1-1.45-2.54-1.65-3.08-1.67-1.31-.13-2.56.77-3.22.77-.67 0-1.69-.75-2.78-.73-1.43.02-2.75.83-3.48 2.11-1.49 2.58-.38 6.39 1.07 8.48.71 1.02 1.55 2.17 2.65 2.13 1.07-.04 1.47-.69 2.76-.69 1.28 0 1.65.69 2.77.67 1.15-.02 1.87-1.04 2.57-2.07.81-1.18 1.14-2.33 1.16-2.39-.03-.01-2.22-.85-2.24-3.4zM14.27 6.47c.58-.71.98-1.69.87-2.67-.84.03-1.86.56-2.47 1.27-.54.62-1.02 1.63-.89 2.59.94.07 1.9-.48 2.49-1.19z" />
    </svg>
    <span className={`${word} text-black`}>Pay</span>
  </Badge>
);

const GooglePayBadge = () => (
  <Badge title="Google Pay (in der Android-App)">
    <span className={`${word} text-[14px]`}>
      <span className="text-[#4285F4]">G</span>
    </span>
    <span className={`${word} text-[#3c4043]`}>Pay</span>
  </Badge>
);

interface SiteFooterProps {
  isNativeApp: boolean;
  onLinkClick: (label: string) => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({ isNativeApp, onLinkClick }) => {
  const platform: string =
    typeof window !== 'undefined' ? (window as any).Capacitor?.getPlatform?.() ?? 'web' : 'web';

  const linkClass =
    'text-[13px] text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors';

  return (
    <footer className="w-full mt-10 md:mt-14 border-t border-[#D6D2C6] bg-[var(--bg-footer)]">
      <div className="max-w-5xl xl:max-w-6xl 2xl:max-w-7xl mx-auto px-5 md:px-8 pt-10 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-8">
          {/* Brand and contact */}
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-3" onClick={() => onLinkClick('Logo Footer')}>
              <img src="/logo-192.png" alt="" width={32} height={32} loading="lazy" decoding="async" className="w-8 h-8" />
              <span className="text-lg text-[var(--text-main)]" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}>
                Flow der Stille
              </span>
            </Link>
            <p className="text-[13px] leading-relaxed text-[var(--text-muted)] mb-4 max-w-xs">
              Meditationen, Selbsthypnosen und Hörbücher von Jacqueline, Lisa und Dirk.
            </p>
            <Link
              to="/contact"
              onClick={() => onLinkClick('Kontakt')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#344034] text-white text-[13px] font-semibold hover:bg-[#2a3429] transition-colors"
            >
              <Mail size={15} aria-hidden="true" />
              Kontakt
            </Link>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="text-[11px] uppercase tracking-wider font-bold text-[var(--text-main)] mb-3">
                {col.title}
              </h2>
              <ul className="space-y-2">
                {col.links.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} onClick={() => onLinkClick(link.label)} className={linkClass}>
                      {link.label}
                    </Link>
                  </li>
                ))}
                {col.title === 'Rechtliches' && (
                  <li className="[&_button]:!p-0 [&_button]:!text-[13px] [&_button]:!no-underline [&_button]:text-left">
                    <ProductDisclaimerTrigger />
                  </li>
                )}
              </ul>
            </nav>
          ))}
        </div>

        {/* Secure payment */}
        <div className="mt-10 pt-6 border-t border-[var(--border)] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[var(--text-main)]">
              <Lock size={16} className="text-[var(--accent)]" aria-hidden="true" />
              <span className="text-[13px] font-semibold">Sicher bezahlen</span>
            </div>
            <p className="mt-1 text-[12px] text-[var(--text-muted)]">
              {isNativeApp
                ? platform === 'ios'
                  ? 'Über den App Store, zum Beispiel mit Apple Pay.'
                  : 'Über Google Play, zum Beispiel mit Google Pay.'
                : 'Verschlüsselt über PayPal, auch ohne PayPal-Konto.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            {isNativeApp ? (
              platform === 'ios' ? <ApplePayBadge /> : <GooglePayBadge />
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-1.5">
                  <PayPalBadge />
                  <CardBadge />
                  <DebitBadge />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[12px] text-[var(--text-muted)] mr-0.5">In der App:</span>
                  <ApplePayBadge />
                  <GooglePayBadge />
                </div>
              </>
            )}
          </div>
        </div>

        <p className="mt-6 text-[12px] text-[var(--text-muted)]">
          © {new Date().getFullYear()} Flow der Stille
        </p>
      </div>
    </footer>
  );
};
