"use client";

import Image from "next/image";
import Navbar from "./Navbar";
import Footer from "./Footer";
import Icon from "./Icon";
import ModesSection from "./ModesSection";
import ProductScroll from "./ProductScroll";
import { PRODUCTS, DEVICE_ID, formatPrice } from "../lib/products";
import BeforeAfterSection from "./BeforeAfterSection";
import CertsSection from "./CertsSection";
import FaqSection from "./FaqSection";
import { useState } from "react";
import { REVIEWS, computeAggregate, initials } from "../lib/reviews";

const AGGREGATE_RATING = computeAggregate(REVIEWS.map((r) => r.rating));

const BENEFITS = [
  { icon: "energy_savings_leaf", title: "Redukcja stresu", desc: "Obniża poziom kortyzolu i natychmiastowo aktywuje układ przywspółczulny, wyciszając reakcję walki lub ucieczki." },
  { icon: "bedtime", title: "Lepszy sen", desc: "Ułatwia zasypianie i pogłębia fazę REM, przygotowując mózg do regeneracji w nocy." },
  { icon: "monitor_heart", title: "Optymalizacja HRV", desc: "Trwale zwiększa zmienność rytmu zatokowego (HRV), co jest kluczowym markerem odporności psychofizycznej." },
];

const STEPS = [
  { num: "1", title: "Załóż urządzenie", desc: "Ergonomiczny kształt idealnie dopasowuje się do szyi, zapewniając bezpośredni kontakt z nerwem błędnym." },
  { num: "2", title: "Ustaw intensywność", desc: "Pilotem albo przyciskiem M wybierz tryb i dobierz intensywność — od relaksu i snu po skupienie." },
  { num: "3", title: "Zrelaksuj się", desc: "Poczuj delikatne impulsy, które synchronizują Twój oddech i rytm serca w czasie rzeczywistym." },
];

const HERO_IMG = "/lifestyle/hero-sofa-pion.webp";
const LIFESTYLE_IMG = "/produkt-referencje/02-detal-elektrody.webp";
const DEVICE_PRICE = PRODUCTS.find((p) => p.id === DEVICE_ID)!.price;

