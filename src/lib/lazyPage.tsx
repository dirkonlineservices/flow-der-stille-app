import React from 'react';

type Loader = () => Promise<{ default: React.ComponentType<any> }>;

export type LazyPage = React.FC<any> & { preload: () => Promise<void> };

const RELOAD_KEY = 'flow_chunk_reload';

// Nach einem Deploy gibt es die alten Teil-Dateien nicht mehr. Ein offener Tab mit altem Stand
// lädt die Seite dann einmal neu, statt eine Fehlermeldung zu zeigen.
function loadWithRetry(loader: Loader): ReturnType<Loader> {
  return loader().then(
    (mod) => {
      try { sessionStorage.removeItem(RELOAD_KEY); } catch { /* ohne Speicher weiter */ }
      return mod;
    },
    (err) => {
      let alreadyTried = true;
      try {
        alreadyTried = sessionStorage.getItem(RELOAD_KEY) === '1';
        if (!alreadyTried) sessionStorage.setItem(RELOAD_KEY, '1');
      } catch { /* ohne Speicher kein automatisches Neuladen */ }
      if (!alreadyTried) {
        window.location.reload();
        return new Promise<never>(() => {});
      }
      throw err;
    },
  );
}

/**
 * Seite, die erst bei Bedarf geladen wird. Wird sie vor dem ersten Rendern mit preload() geholt,
 * erscheint sie sofort und ohne Lade-Zwischenzustand (wichtig für die vorgerenderten Seiten).
 */
export function lazyPage(loader: Loader): LazyPage {
  let Loaded: React.ComponentType<any> | null = null;
  let renderedLazy = false;
  let pending: Promise<{ default: React.ComponentType<any> }> | null = null;
  const load = () => (pending ??= loadWithRetry(loader).catch((e) => { pending = null; throw e; }));
  const Lazy = React.lazy(load);

  const Page = ((props: any) => {
    if (Loaded && !renderedLazy) return <Loaded {...props} />;
    renderedLazy = true;
    return <Lazy {...props} />;
  }) as LazyPage;

  Page.preload = () =>
    load().then((mod) => {
      if (!renderedLazy) Loaded = mod.default;
    });

  return Page;
}
