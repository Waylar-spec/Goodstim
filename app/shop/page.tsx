import type { Metadata } from "next";
import ShopClient from "../components/ShopClient";
import { REVIEWS, AGGREGATE_RATING } from "../lib/reviews";
import { PRODUCTS, SHIPPING_FEE, formatPrice } from "../lib/products";

const MAIN_PRODUCT = PRODUCTS.find((p) => p.id === "vns-one")!;
const PRICE_PLN = MAIN_PRODUCT.price;

export const metadata: Metadata = {
  title: `Kup GoodStim VNS One — Stymulator Nerwu Błędnego · ${PRICE_PLN} PLN`,
  description: `GoodStim VNS One to stymulator nerwu błędnego zakładany na kark. 4 tryby, 4-minutowe sesje, pilot w zestawie. Wysyłka ${formatPrice(SHIPPING_FEE)}, 14 dni gwarancji zwrotu. Sprawdź cenę.`,
  keywords: [
    "stymulator nerwu błędnego cena",
    "kup urządzenie VNS",
    "goodstim VNS one",
    "stymulacja nerwu błędnego sklep",
    "tVNS urządzenie",
  ],
  openGraph: {
    title: "GoodStim VNS One — Stymulator Nerwu Błędnego",
    description: `Stymulator nerwu błędnego zakładany na kark. 4 tryby, 4-minutowe sesje, pilot w zestawie. Od ${PRICE_PLN} PLN.`,
    type: "website",
    locale: "pl_PL",
    siteName: "GoodStim",
  },
  twitter: {
    card: "summary_large_image",
    title: "GoodStim VNS One — Stymulator Nerwu Błędnego",
    description: `Stymulator nerwu błędnego. 4 tryby, pilot w zestawie. Od ${PRICE_PLN} PLN.`,
  },
};

const productJsonLd = {
  "@context": "https://schema.org/",
  "@type": "Product",
  name: "GoodStim VNS One — Stymulator Nerwu Błędnego",
  description:
    "Profesjonalny stymulator nerwu błędnego (tVNS) do użytku domowego. 4 tryby, regulowana intensywność, 4-minutowe sesje, pilot w zestawie, materiał hipoalergiczny.",
  image: "https://goodstim.pl/produkt-referencje/01-boczny-kat.webp",
  brand: { "@type": "Brand", name: "GoodStim" },
  sku: "GS-VNS-ONE-001",
  category: "Urządzenia wellness / stymulacja nerwu błędnego",
  offers: {
    "@type": "Offer",
    priceCurrency: "PLN",
    price: String(PRICE_PLN),
    availability: "https://schema.org/InStock",
    itemCondition: "https://schema.org/NewCondition",
    seller: { "@type": "Organization", name: "GoodStim" },
    shippingDetails: {
      "@type": "OfferShippingDetails",
      shippingRate: { "@type": "MonetaryAmount", value: String(SHIPPING_FEE), currency: "PLN" },
      deliveryTime: {
        "@type": "ShippingDeliveryTime",
        handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "d" },
        transitTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 2, unitCode: "d" },
      },
      shippingDestination: { "@type": "DefinedRegion", addressCountry: "PL" },
    },
  },
  aggregateRating: {
    "@type": "AggregateRating",
    ratingValue: AGGREGATE_RATING.score.toFixed(1),
    reviewCount: String(AGGREGATE_RATING.count),
    bestRating: "5",
    worstRating: "1",
  },
  review: REVIEWS.map((r) => ({
    "@type": "Review",
    reviewRating: { "@type": "Rating", ratingValue: String(r.rating), bestRating: "5" },
    author: { "@type": "Person", name: r.name },
    reviewBody: r.text,
  })),
};

export default function ShopPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <ShopClient />
    </>
  );
}
