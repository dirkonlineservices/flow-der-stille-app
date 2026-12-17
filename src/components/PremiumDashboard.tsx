import React, { useEffect, useState } from 'react';
import { trackMetaInitiateCheckout } from '../lib/metaPixel';
import { getSupabase } from '../lib/supabaseClient';
import { Search, CreditCard, Loader2, Lock, Sparkles, CheckCircle2, Mail, ArrowLeft, ArrowRight, ChevronDown, ChevronUp, Headphones, Play, Key, ExternalLink, RotateCcw } from 'lucide-react';
import { AudioPlayerButton } from './AudioPlayerButton';
import { PayPalCheckoutButton } from './PayPalCheckoutButton';
import { ProductDisclaimerTrigger } from './ProductDisclaimerTrigger';
import { useAuth } from '../context/AuthContext';
import UnlockBanner from './UnlockBanner';
import { BillingService, getPlayStoreProductId, REVERSE_PLAY_STORE_PRODUCT_MAP, pushToDataLayer, getStoreName, isIOSApp } from '../lib/billing';
import { handlePurchaseSuccess } from '../lib/googlePlayVerification';
import { verifyApplePurchase } from '../lib/appleVerification';
import { transactionLogger } from '../lib/transactionLogger';
import { HoerprobenPlayer, hasHoerprobe } from './HoerprobenPlayer';
import QuickSocialUnlockBox from './QuickSocialUnlockBox';
import { reportAbandonedCheckout } from '../lib/checkoutAbandonment';
import { useSearchParams, useLocation, useNavigate, Link } from 'react-router-dom';
import { PurchaseToast, PurchaseToastData } from './PurchaseToast';
import { offlineManager } from '../lib/offlineAudioService';
import { 
  getOfflineProducts, 
  saveOfflineProducts, 
  getOfflineProductById, 
  getCachedPurchases, 
  saveCachedPurchases,
  PRODUKT_COLUMNS
} from '../lib/offlineProductsService';
import { ProductRating } from './ProductRating';
import { getAllProductRatings } from '../lib/reviewsService';
import { useLivePromo, applyPromo, formatEuro } from '../lib/promo';

