export interface Product {
  id: string;
  title: string;
  description: string;
  highlights: string[];
  priceNum: number;
  price: string;
  duration: string;
  category: 'meditation' | 'self_hypnosis' | 'feature';
  audioHinweis?: string;
}

export const PRODUCTS: Product[] = [
  {
    id: 'fds_herzoeffnung_meditation',
    title: 'Herzöffnung Meditation',
    description: 'Eine tiefgehende geführte Meditation zur Öffnung deines Herzens und innerem Frieden.',
    highlights: ['Emotionale Blockaden lösen', 'Herz-Kohärenz stärken', 'Gefühl von Liebe und Dankbarkeit'],
    priceNum: 1.99,
    price: '1,99 €',
    duration: '20 Minuten Audio',
    category: 'meditation',
    audioHinweis: 'Audio-Hinweis: Text selbst eingesprochen, Hintergrundmusik mit KI-Unterstützung erstellt.'
  },

  {
    id: 'fds_herzkompass_meditation',
    title: 'Herzkompass Meditation',
    description: 'Verbinde dich mit deiner inneren Führung und finde Klarheit für deine Lebensentscheidungen.',
    highlights: ['Innere Klarheit gewinnen', 'Verbindung zur eigenen Intuition', 'Sanfte Entspannung'],
    priceNum: 1.99,
    price: '1,99 €',
    duration: '20 Minuten Audio',
    category: 'meditation',
    audioHinweis: 'Audio-Hinweis: Text selbst eingesprochen, Hintergrundmusik mit KI-Unterstützung erstellt.'
  },
  {
    id: 'fds_selbsthypnose_selbstbewusstsein',
    title: 'Mehr Selbstbewusstsein und Inneres Vertrauen',
    description: 'Tiefenwirksame Selbsthypnose zur Stärkung deines Selbstwerts und Selbstvertrauens.',
    highlights: ['Positive Glaubenssätze verankern', 'Innere Stärke aktivieren', 'Selbstzweifel überwinden'],
    priceNum: 1.99,
    price: '1,99 €',
    duration: '30 Minuten Audio',
    category: 'self_hypnosis',
    audioHinweis: 'Audio-Hinweis: Text selbst eingesprochen, Hintergrundmusik mit KI-Unterstützung erstellt.'
  },
  {
    id: 'fds_selbsthypnose_fokus_absolute_konzentration',
    title: 'Selbsthypnose: Fokus und Absolute Klarheit',
    description: 'Geführte Hypnose-Session zur Steigerung der Konzentration und ultimativen mentalen Schärfe.',
    highlights: ['Fokus und Produktivität steigern', 'Mentale Klarheit gewinnen', 'Ablenkungen ausblenden'],
    priceNum: 1.99,
    price: '1,99 €',
    duration: '25 Minuten Audio',
    category: 'self_hypnosis',
    audioHinweis: 'Audio-Hinweis: Text selbst eingesprochen, Hintergrundmusik mit KI-Unterstützung erstellt.'
  },
  {
    id: 'fds_selbsthypnose_gesunde_ernaehrung',
    title: 'Gesunde Ernährung und Aktiver Lebensstil',
    description: 'Programmierung deines Unterbewusstseins auf natürliche, gesunde Entscheidungen im Alltag.',
    highlights: ['Gesunde Gewohnheiten etablieren', 'Heißhunger natürlich reduzieren', 'Körpergefühl stärken'],
    priceNum: 1.99,
    price: '1,99 €',
    duration: '35 Minuten Audio',
    category: 'self_hypnosis',
    audioHinweis: 'Audio-Hinweis: Text selbst eingesprochen, Hintergrundmusik mit KI-Unterstützung erstellt.'
  }
];
