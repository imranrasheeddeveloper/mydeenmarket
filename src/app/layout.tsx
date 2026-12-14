import type { Metadata, Viewport } from "next";
import { Suspense, lazy } from "react";
import { Inter, Playfair_Display } from "next/font/google";
import dynamic from "next/dynamic";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AuthProvider from "@/components/AuthProvider";
import { CurrencyProvider } from "@/components/CurrencyProvider";
import TrackingPageView from "@/components/TrackingPageView";
import { siteConfig } from "@/lib/data-types";

const CartDrawer = dynamic(() => import("@/components/CartDrawer"));
const WhatsAppButton = dynamic(() => import("@/components/WhatsAppButton"));
import { getCategories } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { generateOrganizationSchema, generateWebSiteSchema, generateSiteNavigationSchema } from "@/lib/seo";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  applicationName: siteConfig.name,
  referrer: "origin-when-cross-origin",
  category: "ecommerce",
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [
    // Primary keywords
    "Islamic books online Pakistan",
    "buy Quran online",
    "Hadith books",
    "Seerah books",
    "Islamic bookstore Pakistan",
    "MyDeenMarket",
    // Product keywords
    "Abaya online Pakistan",
    "Tasbih buy online",
    "Janamaz prayer mat",
    "Zamzam water Pakistan",
    "Talbina powder",
    "Ihram for Hajj Umrah",
    "Islamic fragrances",
    "Attar perfume",
    "Oud soap",
    "Miswak",
    "Islamic dates Ajwa",
    "prayer beads",
    // Category keywords
    "Fiqh books",
    "Tafseer Quran",
    "kids Islamic books",
    "Urdu Islamic books",
    "Arabic books Pakistan",
    "Islamic gifts",
    "Hajj Umrah essentials",
    "Prophetic medicine Tib e Nabvi",
    // Long-tail keywords
    "buy Islamic products online Pakistan",
    "best Islamic bookstore Lahore",
    "authentic Islamic books free delivery",
    "online Islamic store cash on delivery",
    "Quran with Urdu translation buy online",
    "Sahih Bukhari buy Pakistan",
    "Islamic gifts for Ramadan Eid",
    "prayer mat buy online Pakistan",
    "Zamzam water delivery Pakistan",
    "Abaya collection Pakistan",
    "Tasbih counter digital",
    "Ihram cloth for men women",
    "halal fragrances Pakistan",
  ],
  authors: [{ name: siteConfig.name, url: siteConfig.url }],
  creator: siteConfig.name,
  publisher: siteConfig.name,
  formatDetection: {
    email: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: siteConfig.title,
    description: siteConfig.description,
    images: [
      {
        url: `${siteConfig.url}/og-image.jpg`,
        width: 1200,
        height: 630,
        alt: siteConfig.name,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title,
    description: siteConfig.description,
    images: [`${siteConfig.url}/og-image.jpg`],
    creator: "@mydeenmarket",
  },
  manifest: "/manifest.webmanifest",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large" as const,
      "max-snippet": -1,
    },
  },
  verification: {
    google: "3OqK0shr18RFCMcJ2Qaa8KfFyL7Dt5FKy4CyRIPh7lk",
  },
  alternates: {
    canonical: siteConfig.url,
    languages: {
      en: siteConfig.url,
      "x-default": siteConfig.url,
    },
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
  ],
};

// Static pages are built without a database, so refresh them at runtime to pick
// up the header categories, WhatsApp number and tracking settings.
export const revalidate = 3600;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const skipDbDuringBuild = process.env.SKIP_DB_DURING_BUILD === "1";

  const [categories, config] = skipDbDuringBuild
    ? [[], null]
    : await Promise.all([
        getCategories(),
        prisma.siteConfig.findFirst({
          select: {
            whatsappNumber: true,
            enableMetaTracking: true,
            metaPixelId: true,
            enableGoogleTracking: true,
            ga4Id: true,
            googleAdsConversionId: true,
            googleAdsLabel: true,
          },
        }),
      ]);
  const whatsappNumber = config?.whatsappNumber || "+923035036392";
  const enableMetaTracking = Boolean(config?.enableMetaTracking && config.metaPixelId);
  const enableGoogleTracking = Boolean(
    config?.enableGoogleTracking && (config.ga4Id || config.googleAdsConversionId)
  );
  const ga4Id = config?.ga4Id || "";
  const googleAdsConversionId = config?.googleAdsConversionId || "";
  const googleAdsLabel = config?.googleAdsLabel || "";
  const gtagLoadId = ga4Id || googleAdsConversionId;

  const normalizedAdsId = googleAdsConversionId
    ? (googleAdsConversionId.startsWith("AW-") ? googleAdsConversionId : `AW-${googleAdsConversionId}`)
    : "";
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable} h-full`}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: `
          /* Critical above-the-fold CSS */
          html, body { margin: 0; padding: 0; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif; background: #fafafa; color: #0f172a; }
          * { box-sizing: border-box; }
          img { max-width: 100%; display: block; }
          /* Header critical styles */
          header { background: white; border-bottom: 1px solid #e2e8f0; position: sticky; top: 0; z-index: 50; }
          /* Hero critical styles */
          section[aria-label="Featured promotions"] { background: black; overflow: hidden; position: relative; }
        ` }} />
        <link rel="dns-prefetch" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preload" href="https://fonts.gstatic.com/s/inter/v13/UcC73FwrK3iLm4lsHyVIjQ.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="https://fonts.gstatic.com/s/playfairdisplay/v30/nuFvD-vgj4veuGiw5wpj6wEAw_zeMQkBWc0rffuPM9MxNmZrUltC.0.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/uploads/hero/hero-1.webp" as="image" type="image/webp" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(generateOrganizationSchema()),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(generateWebSiteSchema()),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(generateSiteNavigationSchema()),
          }}
        />
        {enableMetaTracking ? (
          <script
            dangerouslySetInnerHTML={{
              __html: `
                !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
                n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
                t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}
                (window, document,'script','https://connect.facebook.net/en_US/fbevents.js');
                fbq('init', '${config?.metaPixelId}');
                fbq('track', 'PageView');
              `,
            }}
          />
        ) : null}

        {enableGoogleTracking && gtagLoadId ? (
          <>
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${gtagLoadId}`} />
            <script
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  window.gtag = function(){window.dataLayer.push(arguments);};
                  window.__mdmTracking = {
                    googleAdsConversionId: '${googleAdsConversionId || ""}',
                    googleAdsLabel: '${googleAdsLabel || ""}',
                  };
                  gtag('js', new Date());
                  ${ga4Id ? `gtag('config', '${ga4Id}');` : ""}
                  ${normalizedAdsId ? `gtag('config', '${normalizedAdsId}');` : ""}
                `,
              }}
            />
          </>
        ) : null}
      </head>
      <body className="min-h-full flex flex-col antialiased">
        <AuthProvider>
          <CurrencyProvider>
            <Suspense fallback={null}>
              <TrackingPageView />
            </Suspense>
            <a href="#main-content" className="skip-link">
              Skip to content
            </a>
            <Header categories={categories} />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <Footer />
            <CartDrawer />
            <WhatsAppButton number={whatsappNumber} />
          </CurrencyProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
