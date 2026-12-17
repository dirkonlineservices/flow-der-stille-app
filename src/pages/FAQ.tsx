import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { HelpCircle, ChevronDown, Sparkles, Wind, ShieldCheck, CreditCard, ArrowLeft, BookOpen, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';

interface FAQItem {
  question: string;
  answer: string;
  category: string;
}

const faqData: FAQItem[] = [
  // 0. Über Flow der Stille und Unsere Motivation
  {
    category: "Über Flow der Stille",
    question: "Warum haben wir Flow der Stille ins Leben gerufen? (Unsere Vision)",
    answer: "Flow der Stille ist ein echtes Herzensprojekt von Jacqueline und Dirk Schmetzer, das im August 2026 ganz neu an den Start gegangen ist. Unsere Hauptmotivation war es, Menschen hochwertige und spürbar wirksame Übungen für innere Ruhe, Achtsamkeit und Vagusnerv-Entspannung zugänglich zu machen. Ganz ohne lästige Abo-Fallen, ohne störende Unterbrecherwerbung und für einen fairen, schmalen Geldbeutel. Bei uns kaufst du nur genau die Inhalte, die du wirklich haben möchtest, und behältst dauerhaften Zugriff darauf. 100 % werbefrei, ehrlich und mit viel Liebe zum Detail erschaffen."
  },
  {
    category: "Über Flow der Stille",
    question: "Seit wann gibt es Flow der Stille? (Entstehung im März, Go-Live im August 2026)",
    answer: "Die Idee und das Fundament für Flow der Stille entstanden im März 2026 aus einer tiefen Herzensvision von Jacqueline, Lisa und Dirk. Nach vielen Monaten sorgfältiger, liebevoller Handarbeit für Texte, Audioaufnahmen und App-Entwicklung ging unsere Plattform im August/September 2026 ganz frisch an den Start.\n\nDas bedeutet auch: Unser Community-Kanal auf WhatsApp ist brandneu und öffnet gerade erst seine Türen! Wenn du jetzt beitrittst, bist du einer unserer allerersten Pionier-Nutzer der ersten Stunde. Du hilfst uns, diesen geschützten Raum für Achtsamkeit und Ruhe von Anfang an mitzugestalten, ganz ohne unpersönliche Großgruppen-Dynamik."
  },
  {
    category: "Über Flow der Stille",
    question: "Welche Rolle spielt KI (Künstliche Intelligenz) bei Flow der Stille?",
    answer: "Transparenz und Ehrlichkeit liegen uns am Herzen: Sämtliche Texte, Meditationen, Selbsthypnosen und Übungen verfasst Jacqueline Schmetzer persönlich von Hand mit fundiertem Fachwissen. Unsere Premium-Meditationen und Hörbücher werden von Lisa Ragusa mit echter, warmer Menschenstimme eingesprochen. Moderne KI-Technologie nutzen wir transparent als Werkzeug für meditative Hintergrund-Klangwelten, Frequenzen sowie beruhigende visuelle Bildwelten und Designs. Dadurch sparen wir extrem teure Produktions- und Tonstudiokosten ein. Diesen Preisvorteil geben wir direkt an dich weiter: Du erhältst erstklassige, wirksame Entspannung ab 1,99&nbsp;€ einmalig statt teurer Monats-Abos."
  },
  {
    category: "Über Flow der Stille",
    question: "Warum Flow der Stille statt werbefinanzierter Plattformen oder teurer Abo-Apps?",
    answer: "Flow der Stille schützt deine Entspannung vor den typischen Nachteilen gängiger Plattformen:\n\n1. 100 % Werbefrei: Viele kostenlose Plattformen und Meditationskanäle (wie YouTube, Podcasts und Co.) finanzieren sich durch laute Werbeeinblendungen. Wer kein kostenpflichtiges Abo hat, wird mitten aus der Trance oder dem Einschlafen gerissen. Bei uns gibt es niemals Werbung. Du musst nicht extra zahlen, um vor lauter Werbung geschützt zu sein.\n2. Echter Flugmodus und gesunder Schlaf: Du kannst Schlafmeditationen bei komplett gesperrtem, dunklem Display und im Flugmodus anhören. Keine Funkstrahlung am Kopf, kein grelles Bildschirmlicht im Schlafzimmer und kein unbemerktes Weiterlaufen im Dauermodus die ganze Nacht über.\n3. Kein Abo-Zwang: Gängige Entspannungs-Apps binden dich an monatliche Dauer-Abos (oft 60 bis 100&nbsp;€ pro Jahr). Kündigst du, verlierst du deinen Zugang oder wirst mit Werbung überhäuft. Bei Flow der Stille kaufst du Inhalte einmalig ab 1,99&nbsp;€ und kannst darauf zugreifen, solange du ein registriertes Konto bei uns hast, ganz ohne Kündigungsfristen oder versteckte Folgekosten.\n4. Persönliches Herzensprojekt: Hinter Flow der Stille stehen drei reale Menschen (Jacqueline, Lisa und Dirk), die du jederzeit direkt ansprechen kannst."
  },

  // 1. Achtsamkeit, Meditation, Selbsthypnose und Affirmationen
  {
    category: "Achtsamkeit, Meditation und Selbsthypnose",
    question: "Was ist der Unterschied zwischen Meditation, Selbsthypnose und Affirmationen?",
    answer: "Meditation übt das bewusste Beobachten des aktuellen Moments ohne Bewertung. Sie beruhigt Gedankenkreisen und bringt das Nervensystem in die Ruhe. Selbsthypnose nutzt eine tiefe körperliche Entspannung (Trance), um gezielt positive Impulse im Unterbewusstsein zu verankern. Affirmationen sind positiv formulierte Leitsätze (z. B. 'Ich bin in meiner Kraft'), die als Schlüsselkomponente der Selbsthypnose dienen, um alte Denkmuster durch aufbauende Überzeugungen zu ersetzen."
  },
  {
    category: "Achtsamkeit, Meditation und Selbsthypnose",
    question: "Wie hilft Atemarbeit bei der Aktivierung des Vagusnervs?",
    answer: "Der Vagusnerv ist die Hauptverbindung der Darm-Hirn-Achse und steuert den 'Entspannungsmodus' deines Körpers. Durch verlangsamte Ausatmung (wie bei der 4-7-8 Atemtechnik) signalisierst du deinem Gehirn augenblicklich Sicherheit. Der Herzschlag verlangsamt sich, Stresshormone wie Cortisol sinken, und dein Körper findet zurück in die innere Balance."
  },
  {
    category: "Achtsamkeit, Meditation und Selbsthypnose",
    question: "Wer konzipiert und verfasst die Inhalte bei Flow der Stille?",
    answer: "Sämtliche Meditationstexte, Selbsthypnose-Skripte, Hörbücher und Übungskonzepte sind 100 % Originalwerke von Jacqueline Schmetzer. Bei den Hauptprodukten wird die Sprecherstimme von einem Menschen eingesprochen. Die entspannenden Hintergrund-Klangwelten und Entspannungsmusiken wurden von Dirk Schmetzer mit KI-Unterstützung komponiert."
  },
  {
    category: "Achtsamkeit, Meditation und Selbsthypnose",
    question: "Kann ich persönliche Fragen zu Meditation, Selbsthypnose oder Affirmationen stellen?",
    answer: "Ja, sehr gerne! Wenn du inhaltliche Fragen zu den Themen Meditation, Selbsthypnose, Affirmationen oder den Übungen hast, gibt dir Jacqueline Schmetzer jederzeit sehr gerne Auskunft. Du kannst deine Fragen einfach über unser Kontaktformular an uns senden."
  },
  {
    category: "Achtsamkeit, Meditation und Selbsthypnose",
    question: "Warum benötigt Flow der Stille einen Haftungsausschluss und eine Bestätigung?",
    answer: "Bei Meditation, Atmung und Selbsthypnose geht es um dein persönliches Wohlbefinden und die mentale Gesundheit. In Deutschland und der EU gelten für gesundheitsbezogene Themen sehr strenge und genaue gesetzliche Vorgaben (unter anderem zum Schutz vor unberechtigten Heilversprechen und zur klaren Abgrenzung medizinischer Behandlungen).\n\nDer Gesetzgeber verlangt hier Transparenz: Unsere Meditationen, Selbsthypnosen und Entspannungsübungen sind wertvolle Begleiter zur Stressreduktion, mentalen Erholung und Selbsterfahrung. Sie stellen jedoch ausdrücklich keine medizinische, psychotherapeutische oder heilkundliche Behandlung dar und können einen Arztbesuch niemals ersetzen.\n\nDer Haftungsausschluss dient daher dem gegenseitigen, fairen Schutz beider Seiten: Er stellt klar, dass du die Übungen eigenverantwortlich und bei körperlicher sowie geistiger Gesundheit anwendest (z. B. niemals während des Autofahrens). Durch deine kurze Bestätigung bei der kostenlosen Registrierung haben wir den gesetzlich geforderten Nachweis und können dir unsere Inhalte dauerhaft rechtssicher, transparent und vertrauensvoll bereitstellen."
  },

  // 2. Plattform- und App-Nutzung
  {
    category: "Plattform- und App-Nutzung",
    question: "Wie nutze ich Flow der Stille auf dem Smartphone und im Browser?",
    answer: "Flow der Stille steht dir als kostenlose App für iPhone und iPad im Apple App Store, als Android-App im Google Play Store und als Web-App unter https://flow-der-stille.de zur Verfügung. Du kannst dich auf jedem Gerät mit deinem Account anmelden."
  },
  {
    category: "Plattform- und App-Nutzung",
    question: "Werden meine gekauften Produkte auf allen meinen Geräten freigeschaltet?",
    answer: "Ja. Sobald du ein Produkt oder eine Meditation erworben hast, wird der Inhalt dauerhaft mit deinem Kundenkonto verknüpft. Du kannst dich im Browser oder in der App einloggen und sofort auf deine Audios zugreifen."
  },
  {
    category: "Plattform- und App-Nutzung",
    question: "Gibt es kostenfreie Hörproben und Entspannungsübungen?",
    answer: "Ja! Wir bieten kostenfreie Hörproben, geführte Atemübungen (z. B. Vagusnerv-Atempausen) und Tages-Impulse an, damit du unverbindlich und kostenfrei in die Wirkung von Flow der Stille hineinhören kannst."
  },
  {
    category: "Plattform- und App-Nutzung",
    question: "Kann ich meine Meditationen und Hörbücher auch offline / im Flugmodus anhören?",
    answer: "Ja! Sobald du eine Meditation oder ein Audio startest, speichert unser Player die Datei im Hintergrund automatisch geschützt im App-internen Zwischenspeicher. Zudem kannst du bei deinen gekauften Produkten oder Hörproben auf 'Offline speichern' klicken, um Inhalte gezielt dauerhaft für den Flugmodus auf deinem Gerät bereitzustellen. Die Dateien liegen dabei sicher im geschützten internen App-Speicher, tauchen nicht in deiner öffentlichen Musikbibliothek auf und werden beim Deinstallieren der App automatisch entfernt."
  },

  // 3. Kauf, Abwicklung und Support
  {
    category: "Kauf und Abwicklung",
    question: "Wie funktioniert der Kauf über App Store, Google Play und PayPal?",
    answer: "In der iPhone-App erfolgen Käufe sicher über den Apple App Store, in der Android-App über Google Play In-App-Käufe. Auf unserer Webseite kannst du deinen Kauf direkt über PayPal abwickeln. Nach erfolgreichem Abschluss schaltet sich dein Inhalt augenblicklich in deinem Account frei."
  },
  {
    category: "Kauf und Abwicklung",
    question: "Kann ich per PayPal bezahlen, auch wenn ich kein eigenes PayPal-Konto habe?",
    answer: "Ja, absolut! Du benötigst kein eigenes PayPal-Konto, um deinen gewünschten Inhalt bei Flow der Stille freizuschalten. Über das PayPal-Zahlungsfenster stehen dir verschiedene flexible Zahlungsmöglichkeiten zur Verfügung:\n\n1. Gastzahlung nutzen: Klicke im geöffneten PayPal-Fenster einfach auf 'Mit Kredit- oder Debitkarte zahlen' oder 'Als Gast bezahlen'.\n2. Kredit- oder Debitkarte: Du kannst jede gängige Karte (Visa, Mastercard, American Express) ohne Registrierung nutzen.\n3. Bankeinzug / IBAN (SEPA-Lastschrift): Du kannst deine normale Bankkarte (Girocard/Debitkarte) oder deine IBAN eingeben, um bequem per Lastschrift zu bezahlen.\n\nNach dem Bezahlvorgang schaltet sich dein gewünschtes Produkt sofort automatisch in deinem Kundenkonto frei."
  },
  {
    category: "Kauf und Abwicklung",
    question: "Welche Zahlungsarten stehen mir ohne PayPal-Registrierung zur Verfügung?",
    answer: "Ohne eigenes PayPal-Konto kannst du auf unserer Webseite über den PayPal-Gastzugang folgende Zahlungsarten wählen:\n• Kreditkarten und Debitkarten (Visa, Mastercard, AMEX)\n• SEPA-Lastschrift (Zahlung per Bankeinzug mit deiner IBAN oder Girocard)\n• Einmalige Gastzahlung ohne Kontoerstellung\n\nIn der Android-App kannst du sämtliche im Google Play Store hinterlegten Zahlungsarten (inkl. Google Pay, Mobilfunkrechnung, Play-Guthaben etc.) nutzen."
  },
  {
    category: "Kauf und Abwicklung",
    question: "Was passiert, wenn eine Zahlung abgebrochen wird?",
    answer: "Sollte eine Zahlung fehlschlagen oder abgebrochen werden, wird dein Konto selbstverständlich nicht belastet. Unsere Plattform zeigt dir unten rechts ein klares Benachrichtigungs-Popup an ('Kauf wurde nicht vollzogen'), damit du es bei Bedarf später erneut versuchen kannst."
  },
  {
    category: "Kauf und Abwicklung",
    question: "An wen kann ich mich bei Fragen oder Problemen wenden?",
    answer: "Bei technischen Fragen, Zahlungsangelegenheiten oder Support-Wünschen ist Dirk Schmetzer dein direkter Ansprechpartner. Du erreichst uns jederzeit über unser Kontaktformular oder per E-Mail."
  }
];

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [activeCategory, setActiveCategory] = useState<string>('Alle');

  const categories = ['Alle', 'Über Flow der Stille', 'Achtsamkeit, Meditation und Selbsthypnose', 'Plattform- und App-Nutzung', 'Kauf und Abwicklung'];

  const filteredFAQs = activeCategory === 'Alle' 
    ? faqData 
    : faqData.filter(item => item.category === activeCategory);

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  // Erstelle das offizielle Schema.org JSON-LD FAQPage Objekt für Google und KI-Suchmaschinen
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqData.map(item => ({
      "@type": "Question",
      "name": item.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": item.answer
      }
    }))
  };

  return (
    <div className="space-y-8 w-full max-w-4xl lg:max-w-5xl mx-auto">
      <SEO 
        title="Häufige Fragen (FAQ) | Meditation, Selbsthypnose und Vagusnerv" 
        description="Antworten auf häufige Fragen zu Meditation, Selbsthypnose, Affirmationen, Vagusnerv-Aktivierung, App-Nutzung und Käufen bei Flow der Stille." 
        keywords="FAQ Flow der Stille, Häufige Fragen Meditation, Unterschied Meditation Selbsthypnose Affirmationen, Vagusnerv Aktivierung, Google Play Kauf, PayPal Kauf"
        schemaJson={faqSchema}
      />

      {/* Header */}
      <header className="text-center mb-8">
        <Link to="/" className="inline-flex items-center text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-accent-primary)] mb-6 transition-colors">
          <ArrowLeft size={16} className="mr-2" />
          Zurück zur Startseite
        </Link>
        <div className="w-12 h-12 rounded-2xl bg-[var(--color-accent-primary)]/10 text-[var(--color-accent-primary)] flex items-center justify-center mx-auto mb-4">
          <HelpCircle size={26} />
        </div>
        <h1 className="text-3xl md:text-5xl font-serif text-[var(--color-accent-primary)] mb-3">
          Häufige Fragen (FAQ)
        </h1>
        <p className="text-[var(--color-text-muted)] text-base md:text-lg max-w-2xl mx-auto leading-relaxed">
          Hier findest du Antworten zu Meditation, Selbsthypnose, Affirmationen, Vagusnerv-Entspannung sowie zur Nutzung der App und unserer Kaufabwicklung.
        </p>
      </header>

      {/* Kategorie-Filter */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => {
              setActiveCategory(cat);
              setOpenIndex(0);
            }}
            className={`px-4 py-2 rounded-full text-xs md:text-sm font-medium transition-all cursor-pointer ${
              activeCategory === cat
                ? 'bg-[var(--color-accent-primary)] text-[var(--on-accent)] shadow-sm'
                : 'bg-[var(--color-bg-card)] border border-[var(--color-border-main)] text-[var(--color-text-muted)] hover:border-[var(--color-accent-primary)]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* FAQ Akkordeon Liste */}
      <div className="space-y-4">
        {filteredFAQs.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={idx}
              className="bg-[var(--color-bg-card)] border border-[var(--color-border-main)] rounded-2xl overflow-hidden shadow-xs transition-all hover:border-[var(--color-accent-primary)]"
            >
              <button
                onClick={() => toggleFAQ(idx)}
                className="w-full p-5 md:p-6 text-left flex items-center justify-between gap-4 cursor-pointer group"
              >
                <span className="font-serif font-medium text-base md:text-lg text-[var(--color-text-main)] group-hover:text-[var(--color-accent-primary)] transition-colors">
                  {item.question}
                </span>
                <div className="w-8 h-8 rounded-xl bg-[var(--color-bg-alt)] text-[var(--color-text-muted)] group-hover:text-[var(--color-accent-primary)] flex items-center justify-center shrink-0 transition-all">
                  <ChevronDown
                    size={18}
                    className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                  />
                </div>
              </button>

              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <div className="px-5 md:px-6 pb-6 pt-1 text-sm md:text-base text-[var(--color-text-muted)] leading-relaxed border-t border-[var(--color-border-main)]/60">
                      {item.answer}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Hilfe und Kontakt Banner */}
      <div className="p-6 md:p-8 rounded-3xl bg-[var(--color-bg-card)] border border-[var(--color-border-main)] text-center space-y-4 mt-12 shadow-sm">
        <div className="w-10 h-10 rounded-2xl bg-[#5F6F5F]/15 text-[#4F614F] dark:text-[#C9D1C6] flex items-center justify-center mx-auto">
          <MessageCircle size={20} />
        </div>
        <h3 className="text-xl font-serif text-[var(--color-text-main)] font-medium">
          Deine Frage war nicht dabei?
        </h3>
        <p className="text-sm text-[var(--color-text-muted)] max-w-lg mx-auto leading-relaxed">
          Wir helfen dir jederzeit gerne weiter! Bei inhaltlichen Fragen zu Meditation, Selbsthypnose und Affirmationen gibt dir <strong>Jacqueline Schmetzer</strong> gerne Auskunft. Für technische Fragen, App-Nutzung und Kaufabwicklung steht dir <strong>Dirk Schmetzer</strong> zur Verfügung.
        </p>
        <div>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--color-accent-primary)] text-[var(--on-accent)] font-semibold text-sm shadow-sm hover:bg-[var(--color-accent-hover)] transition-all cursor-pointer"
          >
            <span>Kontakt aufnehmen</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
