/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, createRoutesFromElements, matchRoutes } from 'react-router-dom';
import { lazyPage } from './lib/lazyPage';

// Leitet alte Shop-Adressen (/premium, /shop, /premium-dashboard) auf /ruhe-shop um
// und behält dabei ?filter=… und #product-… bei, damit Kauf-Buttons beim richtigen Produkt landen.
function ShopRedirect() {
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: '/ruhe-shop', search, hash }} replace />;
}
import Layout from './components/Layout';
const NotFound = lazyPage(() => import('./components/NotFound'));
const Home = lazyPage(() => import('./pages/Home'));
const Dashboard = lazyPage(() => import('./pages/Dashboard'));
const Exercises = lazyPage(() => import('./pages/Exercises'));
const ExerciseDetail = lazyPage(() => import('./pages/ExerciseDetail'));
const Recipes = lazyPage(() => import('./pages/Recipes'));
const Learn = lazyPage(() => import('./pages/Learn'));
const Evening = lazyPage(() => import('./pages/Evening'));
const Morning = lazyPage(() => import('./pages/Morning'));
const FAQ = lazyPage(() => import('./pages/FAQ'));
const Settings = lazyPage(() => import('./pages/Settings'));
const AtemChat = lazyPage(() => import('./pages/atemchat'));
const AppDownload = lazyPage(() => import('./pages/AppDownload'));

const Login = lazyPage(() => import('./pages/Login'));
const Register = lazyPage(() => import('./pages/Register'));
const AGB = lazyPage(() => import('./pages/AGB'));
const Rechtliches = lazyPage(() => import('./pages/Rechtliches'));
const ForgotPassword = lazyPage(() => import('./pages/ForgotPassword'));
const ResetPassword = lazyPage(() => import('./pages/ResetPassword'));
const UpdatePassword = lazyPage(() => import('./pages/UpdatePassword'));
const NewsletterConfirmation = lazyPage(() => import('./pages/NewsletterConfirmation'));
const OnlineWiderruf = lazyPage(() => import('./pages/OnlineWiderruf'));
const Premium = lazyPage(() => import('./pages/Premium'));
const Contact = lazyPage(() => import('./pages/Contact'));
const Datenschutz = lazyPage(() => import('./pages/Datenschutz'));
const DataDeletion = lazyPage(() => import('./pages/DataDeletion'));
const Impressum = lazyPage(() => import('./pages/Impressum'));
const Rueckgaberichtlinie = lazyPage(() => import('./pages/Rueckgaberichtlinie'));
const Versand = lazyPage(() => import('./pages/Versand'));
const Danke = lazyPage(() => import('./pages/Danke'));
const RecipeDetail = lazyPage(() => import('./pages/RecipeDetail'));
const Blog = lazyPage(() => import('./pages/Blog'));
const BlogPostDetail = lazyPage(() => import('./pages/BlogPost'));
const BlogEditor = lazyPage(() => import('./pages/BlogEditor'));
const AdminUnlock = lazyPage(() => import('./pages/AdminUnlock'));
const AuthCallback = lazyPage(() => import('./pages/AuthCallback'));
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext'; 
import { ThemeProvider } from './context/ThemeContext';
import ScrollToTop from './components/ScrollToTop';
import { TransactionErrorOverlay } from './components/TransactionErrorOverlay';
import CookieBanner from './components/CookieBanner';
import DisclaimerModal from './components/DisclaimerModal';
import { BillingService } from './lib/billing';

function DisclaimerManager() {
  const location = useLocation();
  const publicRoutes = ['/datenschutz', '/impressum', '/agb', '/rechtliches'];
  const isPublicRoute = publicRoutes.includes(location.pathname);

  const [accepted, setAccepted] = React.useState(() => localStorage.getItem('flow_disclaimer_accepted') === 'true');

  if (isPublicRoute || accepted || BillingService.isNative()) {
    return null;
  }

  return <DisclaimerModal isOpen={!accepted} onAccepted={() => setAccepted(true)} />;
}

// NEU: Der "TÃ¼rsteher" (PrÃ¼ft, ob der Nutzer eingeloggt ist)
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  if (!user) {
    // Nicht eingeloggt? Ab zum Login!
    return <Navigate to="/login" replace />;
  }
  return children;
};

// NEU: Zuweisung zur richtigen Chat-Komponente
const ChatRoute = () => {
  return <Navigate to="/atemchat" replace />;
};

function ReferralCapture() {
  const location = useLocation();
  React.useEffect(() => {
    const params = new URLSearchParams(location.search);
    const refCode = params.get('ref');
    if (refCode) {
      sessionStorage.setItem('referral_code', refCode);
    }
  }, [location]);
  return null;
}

