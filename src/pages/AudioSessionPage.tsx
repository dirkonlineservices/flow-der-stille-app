import React, { useEffect, useState } from 'react';
import { useParams, Link, useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { 
  Sparkles, Headphones, Play, Pause, ShieldCheck, 
  Moon, Clock, Volume2, ArrowLeft, CheckCircle2, 
  HelpCircle, Shield, Award, Wind, Smartphone, ChevronDown, ChevronUp,
  Brain, Zap, Lock, Gift, Star, BookOpen, AlertCircle, Key, ExternalLink
} from 'lucide-react';
import SEO from '../components/SEO';
import { useAuth } from '../context/AuthContext';
import { getOfflineProductById, DEFAULT_PRODUCTS, PRODUKT_COLUMNS } from '../lib/offlineProductsService';
import { getSupabase } from '../lib/supabaseClient';
import { AudioPlayerButton } from '../components/AudioPlayerButton';
import { HoerprobenPlayer } from '../components/HoerprobenPlayer';
import QuickSocialUnlockBox from '../components/QuickSocialUnlockBox';
import { StoreBadges } from '../components/StoreBadges';
import AudioDisclaimerNotice from '../components/AudioDisclaimerNotice';
import { offlineManager } from '../lib/offlineAudioService';
import { trackMetaViewContent } from '../lib/metaPixel';

export default function AudioSessionPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [productData, setProductData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isOwned, setIsOwned] = useState(false);

  // Produkt-ID flexibel auflösen (z. B. "schlaf", "herzoeffnung", direkte UUID oder Key)
  const resolveProductId = (paramId?: string): string => {
    if (!paramId) return 'selbsthypnose_besser_und_erholsamer_schlaf';
    const lower = paramId.toLowerCase();

    if (lower.includes('schlaf')) return 'selbsthypnose_besser_und_erholsamer_schlaf';
    if (lower.includes('herzoeffnung') || lower.includes('herz')) return 'meditation_zur_herzoeffnung';
    if (lower.includes('pmr') || lower.includes('muskel')) return 'pmr_muskelentspannung';
    if (lower.includes('vertrauen') || lower.includes('selbstbewusstsein')) return 'selbshypnose_mehr_selbsbewusstsein_&_inneres_vertrauen';
    if (lower.includes('fokus') || lower.includes('konzentration')) return 'selbsthypnose_fokus&konzentration';
    if (lower.includes('ernaehrung')) return 'selbsthypnose_ernaehrung';
    if (lower.includes('seele') || lower.includes('wind') || lower.includes('trauer')) return 'wo_die_seele_den_wind_beruehrt';
    if (lower.includes('schmetterling')) return 'hoerbuch_der_tag_an_dem_der_schmetterling_erwachte';
    if (lower.includes('mensch_sein') || lower.includes('echtsein')) return 'mensch_sein';

    return paramId;
  };

  const resolvedId = resolveProductId(id);

  useEffect(() => {
    const isAudiobook = resolvedId.includes('hoerbuch') || resolvedId.includes('schmetterling') || resolvedId.includes('mensch') || resolvedId.includes('echt') || resolvedId.includes('seele') || resolvedId.includes('wind');
    if (isAudiobook) {
      const targetSlug = (resolvedId.includes('seele') || resolvedId.includes('wind'))
        ? 'wo-die-seele-den-wind-beruehrt'
        : (resolvedId.includes('mensch') || resolvedId.includes('echt'))
        ? 'mensch_sein'
        : 'schmetterling';
      navigate(`/hoerbuch/${targetSlug}${location.search}`, { replace: true });
      return;
    }
  }, [resolvedId, navigate, location.search]);

  useEffect(() => {
    async function loadSession() {
      setLoading(true);

      // 1. Zuerst sofort aus Offline-Katalog laden (schnellster First Contentful Paint)
      const offlineProd = getOfflineProductById(resolvedId) || 
                          DEFAULT_PRODUCTS.find(p => p.id === resolvedId || p.id.includes(resolvedId));
      if (offlineProd) {
        setProductData(offlineProd);
      }

      // 2. Kaufstatus aus Offline-Manager prüfen
      const isOfflineOwned = offlineManager.isPurchasedOffline(resolvedId);
      if (isOfflineOwned) {
        setIsOwned(true);
      }

      // 3. Supabase Abfrage
      try {
        const supabase = getSupabase();
        const { data, error } = await supabase
          .from('produkte')
          .select(PRODUKT_COLUMNS)
          .or(`id.eq.${resolvedId},titel.ilike.%${id}%`)
          .limit(1)
          .maybeSingle();

        if (!error && data) {
          setProductData(data);

          if (user) {
            const { data: purchaseData } = await supabase
              .from('kaeufe')
              .select('id')
              .eq('user_id', user.id)
              .eq('produkt_id', data.id)
              .maybeSingle();

            const hasPurchased = !!purchaseData || isOfflineOwned;
            setIsOwned(hasPurchased);
            if (hasPurchased) {
              offlineManager.savePurchasedProducts([data.id]);
            }
          }
        }
      } catch (err) {
        console.warn('Fallback auf Offline-Katalog:', err);
      } finally {
        setLoading(false);
      }
    }

    loadSession();
  }, [resolvedId, id, user]);

  const isFreeProduct = !productData?.preis || Number(productData.preis) === 0;
  // Gratis-Produkte sind ohne Login voll abspielbar (Haftungsausschluss vorab)
  const hasFullAccess = isFreeProduct ? true : isOwned;

  const title = productData?.titel || 'Selbsthypnose: Tiefer und erholsamer Schlaf';
  const description = productData?.beschreibung || 'Gedankenkarussell abschalten: Gleite durch sanfte Trance-Impulse in eine schwere, wohlige Tiefenentspannung und regenerierenden Schlaf.';
  const category = productData?.kategorie || (resolvedId.includes('meditation') ? 'Meditation' : 'Selbsthypnose');
  // Preis mit Komma und geschütztem Leerzeichen, damit das Euro-Zeichen nie allein umbricht
  const priceNumber = Number(String(productData?.preis ?? '').replace(',', '.'));
  const priceDisplay = isFreeProduct
    ? '100% Kostenfrei'
    : `${(Number.isFinite(priceNumber) && priceNumber > 0 ? priceNumber : 1.99).toFixed(2).replace('.', ',')}\u00a0€`;

  // Meta „ViewContent“: einmal pro Produkt, sobald die Produktdaten geladen sind (Retargeting und Optimierung)
  useEffect(() => {
    if (!productData?.id) return;
    trackMetaViewContent({
      content_name: title,
      content_ids: [productData.id],
      content_category: category,
      value: Number(productData.preis) || 0,
    });
  }, [productData?.id]);
  const durationMinutes = Math.floor((productData?.dauer || 774) / 60);

  const getCoverImage = () => {
    if (resolvedId.includes('schlaf')) return '/images/products/cover_schlaf.jpg';
    if (resolvedId.includes('loslassen')) return '/images/products/cover_loslassen.jpg';
    if (resolvedId.includes('innere_ruhe')) return '/images/products/cover_innere_ruhe.jpg';
    if (resolvedId.includes('inneres_kind')) return '/images/products/cover_inneres_kind.jpg';
    if (resolvedId.includes('herzkompass')) return '/images/products/cover_herzkompass.jpg';
    if (resolvedId.includes('herzoeffnung')) return '/images/products/cover_herzoeffnung.jpg';
    if (resolvedId.includes('herz')) return '/images/products/cover_herz.jpg';
    if (resolvedId.includes('vertrauen')) return '/images/products/cover_vertrauen.jpg';
    if (resolvedId.includes('fokus')) return '/images/products/cover_fokus.jpg';
    if (resolvedId.includes('ernaehrung')) return '/images/products/cover_ernaehrung.jpg';
    if (resolvedId.includes('pmr')) return '/images/products/cover_pmr.jpg';
    if (productData?.bild_url) return productData.bild_url;
    return '/images/products/cover_schlaf.jpg';
  };

  const coverImage = getCoverImage();

  const schemaJson = {
    "@context": "https://schema.org",
    "@type": ["Product", "AudioObject"],
    "name": title,
    "description": description,
    "image": `https://flow-der-stille.de${coverImage}`,
    "author": {
      "@type": "Person",
      "name": "Jacqueline Schmetzer"
    },
    "readBy": {
      "@type": "Person",
      "name": "Lisa"
    },
    "publisher": {
      "@type": "Organization",
      "name": "Flow der Stille",
      "url": "https://flow-der-stille.de"
    },
    "inLanguage": "de-DE",
    offers: {
      "@type": "Offer",
      "url": `https://flow-der-stille.de/audio/${resolvedId}`,
      "priceCurrency": "EUR",
      "price": isFreeProduct ? "0.00" : (productData?.preis ? `${productData.preis}` : "1.99"),
      "availability": "https://schema.org/InStock"
    }
  };

  const canonicalSlug = id?.includes('&') 
    ? (id.includes('fokus') ? 'selbsthypnose_fokus' : (id.includes('vertrauen') || id.includes('selbstbewusstsein') ? 'selbsthypnose_selbstbewusstsein' : id))
    : (id || resolvedId);

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-main)] pt-24 pb-20 px-4 sm:px-6">
      <SEO
        title={`${title} | Anhören und freischalten`}
        description={`${description} Gesprochen von Lisa. Jetzt bei Flow der Stille anhören.`}
        canonicalUrl={`https://flow-der-stille.de/audio/${canonicalSlug}`}
        keywords={`${title}, ${category}, kostenlose Selbsthypnose, kostenlose Meditation, geführte Meditation, tiefer Schlaf, Einschlafhilfe, Entspannung, Lisa, Jacqueline, Flow der Stille`}
        schemaJson={schemaJson}
      />

      <div className="max-w-4xl mx-auto space-y-8">
        {/* Zurück-Navigation */}
        <div className="flex items-center justify-between">
          <Link
            to="/ruhe-shop"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-main)] bg-[var(--bg-card)] border border-[var(--border)] px-4 py-2 rounded-full shadow-xs transition-all cursor-pointer"
          >
            <ArrowLeft size={15} />
            <span>Zurück zum Ruhe-Shop und zur Mediathek</span>
          </Link>

          <span className="text-xs font-mono font-bold text-[var(--accent)] bg-[var(--bg-alt)] px-3 py-1.5 rounded-full border border-[var(--border)]">
            {category} • {durationMinutes} Min.
          </span>
        </div>

        {/* Hero Card im Stil der Hörbuch-Seiten */}
        <div className="bg-[var(--bg-card)] rounded-3xl p-6 sm:p-8 border border-[var(--border)] shadow-xl flex flex-col md:flex-row gap-7 sm:gap-8 items-center md:items-start">
          {/* Cover Bild */}
          <div className="w-52 h-52 sm:w-60 sm:h-60 rounded-3xl overflow-hidden shadow-xl border-2 border-[var(--border)] shrink-0 relative group">
            <img
              src={coverImage}
              alt={title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute top-3 left-3 flex flex-wrap gap-2">
              <span className={`px-2.5 py-1 text-[10px] font-bold tracking-wider rounded-lg uppercase shadow-md ${isFreeProduct ? 'bg-[#3F4F3F] text-white' : 'bg-[var(--accent)] text-[var(--on-accent)]'}`}>
                {isFreeProduct ? '100% Kostenfrei (Wert: 1,99 €)' : priceDisplay}
              </span>
            </div>
            {hasFullAccess && (
              <span className="absolute bottom-3 right-3 text-[10px] font-semibold text-white bg-[#3F4F3F]/90 backdrop-blur-xs px-2.5 py-1 rounded-full shadow-md flex items-center gap-1">
                <CheckCircle2 size={12} />
                <span>Freigeschaltet</span>
              </span>
            )}
          </div>

          {/* Details und Beschreibung */}
          <div className="space-y-3.5 text-center md:text-left flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--accent)]/15 text-[var(--accent)] text-xs font-semibold uppercase tracking-wider">
                <Brain size={14} />
                <span>{category} • {durationMinutes} Minuten</span>
              </span>

              {hasFullAccess ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#5F6F5F]/15 text-[#3F4F3F] dark:text-[#C9D1C6] text-xs font-semibold">
                  <CheckCircle2 size={13} />
                  <span>Vollversion aktiv</span>
                </span>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#5F6F5F]/15 text-[#3F4F3F] dark:text-[#C9D1C6] text-xs font-semibold">
                    <Lock size={12} />
                    <span>{isFreeProduct ? 'Gratis nach Registrierung (Wert: 1,99\u00a0€)' : `Einmalig ${priceDisplay} • Kein Abo`}</span>
                  </span>
                  {!isFreeProduct && (
                    <Link
                      to={`/ruhe-shop#product-${resolvedId}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#5F6F5F]/20 hover:bg-[#5F6F5F]/30 text-[#1F2A1F] dark:text-[#D9E0D5] border border-[#5F6F5F]/35 text-xs font-bold shadow-2xs active:scale-95 transition-all cursor-pointer"
                      title="Ohne Registrierung per Magic Link kaufen"
                    >
                      <Key size={13} className="text-[#344034] dark:text-[#8A9A8A] shrink-0" />
                      <span>Express-Kauf mit Magic Link ({priceDisplay})</span>
                    </Link>
                  )}
                </div>
              )}
            </div>

            <h1 className="font-serif font-bold text-2xl sm:text-3xl text-[var(--text-main)] leading-tight">
              {title}
            </h1>

            <p className="text-xs text-[var(--text-muted)] font-medium">
              Text: <strong className="text-[var(--text-main)]">Jacqueline Schmetzer</strong> • Stimme: <strong className="text-[var(--text-main)]">Lisa Ragusa</strong> • <Link to="/ueber-uns" className="text-[var(--accent)] hover:underline">Über uns und Vision →</Link>
            </p>

            <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed whitespace-pre-line">
              {description}
            </p>

            {/* Audio-Hinweis Box */}
            {productData?.audio_hinweis && (
              <div className="p-3.5 bg-[var(--bg-alt)] border border-[var(--border)] rounded-2xl text-xs text-[var(--text-muted)] flex items-start gap-2.5 text-left">
                <Sparkles className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                <span className="leading-relaxed">
                  {productData.audio_hinweis.replace(/^Audio-Hinweis:\s*/i, '')}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 2. AUDIO PLAYER BEREICH (Schlank, modern und einladend) */}
        <div className="bg-[var(--bg-card)] rounded-3xl p-6 sm:p-8 border border-[var(--border)] shadow-md space-y-5">
          <div className="border-b border-[var(--border)] pb-3 flex items-center justify-between">
            <h3 className="font-serif font-semibold text-lg text-[var(--text-main)] flex items-center gap-2">
              <Headphones size={18} className="text-[var(--accent)]" />
              <span>{hasFullAccess ? 'Deine Audio-Sitzung' : 'Hörprobe und Freischaltung'}</span>
            </h3>

            {isFreeProduct && user && (
              <span className="text-xs font-mono font-bold text-[#3F4F3F] dark:text-[#C9D1C6] bg-[#5F6F5F]/15 px-2.5 py-1 rounded-full border border-[#5F6F5F]/25">
                Vollversion freigeschaltet
              </span>
            )}
          </div>

          {/* Haftungsausschluss-Kennzeichnung */}
          <AudioDisclaimerNotice isLoggedIn={!!user} />

          {/* Wenn der Nutzer vollen Zugriff hat: Schlanker AudioPlayerButton */}
          {hasFullAccess ? (
            <div className="pt-2">
              <AudioPlayerButton 
                produkt={productData || { id: resolvedId, titel: title }}
              />
            </div>
          ) : (
            /* Wenn noch kein Vollzugriff: Hörproben-Player mit 25% / 60s Vorschau */
            <div className="space-y-4 pt-1">
              <HoerprobenPlayer 
                produkt={productData || { id: resolvedId, titel: title, dauer: productData?.dauer }}
                variant="full"
                autoPlay={searchParams.get('autoplay') === 'true' || searchParams.get('play') === 'true'}
                enableFloatingPlayer={true}
              />

              {/* Wahlmöglichkeit für Gäste: 1-Klick Registrierung ODER Express-Kauf mit Magic Link */}
              {!user && !isOwned && (
                <div className="pt-3 space-y-4">
                  {/* Express-Kauf Box mit Magic Link (ohne Passwort) */}
                  {!isFreeProduct && (
                    <div className="p-4 sm:p-5 rounded-3xl bg-[#5F6F5F]/10 border border-[#5F6F5F]/25 text-left space-y-3 shadow-2xs">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#5F6F5F]/20 pb-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-xl bg-[#5F6F5F]/20 flex items-center justify-center text-[#344034] dark:text-[#C9D1C6] shrink-0">
                            <Key size={16} />
                          </div>
                          <div>
                            <span className="font-bold text-sm text-stone-950 block">
                              Option 1: Express-Kauf mit Magic Link ({priceDisplay})
                            </span>
                            <span className="text-[11px] text-stone-700 block">
                              100 % ohne Passwort und ohne Benutzerkonto | Sofortiger Zugang
                            </span>
                          </div>
                        </div>

                        <Link
                          to={`/ruhe-shop#product-${resolvedId}`}
                          className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#4F614F] hover:bg-[#3F4F3F] text-white font-bold text-xs shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap active:scale-95 text-center"
                        >
                          <Gift size={14} />
                          <span>Jetzt mit Magic Link kaufen ({priceDisplay}) →</span>
                        </Link>
                      </div>

                      <div className="text-[11px] text-[var(--text-muted)] space-y-1.5 leading-relaxed">
                        <p>
                          <strong className="text-[var(--text-main)]">So einfach funktioniert der Magic Link:</strong> Du bezahlst bequem und sicher (PayPal, Karte oder SEPA). Direkt nach Zahlungseingang wird die Sitzung im Web-Player freigeschaltet und dein persönlicher Zugangs-Link kommt per E-Mail. Klicke einfach auf den Link und höre sofort auf Smartphone, Tablet oder PC weiter.
                        </p>
                        <div className="flex items-center justify-end pt-1">
                          <Link
                            to="/pakete#magic-link"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-stone-950 hover:text-black font-bold underline inline-flex items-center gap-1"
                          >
                            <span>Details und FAQ zum Magic Link ansehen</span>
                            <ExternalLink size={11} className="shrink-0 text-stone-950" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 1-Klick Hörer-Konto (SSO / E-Mail) */}
                  <div className="space-y-2">
                    {!isFreeProduct && (
                      <span className="text-xs font-bold text-[var(--text-muted)] block px-1">
                        Option 2: Kostenloses Hörer-Konto (0 €)
                      </span>
                    )}
                    <QuickSocialUnlockBox
                      produkt={productData || { id: resolvedId, titel: title, preis: productData?.preis, kategorie: category }}
                      returnPath={`/audio/${resolvedId}`}
                      compact={false}
                    />
                  </div>
                </div>
              )}

              {/* Kauf-Button für eingeloggte Nutzer */}
              {user && !isFreeProduct && !isOwned && (
                <div className="pt-2 p-4 sm:p-5 rounded-2xl bg-[#5F6F5F]/10 border border-[#5F6F5F]/25 flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-sm text-stone-950">
                      <Key size={15} className="text-[#344034] dark:text-[#C9D1C6] shrink-0" />
                      <span className="text-stone-950 font-bold">Express-Kauf mit Magic Link ({priceDisplay})</span>
                    </div>
                    <span className="text-xs text-[var(--text-muted)] block leading-relaxed">
                      Sofortige Freischaltung in deiner Mediathek + Magic Link per E-Mail für jedes weitere Gerät. Einmalig {priceDisplay} • 100 % ohne Abo.
                    </span>
                  </div>

                  <Link
                    to={`/ruhe-shop#product-${resolvedId}`}
                    className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#4F614F] hover:bg-[#3F4F3F] text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap active:scale-95 text-center shrink-0"
                  >
                    <Gift size={15} />
                    <span>Jetzt für {priceDisplay} kaufen →</span>
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 3. AUSFÜHRLICHE ERKLÄRUNG ZUR NUTZUNG und VORBEREITUNG */}
        <div className="bg-[var(--bg-card)] rounded-3xl p-6 sm:p-8 border border-[var(--border)] shadow-md space-y-6">
          <div className="border-b border-[var(--border)] pb-3">
            <h3 className="font-serif font-semibold text-xl text-[var(--text-main)] flex items-center gap-2">
              <Sparkles size={20} className="text-[var(--accent)]" />
              <span>Anleitung und Empfehlungen zur Nutzung</span>
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              So holst du das Optimum an Entspannung und Tiefenwirkung aus dieser Sitzung heraus:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {/* Schritt 1: Kopfhörer */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-alt)] border border-[var(--border)] space-y-2">
              <div className="flex items-center gap-2.5 text-[var(--accent)] font-bold text-xs uppercase tracking-wide">
                <Headphones size={16} />
                <span>1. Kopfhörer verwenden</span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                Unsere Aufnahmen sind in sanftem Stereo mit abgestimmten Klangschwingungen hinterlegt. Kopfhörer schirmen störende Umgebungsgeräusche ab und lassen Lisas Stimme direkt in dein Bewusstsein fließen.
              </p>
            </div>

            {/* Schritt 2: Körperhaltung */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-alt)] border border-[var(--border)] space-y-2">
              <div className="flex items-center gap-2.5 text-[var(--accent)] font-bold text-xs uppercase tracking-wide">
                <Moon size={16} />
                <span>2. Bequeme Liege- oder Sitzhaltung</span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                Lege dich am besten flach ins Bett oder auf die Couch. Lockere beengende Kleidung (Gürtel, Kragen) und lasse dein Körpergewicht vollständig in die Unterlage einsinken.
              </p>
            </div>

            {/* Schritt 3: Augen schließen und Atmen */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-alt)] border border-[var(--border)] space-y-2">
              <div className="flex items-center gap-2.5 text-[var(--accent)] font-bold text-xs uppercase tracking-wide">
                <Wind size={16} />
                <span>3. Augen sanft schließen und loslassen</span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                Sobald die Augen geschlossen sind, reduziert das Gehirn Reize um über 80 %. Folge einfach der Stimme. Es gibt nichts richtig oder falsch zu machen. Dein Unterbewusstsein nimmt genau das auf, was du jetzt brauchst.
              </p>
            </div>

            {/* Schritt 4: Smartphone und Flugmodus */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-alt)] border border-[var(--border)] space-y-2">
              <div className="flex items-center gap-2.5 text-[var(--accent)] font-bold text-xs uppercase tracking-wide">
                <Smartphone size={16} />
                <span>4. Flugmodus und dunkles Display</span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                Schalte dein Smartphone vor dem Einschlafen in den Flugmodus. In unserer App für iPhone und Android kannst du das Audio vorab offline speichern und bei gesperrtem, dunklem Display anhören, ganz ohne Strahlung.
              </p>
            </div>
          </div>

          {/* Sicherheitshinweis */}
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-3 text-xs text-[var(--text-muted)]">
            <AlertCircle size={18} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong className="text-[var(--text-main)] font-semibold block mb-0.5">Wichtiger Sicherheitshinweis:</strong>
              Selbsthypnose und Tiefenentspannung führen zu veränderter Aufmerksamkeit. Höre diese Audio-Sessions niemals beim Führen eines Kraftfahrzeugs, beim Fahrradfahren oder beim Bedienen von Maschinen.
            </div>
          </div>
        </div>

        {/* 4. APP DOWNLOAD BANNER */}
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-[#1F2A1F]/30 via-[var(--bg-alt)] to-[var(--bg-card)] border border-[#5F6F5F]/30 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#5F6F5F]/15 text-[#3F4F3F] dark:text-[#C9D1C6] font-bold text-xs uppercase tracking-wider">
              <Smartphone size={13} />
              <span>Offline-Hören im Flugmodus</span>
            </div>
            <h4 className="font-serif font-bold text-xl text-[var(--text-main)]">
              Hol dir die Flow der Stille App für iPhone und Android
            </h4>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] max-w-lg">
              Speichere diese Session mit einem Klick in der App, schalte nachts den Flugmodus ein und lausche ohne störendes Display oder Strahlung am Bett.
            </p>
          </div>

          <StoreBadges source="audio_session_page" className="shrink-0" />
        </div>
      </div>
    </div>
  );
}
