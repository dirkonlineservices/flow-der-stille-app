import { Helmet } from 'react-helmet-async';

interface SEOProps {
  title: string;
  description: string;
  image?: string;
  keywords?: string;
  schemaJson?: object | object[];
}

// Schreibregel: kein „&“ und keine Gedankenstriche in Titel und Beschreibung.
// Greift auch bei Titeln, die aus Produkt- oder Blogdaten kommen.
const cleanTitle = (text: string) =>
  text.replace(/\s*&\s*/g, ' und ').replace(/\s+[–—]\s+/g, ' | ').replace(/\s{2,}/g, ' ').trim();
const cleanDescription = (text: string) =>
  text.replace(/\s*&\s*/g, ' und ').replace(/\s+[–—]\s+/g, ', ').replace(/\s{2,}/g, ' ').trim();

export default function SEO({ title: rawTitle, description: rawDescription, image = '/logo-transparent.png', keywords, schemaJson }: SEOProps) {
  const title = cleanTitle(rawTitle);
  const description = cleanDescription(rawDescription);
  const fullTitle = title.includes('Flow der Stille') ? title : `${title} | Flow der Stille`;
  // Canonical ohne Query-String und Hash, damit utm-Parameter keine Duplikate erzeugen
  const url = typeof window !== 'undefined' ? `https://flow-der-stille.de${window.location.pathname}` : 'https://flow-der-stille.de/';
  const defaultKeywords = "Meditation, Achtsamkeit, innere Ruhe, Vagusnerv, Stressreduktion, Selbsthypnose, Atempause, Darm-Hirn-Achse, Jacqueline Schmetzer, Flow der Stille";

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords || defaultKeywords} />
      <meta name="author" content="Jacqueline Schmetzer, Dirk Schmetzer" />
      <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
      <meta name="google-site-verification" content="Hxvh5vEnODGC_YArOCRnJymGuAPlqPJwVCm46l2sFFo" />
      
      {/* Canonical */}
      <link rel="canonical" href={url} />

      {/* OpenGraph */}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={image.startsWith('http') ? image : `https://flow-der-stille.de${image}`} />
      
      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image.startsWith('http') ? image : `https://flow-der-stille.de${image}`} />

      {/* Structured Data JSON-LD for GEO und Search Engine Parsing */}
      {schemaJson && (
        <script type="application/ld+json">
          {JSON.stringify(schemaJson)}
        </script>
      )}
    </Helmet>
  );
}