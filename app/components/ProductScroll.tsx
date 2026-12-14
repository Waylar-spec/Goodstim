"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// Sekwencja klatek obracającego się urządzenia, przewijana scrollem (jak na stronach Apple).
// Klatki leżą w /public/scroll/f-001.webp … f-NNN.webp (wyciągnięte z wideo ffmpegiem).
// Ładowane dopiero, gdy sekcja zbliża się do ekranu, żeby nie obciążać pierwszego wczytania strony.
const FRAME_COUNT = 73;
const frameSrc = (i: number) => `/scroll/f-${String(i + 1).padStart(3, "0")}.webp`;

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

const CAPTIONS = [
  { at: 0.0, title: "Dwa przyciski. Zero konfiguracji.", desc: "Włączasz, wybierasz tryb przyciskiem M i gotowe. Sesja trwa 4 minuty." },
  { at: 0.38, title: "Lekka, elastyczna opaska", desc: "Otwarta z przodu — zakładasz ją na kark jak kołnierz, bez niczego na uszach." },
  { at: 0.7, title: "Cztery stalowe elektrody", desc: "Po dwie w każdym module. Przylegają do szyi tam, gdzie biegnie nerw błędny." },
];

export default function ProductScroll() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const framesRef = useRef<HTMLImageElement[]>([]);
  const currentRef = useRef(-1);
  const [progress, setProgress] = useState(0);
  const reduced = useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false
  );

  // Rysuje klatkę i (jeśli jeszcze się nie wczytała) najbliższą wcześniejszą, która jest gotowa.
  function draw(index: number) {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let i = index;
    while (i > 0 && !framesRef.current[i]?.complete) i--;
    const img = framesRef.current[i];
    if (!img?.complete || !img.naturalWidth) return;
    if (canvas.width !== img.naturalWidth) {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
    }
    ctx.drawImage(img, 0, 0);
    currentRef.current = index;
  }

  // Wczytaj klatki, gdy sekcja jest ~1 ekran od widoku.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting || framesRef.current.length) return;
        io.disconnect();
        const count = reduced ? 1 : FRAME_COUNT;
        framesRef.current = Array.from({ length: count }, (_, i) => {
          const img = new Image();
          img.decoding = "async";
          img.src = frameSrc(reduced ? FRAME_COUNT - 1 : i);
          img.onload = () => {
            if (i === 0 || i === currentRef.current) draw(Math.max(currentRef.current, 0));
          };
          return img;
        });
      },
      { rootMargin: "100% 0px" }
    );
    io.observe(section);
    return () => io.disconnect();
  }, [reduced]);

  // Przewijanie → numer klatki.
  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const section = sectionRef.current;
        if (!section) return;
        const rect = section.getBoundingClientRect();
        const total = section.offsetHeight - window.innerHeight;
        const p = Math.min(1, Math.max(0, -rect.top / total));
        setProgress(p);
        const index = Math.round(p * (FRAME_COUNT - 1));
        if (index !== currentRef.current) draw(index);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [reduced]);

  const active = reduced
    ? CAPTIONS.length - 1
    : CAPTIONS.reduce((acc, c, i) => (progress >= c.at ? i : acc), 0);

  return (
    <section
      ref={sectionRef}
      className={`relative bg-[#E7DDD3] ${reduced ? "" : "h-[300vh]"}`}
      aria-label="Budowa urządzenia GoodStim"
    >
      <div className={`${reduced ? "" : "sticky top-0 h-screen"} flex items-center overflow-hidden py-16 lg:py-0`}>
        <div className="max-w-[1280px] mx-auto px-6 md:px-16 w-full grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
          <div className="order-2 lg:order-1 relative min-h-[170px] lg:min-h-[220px]">
            {CAPTIONS.map((c, i) => (
              <div
                key={c.title}
                className={`absolute inset-0 transition-all duration-500 ${
                  i === active ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
                }`}
                aria-hidden={i !== active}
              >
                <p className="text-sm font-semibold text-secondary mb-3">
                  {i + 1} / {CAPTIONS.length}
                </p>
                <h2 className="font-montserrat text-[clamp(28px,3.6vw,40px)] leading-[1.12] font-bold tracking-[-0.02em] text-primary mb-4">
                  {c.title}
                </h2>
                <p className="text-lg text-on-surface-variant max-w-md">{c.desc}</p>
              </div>
            ))}
          </div>
          <div className="order-1 lg:order-2 flex justify-center">
            <canvas
              ref={canvasRef}
              className="w-full max-w-[min(480px,62vh)] aspect-[4/5] h-auto [mask-image:radial-gradient(closest-side,black_72%,transparent_100%)]"
              role="img"
              aria-label="Urządzenie GoodStim VNS One obracające się: przyciski, opaska i elektrody"
            />
          </div>
        </div>
        {!reduced && (
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-40 h-1 rounded-full bg-primary/10 overflow-hidden" aria-hidden>
            <div className="h-full bg-vibrant-teal" style={{ width: `${progress * 100}%` }} />
          </div>
        )}
      </div>
    </section>
  );
}
