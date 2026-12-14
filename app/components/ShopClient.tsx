"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import Navbar from "./Navbar";
import Footer from "./Footer";
import Icon from "./Icon";
import ProductScroll from "./ProductScroll";
import OmnibusNote from "./OmnibusNote";
import { useCart } from "../lib/cart";
import { PRODUCTS, getAccessories, formatPrice } from "../lib/products";
import toast from "react-hot-toast";
import { trackViewItem, trackAddToCart } from "../lib/analytics";
import { REVIEWS, computeAggregate, initials } from "../lib/reviews";

const MAIN_PRODUCT = PRODUCTS.find((p) => p.id === "vns-one")!;

// Prawdziwe zdjęcia urządzenia + jedno ujęcie na szyi.
const GALLERY = [
  { src: "/produkt-referencje/01-boczny-kat.webp", alt: "GoodStim VNS One z boku — przyciski M i zasilania" },
  { src: "/lifestyle/hero-sofa-pion.webp", alt: "GoodStim VNS One założony na kark" },
  { src: "/produkt-referencje/03-otwarta-przod.webp", alt: "GoodStim VNS One od przodu — cztery stalowe elektrody" },
  { src: "/produkt-referencje/02-detal-elektrody.webp", alt: "Zbliżenie na elektrody GoodStim VNS One" },
];

// TYMCZASOWE — włączyć z powrotem (SHIPPING_DELAY_NOTICE = true) i ustawić tekst,
// gdyby wysyłki znów się wydłużyły (np. duża liczba zamówień).
const SHIPPING_DELAY_NOTICE = false;
const SHIPPING_DELAY_TEXT = "";

type DisplayReview = {
  name: string;
  location?: string;
  text: string;
  date: string;
  rating: number;
  verified: boolean;
};

type ApiReview = { reviewer_name: string; rating: number; review_text: string; submitted_at: string };

