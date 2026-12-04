import { useEffect, useState } from "react";

const IDLE_TIMEOUT_MS = 2 * 60 * 1000; // 2 minutes

export default function Screensaver() {
  const [active, setActive] = useState(false);
  const [timeStr, setTimeStr] = useState(() =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  );

  useEffect(() => {
    let timer;

    const resetTimer = () => {
      setActive(false);
      clearTimeout(timer);
      timer = setTimeout(() => {
        setActive(true);
      }, IDLE_TIMEOUT_MS);
    };

    const events = ["mousemove", "mousedown", "keydown", "touchstart", "scroll"];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, []);

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => {
      setTimeStr(
        new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      );
    }, 15000);
    return () => clearInterval(id);
  }, [active]);

  if (!active) return null;

  return (
    <div
      onClick={() => setActive(false)}
      className="fixed inset-0 z-[99999] bg-[#09090b] flex items-center justify-center overflow-hidden cursor-pointer select-none"
    >
      <img
        src="/softgenz-poster.jpg"
        alt="SoftGenz POS Screensaver"
        className="w-full h-full object-contain md:object-cover"
      />

      {/* Subtle Live Clock & Resume Pill */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4 px-5 py-2.5 rounded-full bg-black/75 backdrop-blur-md border border-amber-400/25 shadow-2xl">
        <span className="text-sm font-extrabold text-amber-400 font-mono-num">
          {timeStr}
        </span>
        <span className="h-3 w-px bg-white/15" />
        <span className="text-xs font-medium text-zinc-300 whitespace-nowrap">
          Move mouse or tap anywhere to resume billing
        </span>
      </div>
    </div>
  );
}