const AudiobookPage = lazyPage(() => import('./pages/AudiobookPage'));
const AudiobooksHub = lazyPage(() => import('./pages/AudiobooksHub'));
const RauhnaechtePreviewPage = lazyPage(() => import('./pages/RauhnaechtePreviewPage'));
const AdventskalenderPage = lazyPage(() => import('./pages/AdventskalenderPage'));
const MeditationLanding = lazyPage(() => import('./pages/MeditationLanding'));
const HypnosisLanding = lazyPage(() => import('./pages/HypnosisLanding'));
const SoundSamplesLanding = lazyPage(() => import('./pages/SoundSamplesLanding'));
const AudioSessionPage = lazyPage(() => import('./pages/AudioSessionPage'));
const PricingPackages = lazyPage(() => import('./pages/PricingPackages'));
const Community = lazyPage(() => import('./pages/Community'));
const AboutUs = lazyPage(() => import('./pages/AboutUs'));
import { ErrorBoundary } from './components/ErrorBoundary';

const routeElements = (
  <>
                  {/* Dein normales Haus mit dem Standard-MenÃ¼ (Layout) */}
                  <Route path="/" element={<Layout />}>
                  <Route index element={<Home />} />
                  <Route path="start" element={<Home />} />
                  <Route path="dashboard" element={<Dashboard />} />
                  <Route path="mein-bereich" element={<Dashboard />} />
                  <Route path="exercises" element={<Exercises />} />
                  <Route path="exercises/:id" element={<ExerciseDetail />} />
                  <Route path="recipes" element={<Recipes />} />
                  <Route path="learn" element={<Learn />} />
                  <Route path="evening" element={<Evening />} />
                  <Route path="morning" element={<Morning />} />
                  <Route path="morgenritual" element={<Morning />} />
                  <Route path="settings" element={<Settings />} />
                  <Route path="chat" element={<ChatRoute />} />
                  <Route path="login" element={<Login />} />
                  <Route path="forgot-password" element={<ForgotPassword />} />
                  <Route path="reset-password" element={<ResetPassword />} />
                  <Route path="update-password" element={<UpdatePassword />} />
                  <Route path="newsletter-confirmation" element={<NewsletterConfirmation />} />
                  <Route path="newsletter-bestaetigung" element={<NewsletterConfirmation />} />
                  <Route path="newsletter-bestaetigt" element={<NewsletterConfirmation />} />
                  <Route path="confirm-newsletter" element={<NewsletterConfirmation />} />
                  <Route path="online-widerruf" element={<OnlineWiderruf />} />
                  <Route path="register" element={<Register />} />
                  <Route path="faq" element={<FAQ />} />
                  <Route path="haeufige-fragen" element={<FAQ />} />
                  <Route path="fragen" element={<FAQ />} />
                  <Route path="app" element={<AppDownload />} />
                  <Route path="android-app" element={<AppDownload />} />
                  <Route path="playstore" element={<AppDownload />} />
                  <Route path="contact" element={<Contact />} />
                  <Route path="datenschutz" element={<Datenschutz />} />
                  <Route path="konto-loeschen" element={<DataDeletion />} />
                  <Route path="impressum" element={<Impressum />} />
                  <Route path="agb" element={<AGB />} />
                  <Route path="rechtliches" element={<Rechtliches />} />
                  <Route path="premium" element={<ShopRedirect />} />
                  <Route path="ruhe-shop" element={<Premium />} />
                  <Route path="shop" element={<ShopRedirect />} />
                  <Route path="premium-dashboard" element={<ShopRedirect />} />
                  
                  {/* Über uns und Vision */}
                  <Route path="ueber-uns" element={<AboutUs />} />
                  <Route path="about" element={<AboutUs />} />
                  <Route path="team" element={<AboutUs />} />
                  <Route path="kontakt" element={<Contact />} />

                  {/* Audio-Sessions und Detailseiten */}
                  <Route path="audio/:id" element={<AudioSessionPage />} />
                  <Route path="selbsthypnose/:id" element={<AudioSessionPage />} />
                  <Route path="meditation/:id" element={<AudioSessionPage />} />

                  {/* Pakete, Preise und Community */}
                  <Route path="pakete" element={<PricingPackages />} />
                  <Route path="preise" element={<PricingPackages />} />
                  <Route path="vorteile" element={<PricingPackages />} />
                  <Route path="angebote" element={<PricingPackages />} />
                  <Route path="community" element={<Community />} />
                  <Route path="gemeinschaft" element={<Community />} />

                  {/* Deutsche Sprach- und Themenaliase */}
                  <Route path="uebungen" element={<Exercises />} />
                  <Route path="uebungen/:id" element={<ExerciseDetail />} />
                  <Route path="atemuebungen" element={<Exercises />} />
                  <Route path="rezepte" element={<Recipes />} />
                  <Route path="rezepte/:id" element={<RecipeDetail />} />
                  <Route path="wissen" element={<Learn />} />
                  <Route path="morgen" element={<Morning />} />
                  <Route path="abend" element={<Evening />} />
                  <Route path="abendritual" element={<Evening />} />
                  <Route path="einstellungen" element={<Settings />} />
                  <Route path="profil" element={<Settings />} />
                  <Route path="anmelden" element={<Login />} />
                  <Route path="einloggen" element={<Login />} />
                  <Route path="registrieren" element={<Register />} />
                  <Route path="passwort-vergessen" element={<ForgotPassword />} />
                  <Route path="passwort-zuruecksetzen" element={<ResetPassword />} />
                  <Route path="meditationen" element={<MeditationLanding />} />

                  <Route path="hoerbuch" element={<AudiobookPage />} />
                  <Route path="hoerbuch/:id" element={<AudiobookPage />} />
                  <Route path="hoerbuecher" element={<AudiobooksHub />} />
                  <Route path="rauhnaechte" element={<Navigate to="/hoerbuch/rauhnaechte" replace />} />
                  <Route path="raunaechte" element={<Navigate to="/hoerbuch/rauhnaechte" replace />} />
                  <Route path="yggdrasil" element={<Navigate to="/hoerbuch/rauhnaechte" replace />} />
                  <Route path="rauhnaechte-vorschau" element={<RauhnaechtePreviewPage />} />
                  <Route path="rauhnaechte-themen" element={<RauhnaechtePreviewPage />} />
                  <Route path="adventskalender" element={<AdventskalenderPage />} />
                  <Route path="weihnachtskalender" element={<AdventskalenderPage />} />
                  <Route path="advent" element={<AdventskalenderPage />} />
                  <Route path="audiobooks" element={<AudiobooksHub />} />
                  <Route path="meditation" element={<MeditationLanding />} />
                  <Route path="gefuehrte-meditation" element={<MeditationLanding />} />
                  <Route path="selbsthypnose" element={<HypnosisLanding />} />
                  <Route path="hypnose" element={<HypnosisLanding />} />
                  <Route path="klangproben" element={<SoundSamplesLanding />} />
                  <Route path="hoerproben" element={<SoundSamplesLanding />} />
                  <Route path="rueckgaberichtlinie" element={<Rueckgaberichtlinie />} />
                  <Route path="versand" element={<Versand />} />
                  <Route path="lieferung" element={<Versand />} />
                  <Route path="versandinformationen" element={<Versand />} />
                  <Route path="widerruf" element={<OnlineWiderruf />} />
                  <Route path="danke" element={<Danke />} />
                  <Route path="recipe/:id" element={<RecipeDetail />} />
                  <Route path="blog" element={<Blog />} />
                  <Route path="blog/new" element={<BlogEditor />} />
                  <Route path="blog/schreiben" element={<BlogEditor />} />
                  <Route path="blog/:slug" element={<BlogPostDetail />} />
                  <Route path="admin" element={<AdminUnlock />} />
                  <Route path="admin/freischalten" element={<AdminUnlock />} />
                  <Route path="admin-freischalten" element={<AdminUnlock />} />
                </Route>

                {/* NEU: Dein vollflÃ¤chiger Premium-Raum (Ohne Standard-MenÃ¼) */}
                <Route 
                  path="/atemchat" 
                  element={<AtemChat />} 
                />
                <Route 
                  path="/auth/callback" 
                  element={<AuthCallback />} 
                />

                <Route path="*" element={<NotFound />} />

  </>
);

// Holt vor dem ersten Rendern den Programmteil der aufgerufenen Seite,
// damit der vorgerenderte Inhalt ohne Zwischenzustand übernommen wird.
export function preloadRoute(pathname: string): Promise<unknown> {
  const matches = matchRoutes(createRoutesFromElements(routeElements), pathname) || [];
  return Promise.all(
    matches.map((m) => {
      const type = (m.route.element as any)?.type;
      return typeof type?.preload === 'function' ? type.preload() : null;
    }),
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
          <LanguageProvider>
            <BrowserRouter>
              <ScrollToTop />
              <ReferralCapture />
              <TransactionErrorOverlay />
              <CookieBanner />
              <ErrorBoundary>
                <React.Suspense fallback={<div className="min-h-screen" />}>
                  <Routes>{routeElements}</Routes>
                </React.Suspense>
              </ErrorBoundary>
            </BrowserRouter>
          </LanguageProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
