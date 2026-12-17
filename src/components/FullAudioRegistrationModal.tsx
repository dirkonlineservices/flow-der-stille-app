import React, { useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ShieldCheck, UserPlus, LogIn, X, Lock, CheckCircle2, ArrowLeft, Home } from 'lucide-react';

interface FullAudioRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  audioTitle?: string;
  durationText?: string;
  title?: string;
  subtitle?: string;
  returnPath?: string;
}

export default function FullAudioRegistrationModal({
  isOpen,
  onClose,
  audioTitle = 'diese Session',
  durationText,
  title,
  subtitle,
  returnPath
}: FullAudioRegistrationModalProps) {
  const navigate = useNavigate();
  const location = useLocation();

  // Escape-Taste zum Schließen unterstützen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const targetPath = returnPath || (location.pathname + location.search);

  const handleRegister = () => {
    onClose();
    navigate(`/register?redirectTo=${encodeURIComponent(targetPath)}`);
  };

  const handleLogin = () => {
    onClose();
    navigate(`/login?redirectTo=${encodeURIComponent(targetPath)}`);
  };

  const handleGoHome = () => {
    onClose();
    navigate('/');
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn cursor-pointer"
      onClick={onClose}
    >
      <div 
        className="bg-[var(--bg-card)] border border-[var(--border)] rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative text-[var(--text-main)] overflow-hidden cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-[var(--accent)]" />

        {/* Deutlicher Schließen-Button oben rechts */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors p-2 rounded-xl hover:bg-[var(--bg-alt)] cursor-pointer flex items-center gap-1 text-xs"
          aria-label="Schließen"
          title="Fenster schließen"
        >
          <span className="hidden sm:inline text-xs font-medium text-[var(--text-muted)]">Schließen</span>
          <X size={20} />
        </button>

        <div className="text-center space-y-4 pt-2">
          <div className="w-14 h-14 rounded-2xl bg-[var(--accent)]/15 text-[var(--accent)] mx-auto flex items-center justify-center border border-[var(--accent)]/30">
            <ShieldCheck size={28} />
          </div>

          <div className="space-y-1.5">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#1F2A1F] bg-[#EBEFE8] px-2.5 py-0.5 rounded-full border border-[#C9D1C6] inline-block">
              {subtitle || 'Rechtliche Absicherung und Haftungsausschluss'}
            </span>
            <h3 className="text-xl sm:text-2xl font-bold font-serif leading-tight text-stone-950">
              {title || 'Möchtest du die gesamte Session kostenlos hören?'}
            </h3>
            {durationText && (
              <p className="text-xs font-mono text-[#2A3429] dark:text-[#C9D1C6] font-semibold">
                Volle Länge: {durationText}
              </p>
            )}
          </div>

          <p className="text-xs sm:text-sm text-stone-700 leading-relaxed text-left bg-stone-50 p-4 rounded-2xl border border-stone-200 font-normal">
            Du hast gerade die ersten <strong className="text-stone-950 font-bold">45 Sekunden</strong> zur Stimmprobe gehört. 
            Da es bei Entspannung und mentalem Wohlbefinden um Gesundheitsthemen geht, gelten in Deutschland besonders strenge Gesetze (u.&nbsp;a. Abgrenzung zur ärztlichen Therapie). Um beide Seiten fair und rechtssicher abzusichern, ist für die vollständige Sitzung eine einmalige, kostenlose Registrierung erforderlich.{' '}
            <Link to="/faq" target="_blank" className="text-[#2A3429] dark:text-[#C9D1C6] hover:underline font-bold inline-block">
              Warum genau? (FAQ) →
            </Link>
          </p>

          <div className="space-y-2 text-left text-xs text-stone-700 font-medium">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={14} className="text-[#3F4F3F] dark:text-[#C9D1C6] shrink-0" />
              <span>100 % kostenfrei und unverbindlich | Kein Abo</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 size={14} className="text-[#3F4F3F] dark:text-[#C9D1C6] shrink-0" />
              <span>Bestätigung des Haftungsausschlusses wird sicher in deinem Profil hinterlegt</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 size={14} className="text-[#3F4F3F] dark:text-[#C9D1C6] shrink-0" />
              <span>Sofortiger Zugriff auf alle kostenfreien Vollversionen und Schnupperübungen</span>
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-stone-200">
            {/* Primäre Aktionen: Registrierung und Login */}
            <button
              onClick={handleRegister}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-[#344034] text-white font-bold text-sm shadow-md hover:bg-[#2A3429] transition-all cursor-pointer active:scale-95"
            >
              <UserPlus size={17} />
              <span>Jetzt kostenfrei registrieren und freischalten</span>
            </button>

            <button
              onClick={handleLogin}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-stone-100 border border-stone-300 text-stone-900 font-semibold text-xs hover:bg-stone-200 transition-all cursor-pointer"
            >
              <LogIn size={15} />
              <span>Bereits registriert? Anmelden</span>
            </button>

            {/* Auswegs-Buttons: Zurück zur Startseite oder auf der Seite bleiben und weiterlesen */}
            <div className="pt-2 flex flex-col sm:flex-row items-center gap-2">
              <button
                type="button"
                onClick={handleGoHome}
                className="w-full sm:flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-transparent hover:bg-[var(--bg-alt)] text-[var(--text-main)] font-medium text-xs border border-[var(--border)] transition-all cursor-pointer"
              >
                <Home size={14} className="text-[var(--accent)]" />
                <span>Zurück zur Startseite</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full sm:flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-transparent hover:bg-[var(--bg-alt)] text-[var(--text-muted)] hover:text-[var(--text-main)] font-medium text-xs border border-[var(--border)] transition-all cursor-pointer"
              >
                <X size={14} />
                <span>Fenster schließen und weiterlesen</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