export default function HomeClient() {
  const [email, setEmail] = useState("");
  const [newsletterState, setNewsletterState] = useState<"idle" | "loading" | "ok" | "error">("idle");

  async function handleNewsletter(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setNewsletterState("loading");
    try {
      const res = await fetch("/api/email/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setNewsletterState(res.ok ? "ok" : "error");
    } catch {
      setNewsletterState("error");
    }
  }

  return (
    <div className="min-h-screen bg-surface text-on-background font-sans selection:bg-vibrant-teal selection:text-white">
      <Navbar />

      <main className="pt-20">
        {/* HERO */}
        <section className="relative overflow-hidden bg-[#F3EEE6]">
          <div className="max-w-[1280px] mx-auto px-6 md:px-16 grid lg:grid-cols-[1.05fr_1fr] gap-8 lg:gap-16 items-center py-10 lg:py-20">
            <div className="space-y-6 lg:space-y-8">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/70 rounded-full text-secondary text-sm font-semibold">
                <span className="w-2 h-2 rounded-full bg-vibrant-teal flex-shrink-0" />
                Stymulator nerwu błędnego (tVNS)
              </div>
              <h1 className="font-montserrat text-[clamp(32px,5vw,52px)] leading-[1.08] font-bold tracking-[-0.02em] text-primary max-w-xl">
                Spokój, który zakładasz na kark
              </h1>
              <p className="text-lg leading-7 text-on-surface-variant max-w-lg">
                GoodStim delikatnie stymuluje nerw błędny przez skórę szyi. 4-minutowa sesja, dwa przyciski, cztery tryby: relaks, sen, skupienie i regeneracja.
              </p>
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-2">
                <a href="/shop" className="px-8 py-4 bg-tech-blue text-white text-base font-semibold rounded-lg hover:scale-[1.02] transition-all text-center whitespace-nowrap btn-press">
                  Kup teraz · {formatPrice(DEVICE_PRICE)}
                </a>
                <a href="/jak-uzywac" className="px-6 py-4 text-tech-blue text-sm font-semibold rounded-lg hover:bg-white/60 transition-all flex items-center justify-center gap-2">
                  Zobacz, jak używać
                  <Icon name="arrow_forward" className="text-[18px]" />
                </a>
              </div>
              <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-on-surface-variant">
                <li className="flex items-center gap-1.5"><Icon name="verified" className="text-[18px] text-secondary" />Certyfikat CE</li>
                <li className="flex items-center gap-1.5"><Icon name="timer" className="text-[18px] text-secondary" />Sesja 4 minuty</li>
              </ul>
            </div>
            <div className="relative">
              <div className="relative aspect-[5/4] lg:aspect-[4/5] max-h-[78vh] mx-auto w-full max-w-[560px] rounded-[32px] overflow-hidden shadow-[0_30px_80px_-30px_rgba(37,37,55,0.35)]">
                <Image
                  src={HERO_IMG}
                  alt="Mężczyzna na kanapie z urządzeniem GoodStim VNS One założonym na kark"
                  fill
                  sizes="(max-width: 1024px) 92vw, 560px"
                  priority
                  className="object-cover object-[50%_65%] lg:object-center"
                />
              </div>
            </div>
          </div>
        </section>

        <ProductScroll />

        {/* BENEFITS */}
        <section className="py-32 bg-surface-container-lowest">
          <div className="max-w-[1280px] mx-auto px-6 md:px-16">
            <div className="text-center mb-20 space-y-4">
              <h2 className="font-montserrat text-[32px] leading-[40px] font-semibold tracking-[-0.01em] text-primary">
                Inwestycja w Twoją stabilność
              </h2>
              <p className="text-base text-on-surface-variant max-w-2xl mx-auto">
                Zaprojektowany, aby wspierać naturalną zdolność organizmu do regeneracji i adaptacji do stresu.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {BENEFITS.map((b) => (
                <div key={b.title} className="bg-white p-10 rounded-[24px] border border-[#E5F6EF] shadow-[0px_4px_20px_rgba(37,37,55,0.04)] hover:shadow-xl transition-all group cursor-default">
                  <div className="w-14 h-14 bg-soft-mint rounded-2xl flex items-center justify-center mb-8 group-hover:bg-vibrant-teal transition-colors">
                    <Icon name={b.icon} className="text-vibrant-teal group-hover:text-white transition-colors" />
                  </div>
                  <h3 className="font-montserrat text-2xl font-semibold text-primary mb-4">{b.title}</h3>
                  <p className="text-base text-on-surface-variant">{b.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <ModesSection photos />
        <BeforeAfterSection />

        {/* HOW IT WORKS */}
        <section className="py-32 overflow-hidden">
          <div className="max-w-[1280px] mx-auto px-6 md:px-16">
            <div className="grid lg:grid-cols-2 gap-24 items-center">
              <div className="order-2 lg:order-1">
                <div className="relative h-[600px] w-full bg-surface-container rounded-[40px] overflow-hidden">
                  <Image
                    src={LIFESTYLE_IMG}
                    alt="Zbliżenie na stalowe elektrody urządzenia GoodStim"
                    fill
                    sizes="(max-width: 1024px) 90vw, 600px"
                    className="object-cover"
                  />
                </div>
              </div>
              <div className="order-1 lg:order-2 space-y-12">
                <h2 className="font-montserrat text-[32px] leading-[40px] font-semibold tracking-[-0.01em] text-primary">
                  3 proste kroki do równowagi
                </h2>
                <div className="space-y-8">
                  {STEPS.map((s) => (
                    <div key={s.num} className="flex gap-6">
                      <div className="flex-shrink-0 w-12 h-12 bg-tech-blue text-white rounded-full flex items-center justify-center font-bold text-lg">{s.num}</div>
                      <div>
                        <h4 className="font-montserrat text-xl font-semibold text-primary mb-2">{s.title}</h4>
                        <p className="text-on-surface-variant">{s.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* OPINIE / REVIEWS */}
        <section id="reviews" className="py-24 bg-tech-blue text-white">
          <div className="max-w-[1280px] mx-auto px-6 md:px-16 space-y-16">
            {/* Header + ocena agregowana */}
            <div className="text-center space-y-6">
              <h2 className="font-montserrat text-[clamp(28px,4vw,40px)] leading-[1.15] font-bold tracking-[-0.01em]">
                Opinie o stymulatorze nerwu błędnego
              </h2>
              <div className="flex items-center justify-center gap-4">
                <span className="font-montserrat text-5xl font-bold text-vibrant-teal">
                  {AGGREGATE_RATING.score.toFixed(1).replace(".", ",")}
                </span>
                <div className="text-left">
                  <div className="text-vibrant-teal text-2xl leading-none tracking-widest">★★★★★</div>
                  <p className="text-white/70 text-sm mt-1">na podstawie {AGGREGATE_RATING.count} opinii użytkowników</p>
                </div>
              </div>
              <p className="text-white/70 max-w-2xl mx-auto leading-7">
                Zobacz, co użytkownicy mówią o stymulatorze nerwu błędnego GoodStim — od łatwiejszego zasypiania po większy spokój i wyższe HRV w codziennym życiu.
              </p>
            </div>

            {/* Karty opinii */}
            <div className="grid md:grid-cols-3 gap-6">
              {REVIEWS.slice(0, 3).map((r) => (
                <div key={r.name} className="bg-white/5 border border-white/10 rounded-3xl p-8 space-y-4 backdrop-blur-sm">
                  <div className="text-vibrant-teal text-lg tracking-widest leading-none">★★★★★</div>
                  <p className="text-white/90 leading-relaxed text-[15px]">„{r.text}&rdquo;</p>
                  <div className="flex items-center gap-3 pt-2">
                    <div className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-vibrant-teal font-bold text-sm">{initials(r.name)}</span>
                    </div>
                    <div>
                      <p className="font-semibold text-sm">{r.name}</p>
                      <p className="text-white/50 text-xs">{r.location} · {r.date}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="text-center">
              <a href="/shop#reviews" className="inline-flex items-center gap-2 px-8 py-4 bg-vibrant-teal text-tech-blue font-bold rounded-full hover:scale-[1.02] transition-all text-sm">
                Zobacz wszystkie opinie
                <Icon name="arrow_forward" className="text-[18px]" />
              </a>
            </div>
          </div>
        </section>

        <CertsSection />
        <FaqSection />

        {/* NEWSLETTER */}
        <section className="py-32 bg-soft-mint relative overflow-hidden">
          <div className="max-w-[1280px] mx-auto px-6 md:px-16 relative z-10 text-center">
            <div className="max-w-3xl mx-auto space-y-8">
              <h2 className="font-montserrat text-[32px] leading-[40px] font-semibold tracking-[-0.01em] text-primary">
                Gotowy na nową jakość życia?
              </h2>
              <p className="text-lg leading-7 text-on-surface-variant">
                Odkryj, jak stymulacja nerwu błędnego może pomóc Ci odzyskać spokój i lepszy sen — z GoodStim.
              </p>
              {newsletterState === "ok" ? (
                <div className="flex items-center justify-center gap-3 py-5 px-8 bg-vibrant-teal/20 rounded-xl max-w-lg mx-auto">
                  <span className="text-secondary font-bold text-lg">✓</span>
                  <p className="text-secondary font-semibold">Zapisano! Dziękujemy za dołączenie.</p>
                </div>
              ) : (
                <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-4 max-w-lg mx-auto">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Twoje email..."
                    required
                    disabled={newsletterState === "loading"}
                    className="flex-grow px-6 py-4 rounded-lg bg-white border-none outline-none focus:ring-2 focus:ring-vibrant-teal transition-all text-tech-blue placeholder:text-outline disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={newsletterState === "loading"}
                    className="px-8 py-4 bg-vibrant-teal text-tech-blue font-bold rounded-lg hover:scale-[1.02] transition-all whitespace-nowrap disabled:opacity-60"
                  >
                    {newsletterState === "loading" ? "Zapisuję..." : "Zapisz się"}
                  </button>
                </form>
              )}
              {newsletterState === "error" && (
                <p className="text-red-500 text-sm text-center">Coś poszło nie tak. Spróbuj ponownie.</p>
              )}
              <p className="text-xs text-on-surface-variant/60">Bądź na bieżąco z nowościami i poradami o zdrowiu układu nerwowego.</p>
            </div>
          </div>
          <div className="absolute -right-20 -bottom-20 w-96 h-96 bg-vibrant-teal/10 rounded-full blur-[80px] pointer-events-none" />
          <div className="absolute -left-20 -top-20 w-96 h-96 bg-tech-blue/5 rounded-full blur-[80px] pointer-events-none" />
        </section>
      </main>

      <Footer />
    </div>
  );
}
