import React, { useState, useEffect } from 'react';
import { Download, CheckCircle2, Loader2, Trash2, ShieldCheck, WifiOff, HardDrive } from 'lucide-react';
import {
  isOfflineAvailable,
  saveForOffline,
  removeOfflineAudio,
  StorageQuotaExceededError,
  offlineCacheKey
} from '../lib/offlineAudioService';
import { getAudioStreamUrl, LoginRequiredError, NoAccessError } from '../lib/audioStream';
import { OfflineStorageModal } from './OfflineStorageModal';

interface Props {
  /** produkte.id: Vollversionen werden über den geschützten Audio-Worker geladen */
  productId: string;
  /** Nur für öffentliche Hörproben: direkte Adresse. Für Vollversionen weglassen. */
  audioUrl?: string;
  title: string;
  /** Variante: 'button' (mit Text und Icon) oder 'icon' (kompakt) */
  variant?: 'button' | 'icon' | 'badge';
  /** Nach erfolgreichem Download Callback */
  onStatusChange?: (isOffline: boolean) => void;
}

export function OfflineDownloadButton({
  productId,
  audioUrl,
  title,
  variant = 'button',
  onStatusChange
}: Props) {
  const [isCached, setIsCached] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [showConfirmDelete, setShowConfirmDelete] = useState<boolean>(false);
  const [showStorageModal, setShowStorageModal] = useState<boolean>(false);
  const [isQuotaExceeded, setIsQuotaExceeded] = useState<boolean>(false);

  // Cache-Schlüssel: öffentliche Hörprobe = ihre Adresse, Vollversion = fester Schlüssel je Produkt
  const cacheKey = audioUrl || offlineCacheKey(productId);

  useEffect(() => {
    let isMounted = true;
    async function checkStatus() {
      if (!productId) return;
      const cached = await isOfflineAvailable(productId, cacheKey);
      if (isMounted) {
        setIsCached(cached);
        if (onStatusChange) onStatusChange(cached);
      }
    }
    checkStatus();
    return () => {
      isMounted = false;
    };
  }, [productId, cacheKey]);

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isDownloading || !productId) return;

    setErrorMsg('');
    setIsDownloading(true);
    setProgress(0);

    try {
      // Vollversion: frischer Kurzzeit-Link vom Worker (prüft Login und Kauf)
      const sourceUrl = audioUrl ? undefined : await getAudioStreamUrl(productId);
      await saveForOffline(productId, cacheKey, title, (pct) => {
        setProgress(pct);
      }, sourceUrl);
      setIsCached(true);
      if (onStatusChange) onStatusChange(true);
    } catch (err: any) {
      if (err instanceof LoginRequiredError) {
        setErrorMsg('Bitte melde dich an, um dieses Audio offline zu speichern.');
      } else if (err instanceof NoAccessError) {
        setErrorMsg('Dieses Audio ist in deiner Mediathek noch nicht freigeschaltet.');
      } else if (err instanceof StorageQuotaExceededError || (err.name && err.name.includes('Quota'))) {
        setIsQuotaExceeded(true);
        setShowStorageModal(true);
        setErrorMsg('Speicherplatz voll. Bitte lösche eine Datei, um dieses Audio offline zu speichern.');
      } else {
        setErrorMsg(err.message || 'Download fehlgeschlagen');
      }
    } finally {
      setIsDownloading(false);
    }
  };

  const handleRemove = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await removeOfflineAudio(productId, cacheKey);
      setIsCached(false);
      setShowConfirmDelete(false);
      if (onStatusChange) onStatusChange(false);
    } catch (err) {
      console.error('Offline Delete Error:', err);
    }
  };

  // 1. Kompakte Icon-Variante (z. B. in Listen)
  if (variant === 'icon') {
    if (isDownloading) {
      return (
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--accent)]/10 text-[var(--accent)] text-xs font-medium">
          <Loader2 size={13} className="animate-spin" />
          <span>{progress}%</span>
        </div>
      );
    }

    if (isCached) {
      return (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowConfirmDelete(!showConfirmDelete);
          }}
          title="Offline verfügbar (Flugmodus) – Klick zum Entfernen"
          className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#5F6F5F]/15 text-[#4F614F] dark:text-[#8A9A8A] text-xs font-semibold hover:bg-red-500/15 hover:text-red-600 transition-all cursor-pointer"
        >
          <CheckCircle2 size={13} />
          <span>Offline</span>
        </button>
      );
    }

    return (
      <button
        onClick={handleDownload}
        title="Offline für den Flugmodus speichern"
        className="p-1.5 rounded-full bg-[var(--bg-alt)] hover:bg-[var(--accent)]/10 text-[var(--text-muted)] hover:text-[var(--accent)] border border-[var(--border)] transition-all cursor-pointer active:scale-95"
      >
        <Download size={14} />
      </button>
    );
  }

  // 2. Button-Variante mit voller Beschreibung und Sicherheits-Hinweis
  return (
    <div className="w-full mt-3">
      {isDownloading ? (
        <div className="w-full p-3 rounded-xl bg-[var(--bg-alt)] border border-[var(--accent)]/30 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-main)]">
            <span className="flex items-center gap-1.5">
              <Loader2 size={14} className="animate-spin text-[var(--accent)]" />
              <span>Im geschützten App-Speicher sichern...</span>
            </span>
            <span className="font-mono font-bold text-[var(--accent)]">{progress}%</span>
          </div>
          {/* Ladebalken */}
          <div className="w-full h-1.5 bg-[var(--border)] rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--accent)] transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      ) : isCached ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 p-2.5 sm:p-3 rounded-xl bg-[#5F6F5F]/10 border border-[#5F6F5F]/30 text-[#3F4F3F] dark:text-[#C9D1C6]">
            <div className="flex items-center gap-2 text-xs font-medium">
              <CheckCircle2 size={16} className="text-[#4F614F] dark:text-[#C9D1C6] shrink-0" />
              <div>
                <span className="font-semibold block">Offline verfügbar (Flugmodus-bereit)</span>
                <span className="text-[11px] opacity-80 flex items-center gap-1 mt-0.5">
                  <ShieldCheck size={11} /> Sicher im internen App-Speicher hinterlegt
                </span>
              </div>
            </div>

            <button
              onClick={() => setShowConfirmDelete(!showConfirmDelete)}
              className="p-1.5 rounded-lg text-[#3F4F3F] dark:text-[#C9D1C6] hover:bg-[#5F6F5F]/20 transition-colors cursor-pointer shrink-0"
              title="Aus Offline-Speicher entfernen"
            >
              <Trash2 size={14} />
            </button>
          </div>

          {showConfirmDelete && (
            <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-600 dark:text-red-400 flex items-center justify-between gap-2 animate-fade-in">
              <span>Aus dem Flugmodus-Speicher löschen?</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleRemove}
                  className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-semibold text-[11px] hover:bg-red-700 transition"
                >
                  Löschen
                </button>
                <button
                  onClick={() => setShowConfirmDelete(false)}
                  className="px-2 py-1 rounded-lg bg-[var(--bg-alt)] text-[var(--text-muted)] text-[11px]"
                >
                  Abbrechen
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <button
          onClick={handleDownload}
          className="w-full py-2.5 px-3.5 bg-[var(--bg-alt)] hover:bg-[var(--bg-main)] border border-[var(--border)] hover:border-[var(--accent)]/50 rounded-xl transition-all cursor-pointer flex items-center justify-between gap-2 group text-left shadow-xs"
        >
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-[var(--accent)]/10 text-[var(--accent)] group-hover:scale-105 transition-transform shrink-0">
              <WifiOff size={15} />
            </div>
            <div>
              <span className="text-xs font-semibold text-[var(--text-main)] group-hover:text-[var(--accent)] transition-colors block">
                Offline speichern (Flugmodus)
              </span>
              <span className="text-[10px] text-[var(--text-muted)] block">
                Geschützt im App-Speicher ablegen
              </span>
            </div>
          </div>
          <span className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-muted)] group-hover:text-[var(--accent)] shrink-0">
            <Download size={14} />
          </span>
        </button>
      )}

      {errorMsg && (
        <div className="mt-1 text-center">
          <p className="text-[11px] text-red-500 font-medium leading-tight mb-1">
            {errorMsg}
          </p>
          <button
            onClick={() => setShowStorageModal(true)}
            className="inline-flex items-center gap-1 text-[11px] text-[var(--accent)] hover:underline font-semibold cursor-pointer"
          >
            <HardDrive size={12} />
            <span>App-Speicher verwalten und Platz schaffen</span>
          </button>
        </div>
      )}

      {/* Interactive Storage Management Modal */}
      <OfflineStorageModal
        isOpen={showStorageModal}
        onClose={() => setShowStorageModal(false)}
        quotaExceededNotice={isQuotaExceeded}
        onTracksUpdated={async () => {
          const cached = await isOfflineAvailable(productId, cacheKey);
          setIsCached(cached);
          if (onStatusChange) onStatusChange(cached);
        }}
      />
    </div>
  );
}