function formatMonthYear(iso: string) {
  const formatted = new Intl.DateTimeFormat("pl-PL", { month: "long", year: "numeric" }).format(new Date(iso));
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function Stars({ rating }: { rating: number }) {
  const full = Math.floor(rating);
  const hasHalf = rating - full >= 0.5;
  return (
    <div className="flex text-vibrant-teal">
      {Array.from({ length: 5 }).map((_, i) => {
        if (i < full) return <Icon key={i} name="star" fill />;
        if (i === full && hasHalf) return <Icon key={i} name="star_half" fill />;
        return <Icon key={i} name="star" className="text-outline-variant/30" />;
      })}
    </div>
  );
}

export default function ShopClient() {
  const [activeThumb, setActiveThumb] = useState(0);
  const { addToCart, openCart } = useCart();
  const accessories = getAccessories();
  const buyBtnRef = useRef<HTMLButtonElement>(null);
  const [stickyVisible, setStickyVisible] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewName, setReviewName] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [realReviews, setRealReviews] = useState<DisplayReview[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setStickyVisible(!entry.isIntersecting),
      { threshold: 0 }
    );
    if (buyBtnRef.current) observer.observe(buyBtnRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    trackViewItem({ id: MAIN_PRODUCT.id, name: MAIN_PRODUCT.name, price: MAIN_PRODUCT.price });
  }, []);

  useEffect(() => {
    fetch("/api/reviews")
      .then((r) => r.json())
      .then((data: { reviews: ApiReview[] }) => {
        setRealReviews(
          (data.reviews ?? []).map((r) => ({
            name: r.reviewer_name,
            text: r.review_text,
            date: formatMonthYear(r.submitted_at),
            rating: r.rating,
            verified: true,
          }))
        );
      })
      .catch(() => setRealReviews([]));
  }, []);

  const allReviews: DisplayReview[] = [
    ...realReviews,
    ...REVIEWS.map((r) => ({ ...r, verified: false })),
  ];
  const aggregate = computeAggregate(allReviews.map((r) => r.rating));

  useEffect(() => {
    if (reviewModalOpen) return;
    const timer = setInterval(() => setActiveSlide((s) => (s + 1) % allReviews.length), 5000);
    return () => clearInterval(timer);
  }, [reviewModalOpen, allReviews.length]);

  const handleAdd = (productId: string) => {
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product) return;
    addToCart(product);
    trackAddToCart({ id: product.id, name: product.name, price: product.price });
    openCart();
    toast.success(`${product.name} dodano do koszyka!`, {
      icon: "🛒",
    });
    if (SHIPPING_DELAY_NOTICE) {
      toast(SHIPPING_DELAY_TEXT, { icon: "🚚", duration: 6000 });
    }
  };

  return (
    <div className="min-h-screen bg-surface text-on-background font-sans selection:bg-vibrant-teal selection:text-white">
      <Navbar />

      <main className="pt-32 pb-24">
        <div className="max-w-[1280px] mx-auto px-6 md:px-16">

          {/* PRODUCT HERO */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
            {/* Gallery */}
            <div className="lg:col-span-7 space-y-6">
              <div className="aspect-[5/4] sm:aspect-square bg-[#F3EEE6] rounded-[24px] overflow-hidden border border-soft-mint relative group">
                <Image
                  src={GALLERY[activeThumb].src}
                  alt={GALLERY[activeThumb].alt}
                  fill
                  sizes="(max-width: 1024px) 90vw, 700px"
                  priority
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </div>
              <div className="grid grid-cols-4 gap-4">
                {GALLERY.map((img, i) => (
                  <button
                    key={img.src}
                    onClick={() => setActiveThumb(i)}
                    aria-label={`Pokaż zdjęcie: ${img.alt}`}
                    className={`relative aspect-square rounded-xl overflow-hidden bg-[#F3EEE6] transition-all ${activeThumb === i ? "border-2 border-secondary" : "border border-outline-variant/30 hover:border-secondary"}`}
                  >
                    <Image src={img.src} alt="" fill sizes="120px" className="object-cover" />
                  </button>
                ))}
              </div>
            </div>

            {/* Purchase card */}
            <div className="lg:col-span-5 space-y-10 lg:sticky lg:top-32">
              <div className="space-y-4">
                <span className="px-3 py-1 bg-soft-mint text-secondary text-xs font-semibold tracking-wide rounded-full">Stymulator nerwu błędnego (tVNS)</span>
                <h1 className="font-montserrat text-[32px] leading-[40px] font-semibold tracking-[-0.01em] text-primary">GoodStim VNS One</h1>
                <p className="text-lg leading-7 text-on-surface-variant">Zakładasz na kark, włączasz i odpoczywasz. 4 tryby, 4-minutowa sesja, pilot w zestawie.</p>
                <div className="flex items-center gap-2">
                  <Stars rating={aggregate.score} />
                  <span className="text-sm text-on-surface-variant">{aggregate.score.toFixed(1)} ({aggregate.count} opinii)</span>
                </div>
              </div>

              <div className="p-6 bg-surface-container-lowest border border-outline-variant/20 rounded-[24px] shadow-sm space-y-6">
                <div className="flex items-baseline gap-2">
                  <span className="font-montserrat text-[48px] leading-[56px] font-bold text-tech-blue">{formatPrice(MAIN_PRODUCT.price)}</span>
                </div>
                <p className="text-xs font-semibold text-secondary -mt-4">Podobne stymulatory nerwu błędnego na rynku kosztują nawet 2× więcej</p>
                <div className="space-y-4">
                  <button
                    ref={buyBtnRef}
                    onClick={() => handleAdd(MAIN_PRODUCT.id)}
                    className="w-full py-5 rounded-full font-semibold text-sm tracking-wide transition-all text-center btn-press flex items-center justify-center gap-2 bg-tech-blue hover:bg-primary text-white"
                  >
                    <Icon name="add_shopping_cart" className="text-[20px]" />
                    Dodaj do koszyka
                  </button>
                  <p className="text-center text-xs text-on-surface-variant flex items-center justify-center gap-2">
                    <Icon name="local_shipping" className="text-[16px]" />
                    Wysyłka 20 zł · 14-dniowa gwarancja zwrotu
                  </p>
                  {SHIPPING_DELAY_NOTICE && (
                    <p className="text-center text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-center justify-center gap-2">
                      <Icon name="schedule" className="text-[16px]" />
                      {SHIPPING_DELAY_TEXT}
                    </p>
                  )}
                  <OmnibusNote product={MAIN_PRODUCT} className="text-center" />
                </div>
                <div className="pt-6 border-t border-outline-variant/20 grid grid-cols-2 gap-4">
                  {[
                    { icon: "battery_charging_full", label: "Bateria 500 mAh" },
                    { icon: "settings_remote", label: "Pilot w zestawie" },
                    { icon: "verified", label: "2 lata rękojmi" },
                    { icon: "workspace_premium", label: "Certyfikat CE / FCC" },
                  ].map((f) => (
                    <div key={f.label} className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-soft-mint flex items-center justify-center">
                        <Icon name={f.icon} className="text-secondary" />
                      </div>
                      <span className="text-xs font-semibold">{f.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-montserrat text-xl font-semibold text-primary">Kluczowe Parametry</h3>
                {[
                  { label: "Sesja", value: "4 minuty, wyłącza się sama" },
                  { label: "Tryby", value: "Relaksacja, Sen, Skupienie, Regeneracja" },
                  { label: "Sterowanie", value: "Pilot w zestawie + przycisk M" },
                  { label: "Ładowanie", value: "USB, ok. 1 godziny" },
                  { label: "Materiał", value: "Hipoalergiczny silikon, przyjazny dla skóry" },
                ].map((row) => (
                  <div key={row.label} className="flex justify-between py-3 border-b border-outline-variant/10">
                    <span className="text-base text-on-surface-variant">{row.label}</span>
                    <span className="text-sm font-semibold text-right max-w-[180px]">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>

        <div className="mt-24">
          <ProductScroll />
        </div>

        <div className="max-w-[1280px] mx-auto px-6 md:px-16">
          {/* BOX CONTENTS */}
          <section className="mt-40 space-y-12">
            <div className="text-center space-y-4">
              <h2 className="font-montserrat text-[32px] leading-[40px] font-semibold tracking-[-0.01em] text-primary">Co znajdziesz w pudełku</h2>
              <p className="text-lg leading-7 text-on-surface-variant max-w-2xl mx-auto">Wszystko, czego potrzebujesz do pierwszej sesji — od razu po rozpakowaniu.</p>
            </div>
            <div className="grid lg:grid-cols-2 gap-8 items-center">
              <div className="relative aspect-[4/3] rounded-[32px] overflow-hidden bg-[#F3EEE6]">
                <Image
                  src="/lifestyle/w-pudelku.webp"
                  alt="Zestaw GoodStim VNS One w pudełku: urządzenie i akcesoria"
                  fill
                  sizes="(max-width: 1024px) 90vw, 600px"
                  className="object-cover"
                />
              </div>
              <ul className="grid sm:grid-cols-2 gap-4">
                {[
                  { icon: "settings_input_antenna", title: "GoodStim VNS One", desc: "Urządzenie z 4 trybami i regulowaną intensywnością. Sesja trwa 4 minuty." },
                  { icon: "settings_remote", title: "Pilot", desc: "Zmiana trybu i intensywności bez sięgania do karku." },
                  { icon: "charging_station", title: "Stacja ładująca", desc: "Ładowanie przez USB, pełna bateria w ok. godzinę." },
                  { icon: "water_drop", title: "Żel przewodzący", desc: "Buteleczka na start — wystarczy na pierwsze sesje." },
                ].map((item, i) => (
                  <li key={item.title} className={`p-6 rounded-[24px] ${i === 0 ? "bg-tech-blue text-white" : "bg-surface-container-low border border-outline-variant/20"}`}>
                    <Icon name={item.icon} className={`text-3xl ${i === 0 ? "text-vibrant-teal" : "text-secondary"}`} />
                    <h3 className="font-montserrat text-lg font-semibold mt-3 mb-1">{item.title}</h3>
                    <p className={`text-sm ${i === 0 ? "text-white/70" : "text-on-surface-variant"}`}>{item.desc}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* EFEKTY (opisy użytkowników) */}
          <section className="mt-40 bg-white rounded-[40px] p-12 border border-outline-variant/20 shadow-xl overflow-hidden">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <div className="space-y-8">
                <div className="space-y-4">
                  <h2 className="font-montserrat text-[32px] leading-[40px] font-semibold tracking-[-0.01em] text-primary">Co mówią użytkownicy?</h2>
                  <p className="text-lg leading-7 text-on-surface-variant">Użytkownicy zgłaszają większe poczucie spokoju, łatwiejsze zasypianie i lepszą jakość snu po regularnym stosowaniu GoodStim.</p>
                </div>
                <div className="space-y-6">
                  {[
                    { icon: "self_improvement", title: "Spokój i wyciszenie", sub: "Użytkownicy zgłaszają szybsze przejście w stan relaksu po sesjach" },
                    { icon: "bedtime", title: "Jakość snu", sub: "Użytkownicy zgłaszają łatwiejsze zasypianie i bardziej wypoczęte poranki" },
                  ].map((item) => (
                    <div key={item.title} className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-vibrant-teal/10 flex items-center justify-center text-vibrant-teal flex-shrink-0">
                        <Icon name={item.icon} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-tech-blue">{item.title}</p>
                        <p className="text-xs text-on-surface-variant">{item.sub}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-on-surface-variant/60 leading-relaxed">
                  Opisy oparte na doświadczeniach użytkowników. GoodStim nie jest wyrobem medycznym i nie zastępuje porady lekarskiej.
                </p>
              </div>
              <div className="relative aspect-[4/5] lg:aspect-[4/3] rounded-3xl overflow-hidden">
                <Image
                  src="/lifestyle/wieczor.webp"
                  alt="Wieczorna sesja z GoodStim VNS One przy czytaniu książki"
                  fill
                  sizes="(max-width: 1024px) 90vw, 560px"
                  className="object-cover object-[50%_30%]"
                />
              </div>
            </div>
          </section>

          {/* ACCESSORIES */}
          <section className="mt-40 space-y-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-3">
                <span className="inline-block px-3 py-1 bg-soft-mint text-secondary text-xs font-semibold tracking-widest rounded-full uppercase">Akcesoria</span>
                <h2 className="font-montserrat text-[28px] leading-[36px] font-semibold text-primary">
                  Uzupełnij zestaw
                </h2>
              </div>
              <p className="text-on-surface-variant text-sm max-w-sm">Żel i elektrody zapasowe kompatybilne wyłącznie z GoodStim VNS One.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {accessories.map((acc) => (
                <div key={acc.id} className={`bg-white rounded-[24px] border border-outline-variant/20 shadow-sm overflow-hidden flex flex-col transition-shadow ${acc.comingSoon ? "opacity-70" : "hover:shadow-md"}`}>
                  <div className="aspect-square bg-surface-container-low overflow-hidden relative">
                    <Image src={acc.image} alt={acc.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className={`object-cover ${acc.comingSoon ? "grayscale" : ""}`} />
                    {acc.comingSoon ? (
                      <span className="absolute top-4 left-4 px-2.5 py-1 bg-on-surface-variant/80 text-white text-[10px] font-bold uppercase tracking-wider rounded-full backdrop-blur-sm">
                        Wkrótce
                      </span>
                    ) : acc.badge ? (
                      <span className="absolute top-4 left-4 px-2.5 py-1 bg-vibrant-teal text-tech-blue text-[10px] font-bold uppercase tracking-wider rounded-full">
                        {acc.badge}
                      </span>
                    ) : null}
                  </div>
                  <div className="p-6 flex flex-col gap-3 flex-1">
                    <div>
                      <h3 className="font-montserrat text-base font-semibold text-primary">{acc.name}</h3>
                      <p className="text-xs text-on-surface-variant mt-0.5">{acc.subtitle}</p>
                    </div>
                    <p className="text-xs text-on-surface-variant leading-relaxed flex-1">{acc.description}</p>
                    <div className="flex items-center justify-between pt-2">
                      <span className={`font-montserrat text-xl font-bold ${acc.comingSoon ? "text-on-surface-variant/50" : "text-tech-blue"}`}>{formatPrice(acc.price)}</span>
                      {acc.comingSoon ? (
                        <span className="px-5 py-2.5 bg-surface-container text-on-surface-variant text-xs font-semibold rounded-full flex items-center gap-1.5 cursor-default">
                          <Icon name="schedule" className="text-[16px]" />
                          Wkrótce dostępne
                        </span>
                      ) : (
                        <button
                          onClick={() => handleAdd(acc.id)}
                          className="px-5 py-2.5 bg-tech-blue text-white text-xs font-semibold rounded-full hover:bg-primary transition-colors flex items-center gap-1.5"
                        >
                          <Icon name="add" className="text-[16px]" />
                          Dodaj
                        </button>
                      )}
                    </div>
                    <OmnibusNote product={acc} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* REVIEWS */}
          <section id="reviews" className="mt-40 space-y-12">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
              <div className="space-y-4">
                <h2 className="font-montserrat text-[32px] leading-[40px] font-semibold tracking-[-0.01em] text-primary">Głosy naszej społeczności</h2>
                <div className="flex items-center gap-6">
                  <span className="font-montserrat text-[48px] leading-[56px] font-bold text-tech-blue">{aggregate.score.toFixed(1)}</span>
                  <div className="space-y-1">
                    <Stars rating={aggregate.score} />
                    <p className="text-xs text-on-surface-variant">{aggregate.count} opinii klientów GoodStim</p>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setReviewModalOpen(true)}
                className="px-8 py-4 border-2 border-tech-blue rounded-full text-sm font-semibold text-tech-blue hover:bg-tech-blue hover:text-white transition-colors self-start md:self-auto"
              >
                Podziel się opinią
              </button>
            </div>

            {/* Slider */}
            <div className="relative overflow-hidden">
              <div
                className="flex transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${activeSlide * 100}%)` }}
              >
                {allReviews.map((review, i) => (
                  <div key={`${review.name}-${i}`} className="w-full flex-shrink-0 px-1">
                    <div className="bg-white rounded-[32px] border border-outline-variant/20 shadow-sm p-8 md:p-10 space-y-6">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-full bg-soft-mint flex items-center justify-center flex-shrink-0">
                          <span className="text-secondary font-bold text-lg">{initials(review.name)}</span>
                        </div>
                        <div>
                          <p className="font-semibold text-primary">{review.name}</p>
                          <p className="text-xs text-on-surface-variant">
                            {review.location ? `${review.location} · ` : ""}
                            {review.date}
                          </p>
                        </div>
                        <div className="ml-auto">
                          <Stars rating={review.rating} />
                        </div>
                      </div>
                      <p className="text-lg leading-8 text-on-surface-variant">„{review.text}"</p>
                      {review.verified && (
                        <div className="flex items-center gap-2 text-xs text-on-surface-variant/50">
                          <Icon name="verified" className="text-vibrant-teal text-[16px]" />
                          Zweryfikowany zakup
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Arrows */}
              <button
                onClick={() => setActiveSlide((s) => (s - 1 + allReviews.length) % allReviews.length)}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white shadow-md border border-outline-variant/20 flex items-center justify-center text-tech-blue hover:bg-soft-mint transition-colors z-10"
                aria-label="Poprzednia opinia"
              >
                <Icon name="chevron_left" />
              </button>
              <button
                onClick={() => setActiveSlide((s) => (s + 1) % allReviews.length)}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white shadow-md border border-outline-variant/20 flex items-center justify-center text-tech-blue hover:bg-soft-mint transition-colors z-10"
                aria-label="Następna opinia"
              >
                <Icon name="chevron_right" />
              </button>
            </div>

            {/* Dots */}
            <div className="flex justify-center gap-2">
              {allReviews.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setActiveSlide(i)}
                  className={`h-2 rounded-full transition-all duration-300 ${activeSlide === i ? "w-8 bg-tech-blue" : "w-2 bg-outline-variant/40 hover:bg-outline-variant"}`}
                  aria-label={`Przejdź do opinii ${i + 1}`}
                />
              ))}
            </div>

            <p className="text-xs text-center text-on-surface-variant/60">
              Zbieramy opinie od nowych użytkowników GoodStim VNS One. Napisz do nas po zakupie!
            </p>
          </section>
        </div>
      </main>

      <Footer />

      {/* Review Modal */}
      {reviewModalOpen && (
        <div className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setReviewModalOpen(false)}>
          <div className="bg-white rounded-[32px] p-8 w-full max-w-md shadow-2xl space-y-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-montserrat text-xl font-bold text-primary">Podziel się opinią</h3>
              <button onClick={() => setReviewModalOpen(false)} className="text-on-surface-variant hover:text-primary transition-colors">
                <Icon name="close" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-on-surface-variant mb-1.5 block">Twoje imię</label>
                <input
                  type="text"
                  value={reviewName}
                  onChange={(e) => setReviewName(e.target.value)}
                  placeholder="np. Anna K."
                  className="w-full px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest text-sm focus:outline-none focus:border-tech-blue transition-colors"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-on-surface-variant mb-1.5 block">Ocena</label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setReviewRating(star)}
                      className={`text-2xl transition-colors ${star <= reviewRating ? "text-vibrant-teal" : "text-outline-variant/30"}`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-on-surface-variant mb-1.5 block">Twoja opinia</label>
                <textarea
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Co Ci się podobało? Jak produkt wpłynął na Twoje samopoczucie?"
                  rows={4}
                  className="w-full px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest text-sm focus:outline-none focus:border-tech-blue transition-colors resize-none"
                />
              </div>
            </div>

            <a
              href={`mailto:kontakt@goodstim.pl?subject=Opinia%20GoodStim%20VNS%20One&body=Imię%3A%20${encodeURIComponent(reviewName)}%0AOcena%3A%20${"★".repeat(reviewRating)}%0A%0A${encodeURIComponent(reviewText)}`}
              onClick={() => setReviewModalOpen(false)}
              className={`block w-full py-4 rounded-full font-semibold text-sm text-center transition-all ${reviewName && reviewText ? "bg-tech-blue text-white hover:bg-primary" : "bg-outline-variant/20 text-on-surface-variant/50 pointer-events-none"}`}
            >
              Wyślij opinię
            </a>
            <p className="text-xs text-center text-on-surface-variant/50">Opinia zostanie wysłana do nas e-mailem i opublikowana po weryfikacji.</p>
          </div>
        </div>
      )}

      {/* Sticky mobile CTA */}
      <div className={`fixed bottom-0 left-0 right-0 z-40 md:hidden transition-all duration-300 ${stickyVisible ? "translate-y-0 opacity-100" : "translate-y-full opacity-0"}`}>
        <div className="bg-surface/95 backdrop-blur-md border-t border-outline-variant/20 px-4 py-3 flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-on-surface-variant">GoodStim VNS One</p>
            <p className="font-montserrat font-bold text-tech-blue text-lg leading-tight">{formatPrice(MAIN_PRODUCT.price)}</p>
          </div>
          <button
            onClick={() => handleAdd(MAIN_PRODUCT.id)}
            className="bg-tech-blue text-white px-6 py-3.5 rounded-2xl font-semibold text-sm btn-press flex items-center gap-2 shrink-0"
          >
            <Icon name="add_shopping_cart" className="text-[18px]" />
            Do koszyka
          </button>
        </div>
      </div>
    </div>
  );
}