export default function PremiumShopDashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // ⚡ Sofortige Offline-Verfügbarkeit für den Flugmodus (0ms Ladezeit)
  const initialProducts = getOfflineProducts();
  const [produkte, setProdukte] = useState<any[]>(initialProducts);
  const [gekauftIds, setGekauftIds] = useState<Set<string>>(() => {
    const set = new Set<string>();
    offlineManager.getPurchasedProducts().forEach(id => set.add(id));
    return set;
  });
  const [loading, setLoading] = useState(initialProducts.length === 0);
  const [showUnlockBanner, setShowUnlockBanner] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('Alle');
  const [sortBy, setSortBy] = useState('Standard');
  const [searchParams] = useSearchParams();
  const [productRatings, setProductRatings] = useState<Record<string, { average: number; count: number }>>({});

  useEffect(() => {
    getAllProductRatings().then(ratings => {
      if (ratings && Object.keys(ratings).length > 0) {
        setProductRatings(ratings);
      }
    });
  }, []);

  // ─── Menü für gekaufte Produkte: standardmäßig eingeklappt ───────────────
  const [isPurchasedMenuOpen, setIsPurchasedMenuOpen] = useState(false);

  // ─── Gekaufte Produktkarten im Katalog: standardmäßig eingeklappt ─────────
  // Set enthält die IDs der aktuell AUFGEKLAPPTEN Karten
  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(new Set());

  const toggleProductExpand = (productId: string) => {
    setExpandedProducts(prev => {
      const next = new Set(prev);
      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.add(productId);
      }
      return next;
    });
  };

  const expandAllPurchased = () => {
    const allPurchasedIds = produkte
      .filter(p => {
        const playId = getPlayStoreProductId(p.id);
        return isVip || gekauftIds.has(p.id) || gekauftIds.has(playId) || offlineManager.isPurchasedOffline(p.id);
      })
      .map(p => p.id);
    setExpandedProducts(new Set(allPurchasedIds));
  };

  const collapseAllPurchased = () => {
    setExpandedProducts(new Set());
  };

  // URL-Filter-Parameter beim ersten Laden auslesen (?filter=Meditation etc.)
  useEffect(() => {
    const filterParam = searchParams.get('filter');
    if (filterParam) {
      setActiveFilter(filterParam);
    }
  }, []);

  // Nach Login-Redirect: Zum Produkt scrollen wenn ein #product-XXX Hash in der URL steckt
  useEffect(() => {
    const hash = location.hash; // z.B. "#product-fds_herzoeffnung_meditation"
    if (!hash || !hash.startsWith('#product-')) return;

    // Warte bis Produkte gerendert sind (Daten aus Supabase brauchen einen Moment)
    const scrollToProduct = () => {
      const el = document.getElementById(hash.slice(1)); // hash ohne das "#"
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        // Hash nach dem Scrollen entfernen damit er nicht stört
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    };

    // Versuch 1: sofort (für den Fall, dass Produkte schon gecacht sind)
    const t1 = setTimeout(scrollToProduct, 400);
    // Versuch 2: nach längerer Wartezeit (Supabase-Ladeverzögerung)
    const t2 = setTimeout(scrollToProduct, 1400);

    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [location.hash, loading]);

  const handleJumpToProduct = (productId: string) => {
    setActiveFilter('Alle');
    setTimeout(() => {
      const el = document.getElementById(`product-${productId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        window.location.hash = `product-${productId}`;
      }
    }, 100);
  };
  
  const [isVip, setIsVip] = useState(false);
  const [myPurchases, setMyPurchases] = useState<any[]>([]);
  const [loadingPurchases, setLoadingPurchases] = useState(true);

  const isNativeApp = BillingService.isNative();
  const promo = useLivePromo();
  const HEART_OPENING_ID = 'fds_herzoeffnung_meditation';
  
  // Zieht den Key aus .env oder nutzt Fallback für veröffentlichte Apps
  const PAYPAL_CLIENT_ID = import.meta.env.VITE_PAYPAL_CLIENT_ID || "BAAKqq0F1xbok5dmAg0bFJL6dvnPRzq-Pe53JEyL5nZbWvHSg5DZlFZHzwsxJZ2JkS9Q1uKJ4OtVDZsWEk";

  useEffect(() => {
    loadShopData();
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchMyPurchases();
    } else {
      setMyPurchases([]);
      setLoadingPurchases(false);
    }
  }, [user, gekauftIds]);

  const fetchMyPurchases = async () => {
    // 1. Sofort aus lokalem Cache laden (0ms Ladezeit im Flugmodus)
    const cached = getCachedPurchases();
    if (cached && cached.length > 0) {
      setMyPurchases(cached);
      setLoadingPurchases(false);
    }

    // Falls keine DB-Käufe im Cache, aber offlineManager hat IDs:
    const offlineIds = offlineManager.getPurchasedProducts();
    if ((!cached || cached.length === 0) && offlineIds.length > 0) {
      const fallbackList = offlineIds.map(id => ({
        id: `offline_${id}`,
        produkt_id: id,
        created_at: new Date().toISOString()
      }));
      setMyPurchases(fallbackList);
      setLoadingPurchases(false);
    }

    if (!user) {
      setLoadingPurchases(false);
      return;
    }

    try {
      const supabase = getSupabase();
      const targetUserIds: string[] = [user.id];
      const cleanEmail = (user.email || '').toLowerCase().trim();
      let aliasEmail: string | null = null;
      if (cleanEmail.endsWith('@gmail.com')) {
        aliasEmail = cleanEmail.replace('@gmail.com', '@googlemail.com');
      } else if (cleanEmail.endsWith('@googlemail.com')) {
        aliasEmail = cleanEmail.replace('@googlemail.com', '@gmail.com');
      }

      if (aliasEmail) {
        try {
          const { data: aliasProfiles } = await Promise.race([
            supabase.from('profiles').select('id').in('email', [cleanEmail, aliasEmail]),
            new Promise<never>((_, r) => setTimeout(() => r(new Error('timeout')), 2500))
          ]);
          if (aliasProfiles && aliasProfiles.length > 0) {
            aliasProfiles.forEach((p: any) => {
              if (p.id && !targetUserIds.includes(p.id)) {
                targetUserIds.push(p.id);
              }
            });
          }
        } catch {}
      }

      // Schneller Timeout gegen Netzwerk-Hänger im Flugmodus
      const { data, error } = await Promise.race([
        supabase.from('kaeufe').select('*').in('user_id', targetUserIds).order('created_at', { ascending: false }),
        new Promise<never>((_, r) => setTimeout(() => r(new Error('timeout')), 3000))
      ]);

      if (!error && data) {
        setMyPurchases(data);
        saveCachedPurchases(data);
      }
    } catch (e) {
      console.log('[OfflineMode] Verwende gecachte Einkäufe im Flugmodus');
    } finally {
      setLoadingPurchases(false);
    }
  };

  useEffect(() => {
    try {
      const hash = window.location.hash;
      if (hash && hash.startsWith('#product-') && produkte.length > 0) {
        const targetId = hash.replace('#product-', '');
        const timer = setTimeout(() => {
          const el = document.getElementById(`product-${targetId}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 300);
        
        const fallbackTimer = setTimeout(() => {
          const el = document.getElementById(`product-${targetId}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 1000);

        return () => {
          clearTimeout(timer);
          clearTimeout(fallbackTimer);
        };
      }
    } catch (e) {
      console.error('Hash handling error:', e);
    }
  }, [produkte]);

  async function loadShopData() {
    try {
      // 1. Zuerst immer den gebündelten / gecachten Offline-Katalog laden (sofort sichtbar!)
      let finalProdukte = getOfflineProducts();
      setProdukte(finalProdukte);

      const supabase = getSupabase();
      try {
        const prodRes: any = await Promise.race([
          supabase.from('produkte').select(PRODUKT_COLUMNS),
          new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Products Timeout')), 3500))
        ]);
        if (!prodRes.error && prodRes.data && prodRes.data.length > 0) {
          finalProdukte = prodRes.data;
          saveOfflineProducts(prodRes.data);
          setProdukte(finalProdukte);
        }
      } catch (netErr) {
        console.log('[OfflineMode] Supabase Produkte nicht erreichbar, nutze Offline-Katalog:', netErr);
      }

      let gekaufteSet: Set<string> = new Set();
      let userIsVip = false;

      // Offline gespeicherte Käufe hinzunehmen (für Flugmodus und Web-Offline)
      const offlineIds = offlineManager.getPurchasedProducts();
      offlineIds.forEach((offId) => {
        gekaufteSet.add(offId);
        const pId = getPlayStoreProductId(offId);
        gekaufteSet.add(pId);
        const dbId = REVERSE_PLAY_STORE_PRODUCT_MAP[offId] || REVERSE_PLAY_STORE_PRODUCT_MAP[pId];
        if (dbId) gekaufteSet.add(dbId);
      });

      if (user) {
        try {
          // Automatic resolution for @gmail.com <-> @googlemail.com aliases
          const targetUserIds: string[] = [user.id];
          const cleanEmail = (user.email || '').toLowerCase().trim();
          let aliasEmail: string | null = null;
          if (cleanEmail.endsWith('@gmail.com')) {
            aliasEmail = cleanEmail.replace('@gmail.com', '@googlemail.com');
          } else if (cleanEmail.endsWith('@googlemail.com')) {
            aliasEmail = cleanEmail.replace('@googlemail.com', '@gmail.com');
          }

          if (aliasEmail) {
            try {
              const aliasRes: any = await Promise.race([
                supabase.from('profiles').select('id').in('email', [cleanEmail, aliasEmail]),
                new Promise<never>((_, r) => setTimeout(() => r(new Error('timeout')), 2500))
              ]);
              if (aliasRes?.data && aliasRes.data.length > 0) {
                aliasRes.data.forEach((p: any) => {
                  if (p.id && !targetUserIds.includes(p.id)) {
                    targetUserIds.push(p.id);
                  }
                });
              }
            } catch {}
          }

          const [kaufRes, vipRes]: any = await Promise.race([
            Promise.all([
              supabase.from('kaeufe').select('produkt_id').in('user_id', targetUserIds),
              supabase.from('vip_zugang').select('user_id').in('user_id', targetUserIds)
            ]),
            new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Purchases Timeout')), 3500))
          ]);

          if (!kaufRes?.error && kaufRes?.data) {
            // Online check succeeded: drop locally cached IDs and use the database state only
            gekaufteSet = new Set();
            kaufRes.data.forEach((k: any) => {
              const rawId = k.produkt_id;
              if (rawId) {
                gekaufteSet.add(rawId);
                const playId = getPlayStoreProductId(rawId);
                gekaufteSet.add(playId);
                const dbId = REVERSE_PLAY_STORE_PRODUCT_MAP[rawId] || REVERSE_PLAY_STORE_PRODUCT_MAP[playId];
                if (dbId) gekaufteSet.add(dbId);
              }
            });
          }

          // Nach erfolgreicher Prüfung den Stand lokal sichern (ersetzt alte Einträge)
          if (!kaufRes?.error && kaufRes?.data) {
            offlineManager.replacePurchasedProducts(Array.from(gekaufteSet));
          }

          if (!vipRes?.error && vipRes?.data) {
            userIsVip = vipRes.data.length > 0;
          }
        } catch (e) {
          console.log('[OfflineMode] Verwende Offline-Kaufstatus im Flugmodus');
        }
      }
      
      setProdukte(finalProdukte);
      setGekauftIds(gekaufteSet);
      setIsVip(userIsVip);

      // 1. Produkte als Array initialisieren (Batch-Registrierung für Cordova Purchase Store)
      if (BillingService.isNative() && finalProdukte.length > 0) {
        BillingService.registerAllProducts(finalProdukte, async (transaction?: any) => {
          // cordova-plugin-purchase v13: Produkt steht in products[0].id, der Google-Token in purchaseId
          const productId = transaction?.products?.[0]?.id;
          if (!productId) {
            throw new Error('Kauf ohne Produkt-ID erhalten.');
          }
          const kaufProdukt = finalProdukte.find((p: any) => getPlayStoreProductId(p) === productId);
          const price = Number(kaufProdukt?.preis) || 1.99;

          const vResult = isIOSApp()
            ? await verifyApplePurchase({ transactionId: transaction.transactionId, productId })
            : await handlePurchaseSuccess({
                purchaseToken: transaction?.purchaseId || transaction?.transactionId,
                productId,
                price
              });

          setShowUnlockBanner(true);
          setTimeout(() => {
            loadShopData();
            setShowUnlockBanner(false);
          }, 2500);

          return vResult;
        });
      }
    } catch (error: any) {
      console.error("Fehler beim Laden:", error);
      setProdukte([]);
    } finally {
      setLoading(false);
    }
  }

  const handleProductPurchaseSuccess = async (prod: any) => {
    await loadShopData();
    const id = prod?.id?.toLowerCase() || '';
    const title = prod?.titel?.toLowerCase() || '';
    const kat = prod?.kategorie?.toLowerCase() || '';
    const isAudiobook = id.includes('schmetterling') || id.includes('hoerbuch') || 
                        title.includes('schmetterling') || title.includes('hörbuch') || title.includes('hoerbuch') ||
                        kat.includes('hörbuch') || kat.includes('hoerbuch');
    if (isAudiobook) {
      setTimeout(() => {
        navigate(`/hoerbuch/${prod.id || 'hoerbuch_der_tag_an_dem_der_schmetterling_erwachte'}?purchased=true&play=true`);
      }, 1500);
    }
  };

  const getProductCoverImage = (prod: any) => {
    if (prod.image_url) return prod.image_url;
    
    const id = prod.id?.toLowerCase() || '';
    const title = prod.titel?.toLowerCase() || '';
    const kat = prod.kategorie?.toLowerCase() || '';

    if (id.includes('rauhn') || title.includes('rauhn') || title.includes('yggdrasil')) {
      return '/images/products/cover_rauhnaechte.jpg?v=2';
    }
    if (id.includes('seele') || id.includes('wind') || title.includes('seele') || title.includes('wind')) {
      return '/images/products/cover_seele_wind.jpg';
    }
    if (id.includes('mensch_sein') || id.includes('echtsein') || title.includes('echtsein') || title.includes('echten menschen')) {
      return '/images/products/cover_mensch_sein.jpg?v=2';
    }
    if (id.includes('sternenlicht') || title.includes('sternenlicht')) {
      return '/images/products/cover_sternenlichter.jpg';
    }
    if (id.includes('schmetterling') || title.includes('schmetterling') || id.includes('hoerbuch') || title.includes('hörbuch') || title.includes('hoerbuch')) {
      return '/images/products/cover_schmetterling.jpg';
    }
    if (id.includes('schlaf') || title.includes('schlaf')) {
      return '/images/products/cover_schlaf.jpg';
    }
    if (id.includes('inneres_kind') || id.includes('inneres-kind') || title.includes('inneres kind')) {
      return '/images/products/cover_inneres_kind.jpg';
    }
    if (id.includes('herzkompass') || title.includes('herzkompass')) {
      return '/images/products/cover_herzkompass.jpg';
    }
    if (id.includes('herzoeffnung') || title.includes('herzöffnung') || title.includes('herz-öffnung')) {
      return '/images/products/cover_herzoeffnung.jpg';
    }
    if (id.includes('innere_ruhe') || id.includes('innere-ruhe') || title.includes('innere ruhe')) {
      return '/images/products/cover_innere_ruhe.jpg';
    }
    if (id.includes('loslassen') || title.includes('loslassen')) {
      return '/images/products/cover_loslassen.jpg';
    }
    if (id.includes('pmr') || title.includes('muskelentspannung') || title.includes('progressive')) {
      return '/images/products/cover_pmr.jpg';
    }
    if (id.includes('atem') || title.includes('atemarbeit') || title.includes('pranayama')) {
      return '/images/products/cover_atemarbeit.jpg';
    }
    if (id.includes('fokus') || title.includes('fokus') || title.includes('klarheit')) {
      return '/images/products/cover_fokus.jpg';
    }
    if (id.includes('vertrauen') && !id.includes('selbstbewusstsein')) {
      return '/images/products/cover_vertrauen.jpg';
    }
    if (id.includes('selbstbewusstsein') || title.includes('selbstbewusstsein') || title.includes('vertrauen')) {
      return '/images/products/cover_selbstbewusst.jpg';
    }
    if (id.includes('ernaehrung') || id.includes('gesund') || title.includes('ernährung') || title.includes('lebensstil')) {
      return '/images/products/cover_ernaehrung.jpg';
    }
    if (title.includes('herz')) {
      return '/images/products/cover_herz.jpg';
    }

    if (kat.includes('kinder')) return '/images/products/cover_sternenlichter.jpg';
    if (kat.includes('hörbuch') || kat.includes('hoerbuch')) return '/images/products/cover_schmetterling.jpg';
    if (kat.includes('meditation')) return '/images/products/cover_innere_ruhe.jpg';
    if (kat.includes('hypnose')) return '/images/products/cover_fokus.jpg';
    return '/images/products/cover_loslassen.jpg';
  };

  const isProductPurchased = (prod: any) => {
    if (!prod) return false;
    const playId = getPlayStoreProductId(prod.id);
    return isVip || gekauftIds.has(prod.id) || gekauftIds.has(playId) || offlineManager.isPurchasedOffline(prod.id);
  };

  const purchasedProductsCount = produkte.filter(p => isProductPurchased(p) && parseFloat(p.preis) > 0).length;

  const filteredProdukte = produkte.filter(prod => {
    // 1. Inaktive Produkte laut Supabase (is_active = false) automatisch ausblenden
    if (prod.is_active === false) {
      return false;
    }

    // Deaktivierte Produkte im Frontend ausblenden (z. B. "meditation_loslassen")
    const pId = (prod.id || '').toLowerCase();
    const pTitle = (prod.titel || '').toLowerCase();
    if (pId.includes('loslassen') || pTitle.includes('loslassen')) {
      return false;
    }

    const matchesSearch = prod.titel?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          prod.beschreibung?.toLowerCase().includes(searchQuery.toLowerCase());
    
    let matchesCategory = true;
    const catLower = prod.kategorie?.toLowerCase() || '';
    const titleLower = prod.titel?.toLowerCase() || '';

    if (activeFilter === 'Gekaufte Produkte' || activeFilter === 'Gekauft') {
        matchesCategory = isProductPurchased(prod) && parseFloat(prod.preis) > 0;
    } else if (activeFilter === 'Kostenfrei') {
        matchesCategory = parseFloat(prod.preis) === 0;
    } else if (activeFilter === 'Hörbücher' || activeFilter === 'Hörbuch') {
        matchesCategory = catLower.includes('hörbuch') || catLower.includes('hoerbuch') || titleLower.includes('hörbuch') || titleLower.includes('hoerbuch') || titleLower.includes('schmetterling');
    } else if (activeFilter === 'Meditation') {
        matchesCategory = catLower.includes('meditation') || titleLower.includes('meditation') || titleLower.includes('herzöffnung') || titleLower.includes('loslassen');
    } else if (activeFilter === 'Entspannungsübungen') {
        matchesCategory = catLower.includes('entspannung') || titleLower.includes('entspannung') || titleLower.includes('muskelentspannung');
    } else if (activeFilter === 'Selbsthypnose') {
        matchesCategory = catLower.includes('hypnose') || titleLower.includes('hypnose') || titleLower.includes('selbstbewusstsein') || titleLower.includes('fokus') || titleLower.includes('ernährung');
    } else if (activeFilter === 'Hörprobe') {
        matchesCategory = !!prod.hoerprobe_url && prod.hoerprobe_url.trim() !== '';
    }

    return matchesSearch && matchesCategory;
  });

  // Formatiert eine Laufzeit (Sekunden oder "mm:ss" / "hh:mm:ss") inkl. Einheit.
  // Ab 60 Minuten: "2 Std. 59 Min.", darunter: "17:48 Min."
  const formatDuration = (dauerStr: any) => {
    if (!dauerStr && dauerStr !== 0) return '';
    const str = String(dauerStr).trim();
    let totalSeconds: number;
    if (str.includes(':')) {
      const parts = str.split(':').map((p) => parseInt(p, 10) || 0);
      if (parts.length === 2) totalSeconds = parts[0] * 60 + parts[1];
      else if (parts.length === 3) totalSeconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
      else return str;
    } else {
      totalSeconds = parseInt(str.replace(/\D/g, ''), 10);
      if (isNaN(totalSeconds)) return str;
    }

    if (totalSeconds >= 3600) {
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.round((totalSeconds % 3600) / 60);
      return minutes > 0 ? `${hours}\u00A0Std. ${minutes}\u00A0Min.` : `${hours}\u00A0Std.`;
    }

    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds < 10 ? `0${seconds}` : seconds}\u00A0Min.`;
  };

  const categories = [
    'Alle',
    ...(user || purchasedProductsCount > 0 ? ['Gekaufte Produkte'] : []),
    'Hörbücher',
    'Meditation',
    'Selbsthypnose',
    'Entspannungsübungen',
    'Kostenfrei',
    'Hörprobe'
  ];

  const getCategoryBadgeStyle = (_katStr: string = '') =>
    // One calm style for every category (design variant B): dark sage, no rainbow.
    'bg-[#344034]/90 text-white border border-white/20';

  const sortedProdukte = [...filteredProdukte].sort((a, b) => {
      if (sortBy === 'Preis: Aufsteigend') {
          return parseFloat(a.preis) - parseFloat(b.preis);
      } else if (sortBy === 'Preis: Absteigend') {
          return parseFloat(b.preis) - parseFloat(a.preis);
      }
      // Standard-Hierarchie: Hörbücher chronologisch ganz oben untereinander
      const getPriority = (id: string = '', kat: string = '') => {
        if (id.includes('schmetterling')) return 1;
        if (id.includes('seele') || id.includes('wind') || id.includes('trauer')) return 2;
        if (id.includes('mensch') || id.includes('echt')) return 3;
        if (kat.toLowerCase().includes('hörbuch') || kat.toLowerCase().includes('hoerbuch')) return 4;
        return 10;
      };
      const prioA = getPriority(a.id, a.kategorie);
      const prioB = getPriority(b.id, b.kategorie);
      if (prioA !== prioB) {
        return prioA - prioB;
      }
      return 0;
  });

  if (loading) return <div className="p-10 text-center text-[var(--text-muted)] animate-pulse">Inhalte werden aus der Datenbank geladen...</div>;

  return (
    <div className="max-w-5xl mx-auto p-2 pb-4 lg:p-4 lg:pb-6 font-sans bg-[var(--bg-main)]">
      <header className="mb-5 lg:mb-6 text-center relative">
        <Link 
          to="/" 
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors mb-3 sm:mb-0 sm:absolute sm:left-0 sm:top-1/2 sm:-translate-y-1/2 bg-[var(--bg-card)] border border-[var(--border)] px-3 py-1.5 rounded-full shadow-xs cursor-pointer"
        >
          <ArrowLeft size={14} />
          <span>Zurück</span>
        </Link>
        <h1 className="text-3xl lg:text-4xl font-serif text-[var(--text-main)]">Ruhe-Shop</h1>
        <p className="text-[var(--text-muted)] mt-1.5 text-sm italic">Hörbücher, Meditationen und Selbsthypnosen einzeln ab 1,99&nbsp;€ | 100&nbsp;% ohne Abo.</p>
      </header>

      <div className="mb-8 flex flex-col gap-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={18} />
          <input 
            type="text"
            placeholder="Suche im Ruhe-Shop (z. B. Schlaf, Herzöffnung, Loslassen)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-all shadow-sm"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {categories.map(cat => {
            const isGekauft = cat === 'Gekaufte Produkte';
            const isActive = activeFilter === cat;
            const badgeText = isGekauft && purchasedProductsCount > 0 ? ` (${purchasedProductsCount})` : '';

            return (
              <button
                key={cat}
                onClick={() => setActiveFilter(cat)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                  isActive 
                    ? isGekauft
                      ? 'bg-[#4F614F] text-white shadow-sm ring-2 ring-[#8A9A8A]/40'
                      : 'bg-[var(--accent)] text-[var(--on-accent)] shadow-sm' 
                    : isGekauft
                      ? 'bg-[#F4F6F2] dark:bg-[#1F2A1F]/40 text-[#344034] dark:text-[#C9D1C6] border border-[#C9D1C6] dark:border-[#344034] hover:bg-[#EBEFE8] dark:hover:bg-[#2A3429]/50'
                      : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border)] hover:bg-[var(--bg-alt)]'
                }`}
                aria-pressed={isActive}
              >
                {isGekauft && (
                  <CheckCircle2 size={15} className={isActive ? 'text-white' : 'text-[#4F614F] dark:text-[#8A9A8A]'} />
                )}
                <span>{isGekauft ? `Gekaufte Produkte${badgeText}` : cat}</span>
              </button>
            );
          })}
        </div>

        {/* Status-Banner wenn "Gekaufte Produkte" Filter aktiv ist */}
        {activeFilter === 'Gekaufte Produkte' && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F4F6F2] dark:bg-[#1F2A1F]/40 border border-[#C9D1C6] dark:border-[#344034] text-[#2A3429] dark:text-[#D9E0D5] text-xs sm:text-sm shadow-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} className="text-[#4F614F] dark:text-[#C9D1C6] shrink-0" />
              <span>
                Aktiver Filter: <strong>Gekaufte Produkte ({filteredProdukte.length} freigeschaltet)</strong>
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={expandAllPurchased}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#2A3429]/70 text-[#344034] dark:text-[#D9E0D5] text-xs font-semibold hover:bg-[#EBEFE8] border border-[#D9E0D5] dark:border-[#3F4F3F] transition cursor-pointer shadow-xs"
              >
                Alle aufklappen
              </button>
              <button
                onClick={collapseAllPurchased}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#2A3429]/70 text-[#344034] dark:text-[#D9E0D5] text-xs font-semibold hover:bg-[#EBEFE8] border border-[#D9E0D5] dark:border-[#3F4F3F] transition cursor-pointer shadow-xs"
              >
                Alle zuklappen
              </button>
              <button
                onClick={() => setActiveFilter('Alle')}
                className="text-xs font-semibold text-[#3F4F3F] dark:text-[#C9D1C6] hover:underline cursor-pointer ml-1"
              >
                Filter zurücksetzen
              </button>
            </div>
          </div>
        )}
      </div>


      {user && (
        <div className="w-full bg-[var(--bg-card)] border border-[#C9D1C6]/80 dark:border-[#344034]/80 rounded-2xl overflow-hidden mb-8 shadow-xs">
          <button
            onClick={() => setIsPurchasedMenuOpen(!isPurchasedMenuOpen)}
            className="w-full flex items-center justify-between p-4 sm:p-5 text-left bg-[#F4F6F2]/70 dark:bg-[#1F2A1F]/30 hover:bg-[#EBEFE8]/70 dark:hover:bg-[#2A3429]/40 transition-colors cursor-pointer"
            aria-expanded={isPurchasedMenuOpen}
            aria-label="Meine gekauften Produkte Menü aufklappen oder zuklappen"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#4F614F] text-white flex items-center justify-center shrink-0 shadow-xs">
                <CheckCircle2 size={22} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base sm:text-lg font-semibold text-[var(--text-main)] truncate">
                    Meine gekauften Produkte
                  </h3>
                  <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-[#3F4F3F] dark:bg-[#4F614F] text-white shadow-xs">
                    {purchasedProductsCount > 0 ? `${purchasedProductsCount} freigeschaltet` : 'Übersicht'}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {isPurchasedMenuOpen 
                    ? 'Klicke hier zum Zuklappen des Menüs' 
                    : 'Klicke hier, um deine freigeschalteten Einkäufe aufzuklappen'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[#344034] dark:text-[#D9E0D5] font-bold text-xs sm:text-sm shrink-0 pl-2">
              <span className="hidden sm:inline">{isPurchasedMenuOpen ? 'Menü zuklappen' : 'Menü aufklappen'}</span>
              {isPurchasedMenuOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </div>
          </button>

          {isPurchasedMenuOpen && (
            <div className="p-4 sm:p-6 border-t border-[#D9E0D5]/60 dark:border-[#344034]/60 bg-[var(--bg-card)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-[var(--border)]">
                <p className="text-xs text-[var(--text-muted)]">
                  Schnellzugriff auf deine freigeschalteten Inhalte:
                </p>
                <button
                  onClick={() => {
                    setActiveFilter('Gekaufte Produkte');
                    const el = document.getElementById('products-catalog-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3F4F3F] dark:text-[#C9D1C6] bg-[#F4F6F2] dark:bg-[#1F2A1F]/40 border border-[#C9D1C6] dark:border-[#3F4F3F] px-3 py-1.5 rounded-xl hover:bg-[#EBEFE8] transition cursor-pointer"
                >
                  <span>Nur gekaufte Produkte in der Liste filtern</span>
                  <ArrowRight size={13} />
                </button>
              </div>

              {loadingPurchases ? (
                <p className="text-sm text-[var(--text-muted)] animate-pulse">Lade gekaufte Inhalte...</p>
              ) : myPurchases.length === 0 && purchasedProductsCount === 0 ? (
                <div className="text-center py-6">
                  <p className="text-sm text-[var(--text-muted)] mb-2">Du hast noch keine Produkte erworben.</p>
                  <button
                    onClick={() => setActiveFilter('Alle')}
                    className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    Alle Inhalte im Shop entdecken
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {myPurchases.map((purchase) => {
                    const prod = produkte.find(p => p.id === purchase.produkt_id || getPlayStoreProductId(p.id) === purchase.produkt_id);
                    const isAudiobook = (prod?.id && prod.id.includes('schmetterling')) || (prod?.titel && prod.titel.toLowerCase().includes('schmetterling'));
                    return (
                      <div key={purchase.id || purchase.produkt_id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-xl bg-[var(--bg-alt)] border border-[var(--border)]">
                        <div className="flex items-center gap-3">
                          {prod && (
                            <img 
                              width={48} height={48} loading="lazy" decoding="async"
                              src={getProductCoverImage(prod)} 
                              alt={prod.titel} 
                              className="w-12 h-12 rounded-lg object-cover shrink-0 shadow-xs"
                            />
                          )}
                          <div>
                            <p className="font-semibold text-sm text-[var(--text-main)] leading-snug">{prod?.titel || purchase.produkt_id}</p>
                            <p className="text-xs text-[var(--text-muted)] mt-0.5">
                              Kaufdatum: {new Date(purchase.created_at || Date.now()).toLocaleDateString('de-DE')}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 sm:self-center self-end">
                          {isAudiobook ? (
                            <Link
                              to={`/hoerbuch/${prod?.id || purchase.produkt_id}`}
                              className="px-3 py-1.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] text-xs font-semibold rounded-lg transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                            >
                              <Sparkles size={12} />
                              <span>Hörbuch öffnen</span>
                            </Link>
                          ) : null}
                          <button
                            onClick={() => {
                              if (prod?.id) {
                                setExpandedProducts(prev => new Set(prev).add(prod.id));
                              }
                              const el = document.getElementById(`product-${purchase.produkt_id}`) || document.getElementById(`product-${prod?.id}`);
                              if (el) {
                                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                window.location.hash = `product-${purchase.produkt_id}`;
                              }
                            }}
                            className="px-3 py-1.5 bg-[var(--bg-card)] border border-[var(--border)] hover:bg-[var(--bg-main)] text-xs font-semibold rounded-lg text-[var(--text-main)] transition-all cursor-pointer"
                          >
                            Details und Player
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}



      <div id="products-catalog-section" className="space-y-6">
        {showUnlockBanner && <UnlockBanner />}
        
        {produkte.length === 0 && !loading && (
          <div className="text-center p-12 border border-[var(--border)] rounded-2xl bg-[var(--bg-card)]">
            <h3 className="text-xl font-medium text-[var(--text-main)] mb-2">Es sind noch keine Produkte verfügbar</h3>
            <p className="text-[var(--text-muted)]">Lade neue Inhalte über dein Supabase Dashboard hoch.</p>
          </div>
        )}

        {/* Leerer Zustand wenn der Filter "Gekaufte Produkte" aktiv ist aber keine da sind */}
        {activeFilter === 'Gekaufte Produkte' && sortedProdukte.length === 0 && !loading && (
          <div className="text-center p-10 border border-dashed border-[#C9D1C6] dark:border-[#344034] rounded-2xl bg-[var(--bg-card)]">
            <CheckCircle2 size={32} className="mx-auto text-[#4F614F] dark:text-[#C9D1C6] mb-3 opacity-80" />
            <h3 className="text-lg font-medium text-[var(--text-main)] mb-1">Keine gekauften Produkte gefunden</h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">Du hast aktuell noch keine bezahlten Inhalte freigeschaltet.</p>
            <button
              onClick={() => setActiveFilter('Alle')}
              className="px-4 py-2 bg-[var(--accent)] text-[var(--on-accent)] rounded-xl text-xs font-semibold shadow-xs hover:bg-[var(--accent-hover)] transition cursor-pointer"
            >
              Alle Produkte anzeigen
            </button>
          </div>
        )}

        {activeFilter !== 'Hörprobe' && sortedProdukte.map((produkt: any) => {
          const istKostenlos = parseFloat(produkt.preis) === 0;
          const playId = getPlayStoreProductId(produkt.id);
          const hatZugriff = isVip || gekauftIds.has(produkt.id) || gekauftIds.has(playId) || offlineManager.isPurchasedOffline(produkt.id) || istKostenlos;

          const getKIBadgeTitle = (p: any) => {
            const dbHinweis = p.audio_hinweis ? p.audio_hinweis.replace(/^Audio-Hinweis:\s*/i, '') : '';
            const coverNotice = "Bildgestaltung: Digitalart, mit KI erstellt";
            if (dbHinweis) {
              return `${coverNotice} | Audio: ${dbHinweis} (Klick für den KI-Transparenzhinweis)`;
            }
            return `${coverNotice} | Klick für KI-Transparenzhinweis`;
          };

          // Both butterfly audiobook covers (Teil 1 and Teil 2) were made with Canva, not with AI,
          // so they get no "Digitalart" badge.
          const pid = String(produkt.id || '').toLowerCase();
          const ptitel = String(produkt.titel || '').toLowerCase();
          const isCanvaCover =
            pid.includes('schmetterling') || ptitel.includes('schmetterling') ||
            pid.includes('seele_wind') || pid.includes('seele_den_wind') || pid.includes('seele-wind') || ptitel.includes('seele den wind');
          const showKIBadge = !isCanvaCover;

          // ─── Eingeklappte Compact-Ansicht für gekaufte Produkte mit kräftigem Kontrast ──────────
          const isExpanded = expandedProducts.has(produkt.id);
          if (hatZugriff && !istKostenlos && !isExpanded) {
            return (
              <div
                key={produkt.id}
                id={`product-${produkt.id}`}
                className="bg-[var(--bg-card)] border-2 border-[#4F614F]/35 dark:border-[#3F4F3F]/50 rounded-2xl overflow-hidden transition hover:shadow-md hover:border-[#4F614F]"
              >
                <button
                  onClick={() => toggleProductExpand(produkt.id)}
                  className="w-full flex items-center gap-4 p-3.5 sm:p-4 text-left group cursor-pointer"
                  aria-expanded={false}
                  aria-label={`${produkt.titel} aufklappen`}
                >
                  {/* Mini-Cover */}
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden shrink-0 shadow-sm relative">
                    <img
                      loading="lazy" decoding="async"
                      src={getProductCoverImage(produkt)}
                      alt={produkt.titel}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Titel + Badges mit maximalem Kontrast */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-white bg-[#3F4F3F] dark:bg-[#4F614F] px-2.5 py-0.5 rounded-md shadow-xs">
                        <CheckCircle2 size={12} className="text-[#D9E0D5]" />
                        <span>Freigeschaltet</span>
                      </span>
                      <span className={`px-2 py-0.5 text-[10px] font-bold tracking-wide rounded-md uppercase ${getCategoryBadgeStyle(produkt.kategorie)}`}>
                        {produkt.kategorie || 'Kategorie'}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[var(--text-main)] break-words leading-snug">
                      {produkt.titel}
                    </p>
                    <ProductRating
                      produktId={produkt.id}
                      produktTitel={produkt.titel}
                      average={productRatings[produkt.id]?.average}
                      count={productRatings[produkt.id]?.count}
                      variant="summary"
                      className="mt-1"
                    />
                    {produkt.dauer && (
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">⏱ {formatDuration(produkt.dauer)}</p>
                    )}
                  </div>

                  {/* Aufklappen-Button in sattem, gut leserlichem Waldgrün */}
                  <div className="shrink-0 flex items-center gap-1.5 text-white font-bold text-xs bg-[#3F4F3F] hover:bg-[#344034] dark:bg-[#4F614F] dark:hover:bg-[#5F6F5F] px-3.5 py-2 rounded-xl shadow-xs transition-colors mr-1">
                    <span>Aufklappen</span>
                    <ChevronDown size={16} />
                  </div>
                </button>
              </div>
            );
          }

          return (
            <div key={produkt.id} id={`product-${produkt.id}`} className={`bg-[var(--bg-card)] border-2 ${hatZugriff && !istKostenlos ? 'border-[#3F4F3F]/40 dark:border-[#4F614F]/50 shadow-emerald-700/5' : 'border-[var(--border)]'} rounded-2xl overflow-hidden transition hover:shadow-lg`}>
              
              {/* Einklapp-Leiste oben für aufgeklappte Produkte mit sattem Kontrast und weißer Schrift */}
              {hatZugriff && !istKostenlos && (
                <button
                  onClick={() => toggleProductExpand(produkt.id)}
                  className="w-full flex items-center justify-between gap-3 px-5 py-2.5 bg-[#344034] hover:bg-[#2A3429] dark:bg-[#2A3429] dark:hover:bg-[#344034] text-white transition-colors cursor-pointer group border-b border-[#2A3429]/40"
                  aria-expanded={true}
                  aria-label={`${produkt.titel} einklappen`}
                >
                  <div className="flex items-center gap-2 font-bold text-xs text-white">
                    <CheckCircle2 size={15} className="text-[#D9E0D5]" />
                    <span>✓ Freigeschaltet – Klicke zum Einklappen</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-[#EBEFE8] font-semibold group-hover:text-white transition-colors">
                    <span>Zuklappen</span>
                    <ChevronUp size={16} />
                  </div>
                </button>
              )}

              <div className="p-5 lg:p-7 flex flex-col">

              {/* Cover Image Header Banner (optimal proportioniert im Querformat) */}
              <div className="relative h-56 sm:h-64 md:h-72 lg:h-80 w-full mb-6 rounded-xl overflow-hidden shadow-sm group">
                <img 
                  loading="lazy" decoding="async"
                  src={getProductCoverImage(produkt)} 
                  alt={produkt.titel} 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"></div>
                <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                  <span className={`px-3 py-1 text-[11px] font-bold tracking-wider rounded-lg uppercase shadow-md ${getCategoryBadgeStyle(produkt.kategorie)}`}>
                    {produkt.kategorie || 'Kategorie'}
                  </span>
                  {(produkt.id?.includes('seele') || produkt.id?.includes('wind') || produkt.titel?.toLowerCase().includes('seele')) && (
                    <span className="px-2.5 py-1 text-[11px] font-bold tracking-wider rounded-lg bg-black/60 backdrop-blur-md text-white uppercase shadow-md flex items-center gap-1 border border-white/20">
                      Teil 2 der Reihe
                    </span>
                  )}
                  {(produkt.id?.includes('schmetterling') || produkt.titel?.toLowerCase().includes('schmetterling')) && (
                    <span className="px-2.5 py-1 text-[11px] font-bold tracking-wider rounded-lg bg-stone-800 text-white uppercase shadow-md flex items-center gap-1 border border-white/20">
                      Teil 1 der Reihe
                    </span>
                  )}
                  {produkt.hoerprobe_url && (
                    <span className="px-3 py-1 text-[11px] font-bold tracking-wider rounded-lg bg-[var(--accent)] text-[var(--on-accent)] uppercase shadow-md flex items-center gap-1 border border-white/20">
                      Hörprobe verfügbar
                    </span>
                  )}
                  {hatZugriff && !istKostenlos && (
                    <span className="px-3 py-1 text-[11px] font-bold tracking-wider rounded-lg bg-[#3F4F3F] text-white uppercase shadow-md flex items-center gap-1 border border-[#5F6F5F]/40">
                      ✓ Freigeschaltet
                    </span>
                  )}
                  <Link
                    to={produkt.kategorie?.toLowerCase().includes('hörbuch') || produkt.titel?.toLowerCase().includes('schmetterling') || produkt.titel?.toLowerCase().includes('hörbuch') ? `/hoerbuch/${produkt.id}` : `/audio/${produkt.id}`}
                    className="px-3 py-1 text-[11px] font-bold tracking-wider rounded-lg bg-black/60 hover:bg-black/80 backdrop-blur-md text-white uppercase shadow-md flex items-center gap-1 border border-white/20 transition cursor-pointer"
                    title="Eigene Hörseite mit 4-Schritte-Anleitung und Player öffnen"
                  >
                    <Headphones size={12} />
                    <span>Hörseite und Anleitung</span>
                  </Link>
                </div>
                {showKIBadge && (
                  <a 
                    href="/impressum#ki-transparenz"
                    onClick={(e) => e.stopPropagation()}
                    title={getKIBadgeTitle(produkt)}
                    className="absolute bottom-3 left-3 z-10 text-[10px] font-medium tracking-wide text-white/90 bg-black/50 backdrop-blur-md px-2.5 py-1 rounded-md border border-white/15 shadow-sm hover:bg-black/75 hover:scale-105 transition-all flex items-center gap-1 cursor-pointer"
                  >
                    Digitalart
                  </a>
                )}
                {produkt.dauer && (
                  <span className="absolute bottom-3 right-3 text-xs font-semibold text-white/95 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/20 shadow-md">
                    ⏱ {formatDuration(produkt.dauer)}
                  </span>
                )}
              </div>

              {/* Produktdetails: 2-Spalten für eingeloggte Nutzer und für Gastkäufe, 1-Spalte bei freigeschalteten Werken */}
              <div className={`flex flex-col ${!hatZugriff && (user || !istKostenlos) ? 'lg:flex-row' : ''} items-start gap-6 lg:gap-8`}>
                
                <div className="flex-1 flex flex-col w-full">
                    <h3 className="text-2xl lg:text-3xl font-semibold text-[var(--text-main)] mb-1 leading-tight">{produkt.titel}</h3>
                    
                    <ProductRating
                      produktId={produkt.id}
                      produktTitel={produkt.titel}
                      average={productRatings[produkt.id]?.average}
                      count={productRatings[produkt.id]?.count}
                      variant="summary"
                      className="mb-2.5"
                    />
                    {!hatZugriff && !istKostenlos && (
                        promo && !isNativeApp ? (
                          <div className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                            <span className="whitespace-nowrap font-serif text-2xl sm:text-3xl font-bold text-stone-950">{formatEuro(applyPromo(parseFloat(String(produkt.preis)), promo.percent))}&nbsp;€</span>
                            <span className="whitespace-nowrap text-sm font-semibold text-stone-700">statt <span className="line-through">{formatEuro(parseFloat(String(produkt.preis)))}&nbsp;€</span></span>
                            <span className="whitespace-nowrap text-xs font-bold bg-[#C9D1C6] text-stone-950 px-2.5 py-0.5 rounded-full">{promo.title} | {promo.percent}&nbsp;% Rabatt</span>
                            <span className="w-full text-xs font-medium text-stone-700 font-sans">Einmalig, kein Abo. Niedrigster Preis der letzten 30 Tage: {formatEuro(parseFloat(String(produkt.preis)))}&nbsp;€</span>
                          </div>
                        ) : (
                        <div className="text-[1.5rem] font-bold text-[var(--text-main)] mb-3 flex items-baseline gap-2">
                            <span className="whitespace-nowrap font-serif text-2xl sm:text-3xl font-bold">{typeof produkt.preis === 'number' ? produkt.preis.toFixed(2).replace('.', ',') : String(produkt.preis).replace('.', ',')}&nbsp;€</span>{' '}
                            <span className="text-xs font-semibold text-[var(--text-muted)] font-sans">einmalig • kein Abo</span>
                        </div>
                        )
                    )}
                    {!hatZugriff && istKostenlos && (
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                          <span className="text-xl sm:text-2xl font-bold font-serif text-[#344034] dark:text-[#C9D1C6]">
                            100 % Kostenfrei
                          </span>
                          <span className="text-xs font-mono line-through text-[var(--text-muted)]">
                            1,99&nbsp;€
                          </span>
                          <span className="text-xs font-bold uppercase tracking-wider bg-[#EBEFE8] text-[#2A3429] px-2.5 py-0.5 rounded-full border border-[#C9D1C6]/70 whitespace-nowrap">
                            Gratis mit Hörer-Konto (Wert: 1,99&nbsp;€)
                          </span>
                        </div>
                    )}
                    
                    <p className="text-[var(--text-muted)] text-sm lg:text-base leading-relaxed whitespace-pre-line">
                      {(produkt.beschreibung || '')
                        .replace(/\\n/g, '\n')
                        .replace(/\n*Text erstellt von Jacqueline.*$/is, '')
                        .trim()}
                    </p>

                    {/* 1-Minuten Hörprobe direkt auf der Produktkarte */}
                    {!hatZugriff && hasHoerprobe(produkt) && (
                      <div className="mt-3.5">
                        <HoerprobenPlayer 
                          produkt={produkt} 
                          variant="compact" 
                          enableFloatingPlayer={false} 
                          maxPreviewSeconds={60} 
                        />
                      </div>
                    )}

                    {/* Urheber-Hinweis: Text von Jacqueline • Stimme von Lisa + Link zu Über uns */}
                    <div className="mt-3.5 p-3.5 bg-[var(--bg-alt)] border border-[var(--border)] rounded-2xl text-xs text-[var(--text-muted)] space-y-1.5 shadow-2xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5 font-bold text-[var(--text-main)]">
                          <Sparkles className="w-4 h-4 text-[#3F4F3F] dark:text-[#C9D1C6] shrink-0" />
                          <span>Text: Jacqueline Schmetzer • Stimme: Lisa Ragusa</span>
                        </div>
                        <Link 
                          to="/ueber-uns" 
                          className="text-[#344034] dark:text-[#C9D1C6] hover:underline font-semibold inline-flex items-center gap-1"
                          title="Lerne Jacqueline, Lisa und Dirk sowie unsere Philosophie kennen"
                        >
                          <span>Über die Ersteller und Vision →</span>
                        </Link>
                      </div>
                      <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                        {(produkt.kategorie?.toLowerCase().includes('kinder') || produkt.id?.includes('sternenlicht'))
                          ? 'Kinderhörbuch für Kinder von 5 bis 11 Jahren: selbst geschriebene Geschichte, von Lisa Ragusa mit warmer Stimme eingesprochen. Kostenlos und ohne Anmeldung anhören.'
                          : istKostenlos
                          ? 'Vollständig selbst verfasster Entspannungstext, von Lisa mit echter menschlicher Herzenswärme eingesprochen. Nach 1-Klick-Registrierung dauerhaft freigeschaltet.'
                          : (produkt.audio_hinweis
                              ? ((produkt.id?.includes('seele') || produkt.id?.includes('wind'))
                                  ? 'Herzenswerk: Mit warmer Stimme von Lisa persönlich eingesprochen. Hintergrundmusik mit KI-Unterstützung komponiert.'
                                  : produkt.audio_hinweis
                                      .replace(/^Audio-Hinweis:\s*/i, '')
                                      .replace(/Lisa Ragusa/g, 'Lisa')
                                      .replace(/von uns selbst geschrieben/i, 'Text erstellt von Jacqueline')
                                      .replace(/Text erstellt von Jacqueline\s*[•,]\s*Stimme:\s*Lisa\s*[,•]?\s*/gi, '')
                                      .replace(/Text erstellt von Jacqueline\s*[•,]\s*/gi, '')
                                      .trim())
                              : 'Herzenswerk: Mit warmer Stimme von Lisa persönlich eingesprochen. Hintergrundmusik mit KI-Unterstützung komponiert.')}
                      </p>
                    </div>

                    {/* Direkter Klick auf Hörseite und Anleitung mit sofortigem Autoplay */}
                    {!hatZugriff && (
                      <div className="mt-3.5 pt-1">
                        {produkt.kategorie?.toLowerCase().includes('hörbuch') || produkt.titel?.toLowerCase().includes('schmetterling') || produkt.titel?.toLowerCase().includes('seele') || produkt.titel?.toLowerCase().includes('wind') || produkt.titel?.toLowerCase().includes('echtsein') || produkt.id?.includes('mensch') ? (
                          <Link
                            to={
                              produkt.id?.includes('seele') || produkt.id?.includes('wind')
                                ? '/hoerbuch/wo-die-seele-den-wind-beruehrt?autoplay=true'
                                : produkt.id?.includes('mensch') || produkt.id?.includes('echt')
                                ? '/hoerbuch/mensch_sein?autoplay=true'
                                : '/hoerbuch/schmetterling?autoplay=true'
                            }
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#344034] hover:bg-[#2A3429] text-white font-bold text-xs sm:text-sm transition-all shadow-sm active:scale-95 group text-center cursor-pointer"
                          >
                            <Play size={16} className="fill-white group-hover:scale-110 transition-transform shrink-0" />
                            <span>Kapitel 1 kostenlos reinhören und Anleitung öffnen →</span>
                          </Link>
                        ) : (
                          <Link
                            to={`/audio/${produkt.id}?autoplay=true`}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#344034] hover:bg-[#2A3429] text-white font-bold text-xs sm:text-sm transition-all shadow-sm active:scale-95 group text-center cursor-pointer"
                          >
                            <Play size={16} className="fill-white group-hover:scale-110 transition-transform shrink-0" />
                            <span>Kostenlose Hörprobe und Anleitung öffnen →</span>
                          </Link>
                        )}
                      </div>
                    )}
                </div>

                {/* Checkout-Button Spalte – für eingeloggte Nutzer ODER Gastkauf bei kostenpflichtigen Produkten */}
                {!hatZugriff && (user || !istKostenlos) && (
                    <div className="lg:w-[380px] xl:w-[420px] shrink-0 pt-5 mt-2 lg:pt-0 lg:mt-0 border-t lg:border-t-0 lg:border-l border-[var(--border)] lg:pl-6 xl:lg:pl-8 flex flex-col gap-3">
                        <div className="w-full flex flex-col gap-3">
                            {!user && !isNativeApp && (
                              <div className="p-4 rounded-2xl bg-[#5F6F5F]/10 border border-[#5F6F5F]/25 text-xs text-left space-y-2.5 shadow-2xs">
                                <div className="flex items-center gap-1.5 font-bold text-stone-950">
                                  <Key size={15} className="text-[#344034] dark:text-[#C9D1C6] shrink-0" />
                                  <span className="text-stone-950 font-bold">Express-Gastkauf mit Magic Link</span>
                                </div>
                                <p className="text-xs text-stone-700 leading-relaxed">
                                  <strong className="text-stone-950">Kein Passwort und kein Benutzerkonto nötig:</strong> Du musst nur bezahlen. Dein persönlicher Zugangslink kommt sofort per E-Mail.
                                </p>

                                {/* Kaufanleitung in 3 einfachen Schritten */}
                                <div className="pt-2 border-t border-[#5F6F5F]/20 space-y-2 text-[11px] text-stone-800">
                                  <span className="font-bold text-stone-950 block text-xs">Kaufanleitung in 3 Schritten:</span>
                                  <div className="flex items-start gap-2">
                                    <span className="w-4 h-4 rounded-full bg-[#D9E0D5] text-stone-950 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">1</span>
                                    <span className="text-stone-800 font-medium">Unten das Häkchen für den sofortigen Beginn setzen.</span>
                                  </div>
                                  <div className="flex items-start gap-2">
                                    <span className="w-4 h-4 rounded-full bg-[#D9E0D5] text-stone-950 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">2</span>
                                    <span className="text-stone-800 font-medium">Auf den gelben PayPal-Button (oder Karte / SEPA) tippen und sicher bezahlen.</span>
                                  </div>
                                  <div className="flex items-start gap-2">
                                    <span className="w-4 h-4 rounded-full bg-[#D9E0D5] text-stone-950 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">3</span>
                                    <span className="text-stone-800 font-medium">Fertig! Du kannst sofort im Web-Player hören. Dein privater Magic Link wird zusätzlich per E-Mail gesendet.</span>
                                  </div>

                                  {/* Direkt vor Ort integrierte Magic-Link Erklärung */}
                                  <div className="mt-2 p-2.5 rounded-xl bg-[#5F6F5F]/15 border border-[#5F6F5F]/30 text-[11px] space-y-1">
                                    <div className="flex items-center gap-1.5 font-bold text-stone-950">
                                      <Sparkles size={12} className="text-[#344034] dark:text-[#C9D1C6] shrink-0" />
                                      <span className="text-stone-950 font-bold">Wie funktioniert der Magic Link?</span>
                                    </div>
                                    <p className="text-stone-700 leading-relaxed font-normal">
                                      Ganz ohne Passwort: Nach dem Kauf klickst du einfach auf den Link in deiner E-Mail und deine Session öffnet sich sofort auf Smartphone, Tablet oder PC. Zudem speichert dein aktueller Browser den Zugang automatisch.
                                    </p>
                                  </div>
                                </div>

                                <div className="pt-1 flex items-center justify-end">
                                  <Link
                                    to="/pakete#magic-link"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[11px] text-stone-950 hover:text-black font-bold underline inline-flex items-center gap-1"
                                    title="Öffnet die ausführliche Erklärung auf der Paket-Seite in einem neuen Tab"
                                  >
                                    <span>Ausführliche Details und FAQ zum Magic Link ansehen</span>
                                    <ExternalLink size={11} className="shrink-0 text-stone-950" />
                                  </Link>
                                </div>
                              </div>
                            )}

                            {/* Für eingeloggte Nutzer: Kompakte Notiz "Express-Kauf mit Magic Link" direkt über der Zustimmung */}
                            {user && !isNativeApp && (
                              <div className="p-3.5 rounded-2xl bg-[#5F6F5F]/10 border border-[#5F6F5F]/25 text-xs text-left space-y-2 shadow-2xs">
                                <div className="flex items-center justify-between gap-1.5 font-bold text-stone-950">
                                  <div className="flex items-center gap-1.5">
                                    <Key size={14} className="text-[#344034] dark:text-[#C9D1C6] shrink-0" />
                                    <span className="text-stone-950 font-bold">Express-Kauf mit Magic Link</span>
                                  </div>
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#5F6F5F]/20 text-stone-950 border border-[#4F614F]/30">
                                    Eingeloggt
                                  </span>
                                </div>
                                <p className="text-[11px] text-stone-700 leading-relaxed">
                                  {produkt.kategorie?.toLowerCase().includes('hörbuch') || produkt.titel?.toLowerCase().includes('schmetterling') || produkt.titel?.toLowerCase().includes('seele') || produkt.titel?.toLowerCase().includes('wind') || produkt.id?.includes('mensch')
                                    ? 'Sofort nach dem Kauf wird das Hörbuch in deiner Mediathek freigeschaltet. Zusätzlich erhältst du deinen persönlichen Magic Link per E-Mail, um auch auf Smartphone, Tablet oder PC jederzeit mit 1 Klick ohne Passwort weiterzuhören.'
                                    : 'Sofort nach dem Kauf wird diese Anwendung in deiner Mediathek freigeschaltet. Zusätzlich erhältst du deinen persönlichen Magic Link per E-Mail, um auf jedem weiteren Gerät mit 1 Klick weiterzuhören.'}
                                </p>
                                <div className="pt-0.5 flex items-center justify-end">
                                  <Link
                                    to="/pakete#magic-link"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[11px] text-stone-950 hover:text-black font-bold underline inline-flex items-center gap-1"
                                    title="Öffnet die ausführliche Erklärung auf der Paket-Seite in einem neuen Tab"
                                  >
                                    <span>Details zum Magic Link</span>
                                    <ExternalLink size={11} className="shrink-0 text-stone-950" />
                                  </Link>
                                </div>
                              </div>
                            )}

                            {isNativeApp ? (
                                <GooglePlayCheckoutButton 
                                  produkt={produkt}
                                  user={user}
                                  setShowUnlockBanner={setShowUnlockBanner}
                                  onSuccess={() => handleProductPurchaseSuccess(produkt)}
                                />
                            ) : (
                                <PayPalCheckoutButton 
                                  produkt={produkt} 
                                  user={user} 
                                  setShowUnlockBanner={setShowUnlockBanner}
                                  onSuccess={() => handleProductPurchaseSuccess(produkt)} 
                                  paypalClientId={PAYPAL_CLIENT_ID}
                                />
                            )}
                        </div>
                    </div>
                )}
              </div>

              {!hatZugriff && !user && istKostenlos && (
                <div className="mt-6 md:mt-8 p-4 sm:p-5 rounded-2xl bg-[#5F6F5F]/10 border border-[#5F6F5F]/25">
                  <div className="flex items-center gap-2 mb-2 font-bold text-[#1F2A1F] dark:text-[#D9E0D5] text-sm">
                    <Sparkles size={16} className="text-[#3F4F3F] dark:text-[#8A9A8A] shrink-0" />
                    <span>Diese Anwendung ist 100 % kostenfrei nach Registrierung</span>
                  </div>
                  <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 mb-3 leading-relaxed">
                    Registriere dich kostenlos mit 1 Klick über Google oder E-Mail, um die vollständige Session sofort und dauerhaft freizuschalten (keine Zahlungsdaten, kein Abo):
                  </p>
                  <QuickSocialUnlockBox
                    produkt={produkt}
                    returnPath={`/ruhe-shop#product-${produkt.id}`}
                    compact={true}
                  />
                </div>
              )}

              {/* Für freigeschaltete Produkte: Audio Player Button (auch im Flugmodus sofort verfügbar) */}
              {hatZugriff && (
                <div className="mt-6 pt-5 border-t border-[var(--border)] flex flex-col gap-3">
                    {(produkt.kategorie?.toLowerCase().includes('hörbuch') || produkt.titel?.toLowerCase().includes('schmetterling') || produkt.titel?.toLowerCase().includes('hörbuch') || produkt.titel?.toLowerCase().includes('echtsein') || produkt.id?.includes('mensch')) ? (
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                          <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-main)]">
                            <span className="w-2 h-2 rounded-full bg-[#4F614F] animate-pulse shrink-0" />
                            <span>Hörbuch Web-Player:</span>
                          </div>
                          <Link
                            to={`/hoerbuch/${produkt.id}`}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#3F4F3F] hover:bg-[#344034] text-white font-bold text-xs transition shadow-2xs active:scale-95 cursor-pointer"
                          >
                            <Sparkles size={13} />
                            <span>Hörbuch-Player mit Kapiteln öffnen ({produkt.dauer ? `${formatDuration(produkt.dauer)}` : 'Vollversion'}) →</span>
                          </Link>
                        </div>
                        <AudioPlayerButton 
                          produkt={produkt}
                        />
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                          <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-main)]">
                            <span className="w-2 h-2 rounded-full bg-[#4F614F] animate-pulse shrink-0" />
                            <span>Web-Player bereit:</span>
                          </div>
                          <Link
                            to={`/audio/${produkt.id}`}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#3F4F3F] hover:bg-[#344034] text-white font-bold text-xs transition shadow-2xs active:scale-95 cursor-pointer"
                            title="Eigene Hörseite mit 4-Schritte-Anleitung öffnen"
                          >
                            <Headphones size={13} />
                            <span>Hörseite und Anleitung öffnen →</span>
                          </Link>
                        </div>
                        <AudioPlayerButton 
                          produkt={produkt}
                        />
                      </div>
                    )}

                    {/* Interaktive Sternebewertung für freigeschaltete Hörer */}
                    {user && (
                      <ProductRating
                        produktId={produkt.id}
                        produktTitel={produkt.titel}
                        kategorie={produkt.kategorie}
                        average={productRatings[produkt.id]?.average}
                        count={productRatings[produkt.id]?.count}
                        variant="interactive"
                        onRatingChanged={(newAvg, newCount) => {
                          setProductRatings(prev => ({
                            ...prev,
                            [produkt.id]: { average: newAvg, count: newCount }
                          }));
                        }}
                      />
                    )}

                    <div className="flex justify-end">
                      <ProductDisclaimerTrigger />
                    </div>
                </div>
              )}

              {!hatZugriff && (
                <div className="mt-4 pt-4 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                  {!user && (
                    <Link
                      to={`/registrieren?redirectTo=${encodeURIComponent(location.pathname + `#product-${produkt.id}`)}`}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EBEFE8] hover:bg-[#D9E0D5] text-[#2A3429] border border-[#C9D1C6] font-bold transition shadow-2xs active:scale-95 cursor-pointer text-center"
                    >
                      <Sparkles size={14} className="text-[#344034] dark:text-[#C9D1C6] shrink-0" />
                      <span>Lieber erst kostenlos testen? 1-Klick Hörer-Konto (0&nbsp;€) anlegen →</span>
                    </Link>
                  )}
                  <div className="sm:ml-auto">
                    <ProductDisclaimerTrigger />
                  </div>
                </div>
              )}
              </div>{/* Ende: innerer p-5/p-7 Container */}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GooglePlayCheckoutButton({ produkt, user, setShowUnlockBanner, onSuccess }: { produkt: any, user: any, setShowUnlockBanner: any, onSuccess: any }) {
  const storeName = getStoreName();
  const [storeReady, setStoreReady] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreFeedback, setRestoreFeedback] = useState<string | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<PurchaseToastData>({
    show: false,
    type: 'cancelled',
    title: '',
    message: ''
  });

  const playId = getPlayStoreProductId(produkt.id);

  useEffect(() => {
    let isMounted = true;
    BillingService.init({
      productId: produkt.id, 
      onReady: () => {
        if (isMounted) setStoreReady(true);
      }
    });
    const t = setTimeout(() => {
      if (isMounted) setStoreReady(true);
    }, 1000);
    return () => {
      isMounted = false;
      clearTimeout(t);
    };
  }, [produkt.id]);

  const handleRestore = async () => {
    setIsRestoring(true);
    setRestoreFeedback(null);
    try {
      const err = await BillingService.restorePurchases();
      if (err) {
        setRestoreFeedback(err);
      } else {
        setRestoreFeedback(`Käufe über ${storeName} werden synchronisiert...`);
        await onSuccess();
      }
    } catch (e: any) {
      setRestoreFeedback(e?.message || 'Wiederherstellung fehlgeschlagen.');
    } finally {
      setIsRestoring(false);
      setTimeout(() => setRestoreFeedback(null), 6000);
    }
  };

  const handlePurchase = async () => {
    if (!acceptedTerms) {
      setError("Bitte stimme vor dem Kauf dem Widerrufsverzicht zu.");
      return;
    }
    setError(null);
    setIsProcessing(true);

    trackMetaInitiateCheckout({
      value: parseFloat(produkt?.preis) || 1.99,
      content_name: produkt?.titel,
      content_ids: [produkt?.id]
    });

    try {
      await BillingService.startPurchase(produkt, async (msg) => {
        setIsProcessing(false);

        const isOwnedMsg = msg && (
          msg.includes("Kauf gefunden") || 
          msg.includes("synchronisiert") || 
          msg.includes("ITEM_ALREADY_OWNED") ||
          msg.includes("bereits gekauft")
        );

        if (isOwnedMsg) {
          setError(`Kauf im ${storeName} gefunden. Schalte Inhalte frei...`);
          
          try {
            // iOS: Wiederherstellen liefert die echte Transaktion an den approved-Listener (Prüfung bei Apple)
            if (isIOSApp()) {
              await BillingService.restorePurchases();
              setShowUnlockBanner(true);
              await onSuccess();
              setError(null);
              setTimeout(() => setShowUnlockBanner(false), 2000);
              return;
            }

            // Echten Kauf-Token aus dem lokalen Google-Beleg holen und serverseitig prüfen lassen
            const CdvPurchase = (window as any).CdvPurchase;
            const p = CdvPurchase?.store?.get(playId) || CdvPurchase?.store?.get(produkt.id);
            const ownedTx = p ? CdvPurchase.store.findInLocalReceipts(p) : undefined;
            if (!ownedTx?.purchaseId) {
              throw new Error('Kein Google-Play-Beleg für dieses Produkt gefunden.');
            }

            await handlePurchaseSuccess({
              purchaseToken: ownedTx.purchaseId,
              productId: produkt.id,
              price: parseFloat(produkt.preis) || 1.99
            });

            setShowUnlockBanner(true);
            await onSuccess(); // Lädt Shop-Daten sofort neu, aktualisiert gekaufteSet und schaltet Play Button frei!
            setError(null);
            setTimeout(() => {
              setShowUnlockBanner(false);
            }, 2000);
          } catch (syncErr) {
            console.error("Sync-Fehler bei ITEM_ALREADY_OWNED:", syncErr);
            setError(`Kauf konnte nicht bestätigt werden. Bitte später erneut versuchen oder an info@flow-der-stille.de wenden.`);
            onSuccess();
          }
        } else {
          setError(msg);
          const lower = (msg || '').toLowerCase();
          const isCancel = lower.includes('user_canceled') || lower.includes('cancelled') || lower.includes('abgebrochen');
          if (isCancel) {
            setToast({
              show: true,
              type: 'cancelled',
              title: `${storeName} Kauf abgebrochen`,
              productTitle: produkt?.titel,
              message: `Du hast den Bezahlvorgang in ${storeName} abgebrochen. Es wurde kein Betrag abgebucht.`
            });
            reportAbandonedCheckout({
              produkt,
              paymentMethod: storeName,
              userEmail: user?.email,
              reason: `In ${storeName} auf Abbrechen geklickt`
            });
          } else {
            setToast({
              show: true,
              type: 'failed',
              title: `${storeName} Kauf nicht möglich`,
              productTitle: produkt?.titel,
              message: `Der Bezahlvorgang konnte über ${storeName} nicht durchgeführt werden. Es wurde kein Geld abgebucht.`,
              showSupportLink: true
            });
          }
        }
      });
    } catch (err: any) {
      setIsProcessing(false);
      setError(err?.message || 'Bezahlvorgang konnte nicht gestartet werden.');
      setToast({
        show: true,
        type: 'failed',
        title: `${storeName} Kauf fehlgeschlagen`,
        productTitle: produkt?.titel,
        message: err?.message || 'Der Bezahlvorgang konnte nicht gestartet werden. Es wurde kein Geld abgebucht.',
        showSupportLink: true
      });
    } finally {
      setTimeout(() => {
        setIsProcessing(false);
      }, 3500);
    }
  };

  const getFriendlyErrorInfo = (rawError: string | null) => {
    if (!rawError) return null;
    const lower = rawError.toLowerCase();

    if (lower.includes('user_canceled') || lower.includes('cancelled') || lower.includes('abgebrochen')) {
      return {
        text: 'Der Kaufvorgang wurde abgebrochen.',
        isInfo: true,
        showSupport: false
      };
    }

    if (lower.includes('already owned') || lower.includes('bereits gekauft') || lower.includes('kauf gefunden')) {
      return {
        text: `Kauf im ${storeName} gefunden. Schalte Inhalte frei...`,
        isInfo: true,
        showSupport: false
      };
    }

    if (lower.includes('item_unavailable') || lower.includes('not_found') || lower.includes('nicht verfügbar') || lower.includes('nicht gefunden') || lower.includes('unavailable')) {
      return {
        text: `Dieses Produkt ist derzeit im ${storeName} noch nicht verfügbar oder wird gerade geprüft.`,
        isInfo: false,
        showSupport: true
      };
    }

    if (lower.includes('network') || lower.includes('connection') || lower.includes('verbindung')) {
      return {
        text: `Verbindungsfehler zu ${storeName}. Bitte prüfe deine Internetverbindung.`,
        isInfo: false,
        showSupport: false
      };
    }

    return {
      text: rawError,
      isInfo: false,
      showSupport: true
    };
  };

  const errorInfo = getFriendlyErrorInfo(error);

  return (
    <div className="w-full flex flex-col items-center">
      <label className={`flex items-start gap-3 p-3.5 mb-3 rounded-xl cursor-pointer transition-colors border text-left ${acceptedTerms ? 'bg-[var(--bg-main)] border-[var(--accent)]' : 'bg-[var(--bg-alt)] border-[var(--border)] hover:bg-[var(--bg-main)]'}`}>
        <input
          type="checkbox"
          checked={acceptedTerms}
          onChange={(e) => setAcceptedTerms(e.target.checked)}
          className="mt-0.5 w-4 h-4 accent-[var(--accent)] cursor-pointer shrink-0"
        />
        <span className="flex-1 text-xs text-[var(--text-muted)] leading-relaxed">
          Ich stimme ausdrücklich zu, dass mit der Ausführung des Vertrags vor Ablauf der Widerrufsfrist begonnen wird. <strong>Mir ist bekannt, dass ich dadurch mein Widerrufsrecht verliere.</strong>
        </span>
      </label>

      {errorInfo && (
        <div className="w-full mb-3">
          <div className={`w-full text-xs rounded-xl p-3 font-medium text-center border leading-relaxed ${
            errorInfo.isInfo 
              ? 'bg-[#F4F6F2] text-[#344034] border-[#D9E0D5] dark:bg-[#1F2A1F]/70 dark:text-[#C9D1C6] dark:border-[#344034]' 
              : 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-900'
          }`}>
            {errorInfo.text}
          </div>
          {errorInfo.showSupport && (
            <div className="mt-2 text-center">
              <a
                href={`mailto:hallo@flow-der-stille.de?subject=${encodeURIComponent(`Kundenservice-Anfrage: Produkt "${produkt.titel}"`)}&body=${encodeURIComponent(`Hallo Flow der Stille Team,\n\nich möchte gerne das Produkt "${produkt.titel}" (ID: ${produkt.id}) kaufen, erhalte aber im Store folgende Rückmeldung:\n${error}\n\nBitte helft mir beim Kauf/Freischalten.`)}`}
                className="inline-flex items-center gap-1.5 text-xs text-[var(--accent)] hover:underline font-semibold pt-1"
              >
                <Mail size={14} />
                <span>Problem melden / Support per E-Mail kontaktieren</span>
              </a>
            </div>
          )}
        </div>
      )}
      <button
        onClick={handlePurchase}
        disabled={!storeReady || isProcessing || !acceptedTerms}
        className="w-full py-4 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] font-semibold rounded-2xl transition-all shadow-sm active:scale-[0.99] flex items-center justify-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isProcessing ? <Loader2 size={18} className="animate-spin" /> : <CreditCard size={18} />}
        <span>{storeReady ? <>Über {storeName} kaufen (<span className="whitespace-nowrap">{produkt.preis}&nbsp;€</span>)</> : `Verbinde ${storeName}...`}</span>
      </button>

      <div className="text-center mt-3 text-[11px] text-[var(--text-muted)] leading-relaxed">
        <span className="font-semibold text-[#344034] dark:text-[#8A9A8A]">Sofort-Freischaltung auf diesem Gerät:</span>
        <span className="block mt-0.5 text-[10px]">
          Du kannst diesen Titel direkt ohne Registrierung über {storeName} kaufen und dauerhaft in dieser App anhören. Möchtest du deine Inhalte später auch im Browser auf dem PC nutzen, kannst du dich jederzeit nachträglich kostenlos mit 1 Klick anmelden.
        </span>
      </div>

      {/* 🔄 Apple App Store und Google Play: Käufe wiederherstellen Button */}
      <button
        type="button"
        onClick={handleRestore}
        disabled={isRestoring}
        className="mt-3.5 text-xs text-[var(--accent)] hover:underline inline-flex items-center gap-1.5 font-medium cursor-pointer"
        title={`Bereits über ${storeName} erworben? Hier tippen, um deinen Kauf wiederherzustellen.`}
      >
        <RotateCcw size={13} className={isRestoring ? "animate-spin" : ""} />
        <span>{isRestoring ? "Käufe werden geprüft..." : "Bereits gekauft? Käufe wiederherstellen"}</span>
      </button>

      {restoreFeedback && (
        <div className="mt-2 w-full text-[11px] text-center text-[#344034] dark:text-[#C9D1C6] bg-[#F4F6F2] dark:bg-[#1F2A1F]/50 p-2.5 rounded-xl border border-[#D9E0D5] dark:border-[#344034] animate-fadeIn">
          {restoreFeedback}
        </div>
      )}

      {/* Floating Purchase Toast Notification */}
      <PurchaseToast 
        toast={toast} 
        onClose={() => setToast(prev => ({ ...prev, show: false }))} 
      />
    </div>
  );
}