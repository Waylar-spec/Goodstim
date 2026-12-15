import type { Metadata } from "next";
import { Inter, Montserrat, Space_Grotesk } from "next/font/google";
import "./globals.css";
import Providers from "./components/Providers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-montserrat",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-logo",
});

export const metadata: Metadata = {
  title: {
    default: "GoodStim — Stymulator Nerwu Błędnego | Technologia VNS",
    template: "%s | GoodStim",
  },
  description:
    "GoodStim to zaawansowany stymulator nerwu błędnego, który pomaga przywrócić równowagę układowi nerwowemu w 4-minutowych sesjach.",
  metadataBase: new URL("https://goodstim.pl"),
  openGraph: {
    siteName: "GoodStim",
    locale: "pl_PL",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
};

// GA4 Measurement ID — ustaw w Vercel env: NEXT_PUBLIC_GA4_ID=G-XXXXXXXXXX
const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID;
// Meta Pixel ID — ustaw w Vercel env: NEXT_PUBLIC_META_PIXEL_ID=XXXXXXXXXXXXXXX
const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pl" className={`${inter.variable} ${montserrat.variable} ${spaceGrotesk.variable}`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block"
        />
        {/* Google Analytics 4 */}
        {GA4_ID && (
          <>
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`} />
            <script
              dangerouslySetInnerHTML={{
                // Consent Mode v2: domyślnie wszystko „denied” (GA wysyła wtedy tylko pingi bez cookies,
                // z których Google modeluje konwersje). Zgoda z bannera → CookieBanner robi „update”.
                // Powracający użytkownik z zapisaną zgodą dostaje „granted” od razu, przed config.
                __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}var c=null;try{c=localStorage.getItem('gs_cookie_consent')}catch(e){}var g=c==='all'?'granted':'denied';gtag('consent','default',{ad_storage:g,ad_user_data:g,ad_personalization:g,analytics_storage:g,functionality_storage:'granted',security_storage:'granted',wait_for_update:500});gtag('js',new Date());gtag('config','${GA4_ID}');`,
              }}
            />
          </>
        )}
        {/* Meta Pixel */}
        {META_PIXEL_ID && (
          <script
            dangerouslySetInnerHTML={{
              __html: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');var c=null;try{c=localStorage.getItem('gs_cookie_consent')}catch(e){}if(c!=='all')fbq('consent','revoke');fbq('init','${META_PIXEL_ID}');fbq('track','PageView');`,
            }}
          />
        )}
      </head>
      <body className="font-sans"><Providers>{children}</Providers></body>
    </html>
  );
}
