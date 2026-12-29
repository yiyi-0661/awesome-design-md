"use client";

import { useEffect, useRef, useState } from "react";

const GIFT_STORAGE_KEY = "li-lab-birthday-gift-v1";
const REPLAY_EVENT = "li-lab:replay-birthday-gift";

type GiftPhase = "package" | "opening" | "cake" | "entering";

function clearGiftMarker() {
  try { window.localStorage.removeItem(GIFT_STORAGE_KEY); } catch { /* Private browsing can deny storage access. */ }
}

function hasGiftMarker() {
  try { return Boolean(window.localStorage.getItem(GIFT_STORAGE_KEY)); } catch { return false; }
}

function saveGiftMarker() {
  try { window.localStorage.setItem(GIFT_STORAGE_KEY, "opened"); } catch { /* The ritual still completes without persistence. */ }
}

export function BirthdayGift() {
  const [phase, setPhase] = useState<GiftPhase | null>("package");
  const [blown, setBlown] = useState(false);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let active = true;
    const initTimer = window.setTimeout(() => {
      if (!active) return;
      const replayRequested = new URLSearchParams(window.location.search).has("birthday");
      if (replayRequested) clearGiftMarker();
      if (replayRequested || !hasGiftMarker()) setPhase("package");
      else setPhase(null);
    }, 0);

    const replay = () => {
      clearGiftMarker();
      setBlown(false);
      setPhase("package");
    };
    const handleLocationChange = () => {
      if (new URLSearchParams(window.location.search).has("birthday")) replay();
    };
    window.addEventListener(REPLAY_EVENT, replay);
    window.addEventListener("popstate", handleLocationChange);
    return () => {
      active = false;
      window.clearTimeout(initTimer);
      window.removeEventListener(REPLAY_EVENT, replay);
      window.removeEventListener("popstate", handleLocationChange);
    };
  }, []);

  useEffect(() => {
    if (phase !== "opening") return;
    const timer = window.setTimeout(() => setPhase("cake"), 1500);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (!phase) {
      document.body.classList.remove("birthday-gift-open");
      return;
    }
    document.body.classList.add("birthday-gift-open");
    return () => document.body.classList.remove("birthday-gift-open");
  }, [phase]);

  if (!phase) return null;

  const openGift = () => {
    if (phase === "package") setPhase("opening");
  };

  const startDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    pointerStart.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const finishDrag = () => {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start) return;
    openGift();
  };

  const blowOutCandle = () => {
    if (phase === "cake") setBlown(true);
  };

  const enterLab = () => {
    if (!blown) return;
    saveGiftMarker();
    if (window.location.search) window.history.replaceState(null, "", window.location.pathname);
    setPhase("entering");
    window.setTimeout(() => setPhase(null), 760);
  };

  return (
    <div className={`birthday-gift birthday-gift--${phase}${blown ? " birthday-gift--blown" : ""}`} role="dialog" aria-modal="true" aria-label="A birthday gift for you">
      <div className="birthday-gift__grain" aria-hidden="true" />
      <div className="birthday-gift__stars" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>

      {(phase === "package" || phase === "opening") && (
        <section className="birthday-gift__package-scene">
          <div className="birthday-gift__copy">
            <div className="eyebrow">A SMALL THING · MADE FOR YOU</div>
            <h1>Open when<br />you’re ready.</h1>
            <p>By Chouchou</p>
          </div>
          <button
            className="birthday-gift__package-button"
            type="button"
            onClick={openGift}
            onPointerDown={startDrag}
            onPointerUp={finishDrag}
            aria-label="Open your birthday gift"
          >
            <span className="birthday-gift__box-art" aria-hidden="true">
              <svg viewBox="0 0 400 400" role="presentation">
                <defs>
                  <linearGradient id="birthday-box-paper" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0" stopColor="#f4f9ff" />
                    <stop offset=".48" stopColor="#d8eafb" />
                    <stop offset="1" stopColor="#aecbeb" />
                  </linearGradient>
                  <linearGradient id="birthday-box-side" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0" stopColor="#d4e7f9" />
                    <stop offset="1" stopColor="#9dbde0" />
                  </linearGradient>
                  <linearGradient id="birthday-box-lid" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="#f7fbff" />
                    <stop offset="1" stopColor="#c2dcf4" />
                  </linearGradient>
                  <pattern id="birthday-box-weave" width="10" height="10" patternUnits="userSpaceOnUse">
                    <path d="M0 2H10M0 7H10" stroke="#fff" strokeOpacity=".18" strokeWidth=".7" />
                    <path d="M2 0V10M7 0V10" stroke="#5f9bd5" strokeOpacity=".08" strokeWidth=".7" />
                  </pattern>
                  <filter id="birthday-box-shadow" x="-30%" y="-30%" width="160%" height="180%">
                    <feDropShadow dx="0" dy="12" stdDeviation="9" floodColor="#46719a" floodOpacity=".2" />
                  </filter>
                </defs>
                <g className="birthday-gift__box-body-art" filter="url(#birthday-box-shadow)">
                  <path d="M45 181 207 213 355 160V322L207 354 45 324Z" fill="url(#birthday-box-paper)" stroke="#8eb4da" strokeOpacity=".62" />
                  <path d="M207 213 355 160V322L207 354Z" fill="url(#birthday-box-side)" opacity=".8" />
                  <path d="M45 181 207 213 355 160 194 126Z" fill="#ecf6ff" stroke="#9ebfdf" strokeOpacity=".66" />
                  <path d="M45 181 207 213 355 160V322L207 354 45 324Z" fill="url(#birthday-box-weave)" opacity=".72" />
                  <path d="M45 181 207 213 355 160" fill="none" stroke="#fff" strokeOpacity=".72" strokeWidth="2" />
                </g>
                <g className="birthday-gift__box-lid-art" filter="url(#birthday-box-shadow)">
                  <path d="M28 126 192 75 370 111 208 169Z" fill="url(#birthday-box-lid)" stroke="#8eb4da" strokeOpacity=".72" />
                  <path d="M28 126 208 169 208 190 28 145Z" fill="#c6def4" stroke="#8eb4da" strokeOpacity=".58" />
                  <path d="M208 169 370 111 370 132 208 190Z" fill="#a9c9e9" stroke="#7da9d4" strokeOpacity=".62" />
                  <path d="M28 126 192 75 370 111 208 169Z" fill="url(#birthday-box-weave)" opacity=".62" />
                  <path d="M42 120 192 82 354 114" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="2" />
                </g>
              </svg>
            </span>
            <span className="birthday-gift__ribbon-art" aria-hidden="true">
              <svg viewBox="0 0 430 400" role="presentation">
                <defs>
                  <linearGradient id="birthday-ribbon-pink" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0" stopColor="#f7bfd7" />
                    <stop offset=".28" stopColor="#ef75aa" />
                    <stop offset=".62" stopColor="#d94c8d" />
                    <stop offset="1" stopColor="#f3a9c8" />
                  </linearGradient>
                  <filter id="birthday-ribbon-shadow" x="-30%" y="-30%" width="160%" height="170%">
                    <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#b73b77" floodOpacity=".18" />
                  </filter>
                  <filter id="birthday-ribbon-fabric" x="-20%" y="-20%" width="140%" height="150%">
                    <feTurbulence baseFrequency=".018" numOctaves="2" seed="4" result="fabricNoise" />
                    <feColorMatrix in="fabricNoise" values="0 0 0 0 .88 0 0 0 0 .28 0 0 0 0 .54 0 0 0 .07 0" result="fabricGrey" />
                    <feBlend in="SourceGraphic" in2="fabricGrey" mode="soft-light" />
                  </filter>
                </defs>
                <g className="birthday-gift__ribbon-group" filter="url(#birthday-ribbon-shadow)">
                  <g filter="url(#birthday-ribbon-fabric)">
                  <path className="birthday-gift__ribbon-band birthday-gift__ribbon-band--horizontal" d="M38 157 C126 145 273 171 388 151" fill="none" stroke="url(#birthday-ribbon-pink)" strokeWidth="28" strokeLinecap="round" />
                  <path className="birthday-gift__ribbon-highlight birthday-gift__ribbon-highlight--horizontal" d="M40 151 C131 140 271 163 385 145" fill="none" stroke="#ffe7f1" strokeOpacity=".52" strokeWidth="3" strokeLinecap="round" />
                  <path className="birthday-gift__ribbon-band birthday-gift__ribbon-band--vertical" d="M213 87 C202 151 221 218 211 346" fill="none" stroke="url(#birthday-ribbon-pink)" strokeWidth="30" strokeLinecap="round" />
                  <path className="birthday-gift__ribbon-highlight birthday-gift__ribbon-highlight--vertical" d="M206 92 C198 161 215 225 204 342" fill="none" stroke="#ffe7f1" strokeOpacity=".48" strokeWidth="3" strokeLinecap="round" />
                  <path className="birthday-gift__ribbon-bow birthday-gift__ribbon-bow--left" d="M211 113 C169 72 107 75 116 112 C123 141 175 139 211 126 Z" fill="url(#birthday-ribbon-pink)" />
                  <path className="birthday-gift__ribbon-bow birthday-gift__ribbon-bow--right" d="M216 113 C258 70 321 75 311 112 C303 140 253 139 216 126 Z" fill="url(#birthday-ribbon-pink)" />
                  <path className="birthday-gift__ribbon-tail birthday-gift__ribbon-tail--left" d="M203 127 C166 154 135 180 109 207 L174 190 L198 144 Z" fill="url(#birthday-ribbon-pink)" />
                  <path className="birthday-gift__ribbon-tail birthday-gift__ribbon-tail--right" d="M224 127 C260 151 293 177 322 203 L256 187 L228 144 Z" fill="url(#birthday-ribbon-pink)" />
                  <circle className="birthday-gift__ribbon-knot" cx="214" cy="119" r="19" fill="url(#birthday-ribbon-pink)" />
                  <circle cx="208" cy="113" r="5" fill="#ffe7f1" fillOpacity=".55" />
                  </g>
                </g>
              </svg>
            </span>
            <span className="birthday-gift__hint">CLICK OR GENTLY PULL THE RIBBON</span>
          </button>
        </section>
      )}

      {(phase === "cake" || phase === "entering") && (
        <section className="birthday-gift__cake-scene">
          <div className="birthday-gift__cake-copy">
            <div className="eyebrow">FOR YOU · WITH LOVE</div>
            <p className="birthday-gift__wish" aria-live="polite">
              生日快乐，宝宝蛋<br />
              <span>常欢愉，皆胜意，且顺遂。</span>
            </p>
            <p className="birthday-gift__wish-note">May there always be something beautiful to look forward to.</p>
          </div>
          <div className="birthday-gift__cake-wrap">
            <div className="birthday-gift__halo" aria-hidden="true" />
            <button className="birthday-gift__candle" type="button" onClick={blowOutCandle} aria-label={blown ? "The candle is out" : "Blow out the birthday candle"}>
              <span className="birthday-gift__flame" aria-hidden="true" />
              <span className="birthday-gift__wick" aria-hidden="true" />
              <span className="birthday-gift__candle-body" aria-hidden="true" />
            </button>
            <span className="birthday-gift__smoke" aria-hidden="true"><i /><i /><i /></span>
            <div className="birthday-gift__cake-visual" aria-hidden="true">
              <svg viewBox="0 0 420 260" role="presentation">
                <defs>
                  <linearGradient id="birthday-cake-cream" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="#fffdf9" />
                    <stop offset=".62" stopColor="#fff4ec" />
                    <stop offset="1" stopColor="#f1d9d3" />
                  </linearGradient>
                  <linearGradient id="birthday-cake-side" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0" stopColor="#fbe9e5" />
                    <stop offset=".52" stopColor="#f2d0d0" />
                    <stop offset="1" stopColor="#dcaebc" />
                  </linearGradient>
                  <linearGradient id="birthday-cake-berry" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0" stopColor="#ffb5cb" />
                    <stop offset=".55" stopColor="#e95791" />
                    <stop offset="1" stopColor="#b83370" />
                  </linearGradient>
                  <filter id="birthday-cake-shadow" x="-30%" y="-30%" width="160%" height="180%">
                    <feDropShadow dx="0" dy="12" stdDeviation="8" floodColor="#345578" floodOpacity=".2" />
                  </filter>
                </defs>
                <ellipse className="birthday-gift__cake-plate" cx="210" cy="230" rx="190" ry="19" fill="#e6eff7" stroke="#9dbbd5" strokeOpacity=".58" />
                <g className="birthday-gift__cake-body" filter="url(#birthday-cake-shadow)">
                  <path d="M48 129C51 105 108 88 210 88s159 17 162 41v73c-5 25-67 42-162 42S53 227 48 202Z" fill="url(#birthday-cake-side)" stroke="#e2b5be" strokeOpacity=".72" />
                  <path d="M48 130c0-26 72-46 162-46s162 20 162 46-72 46-162 46S48 156 48 130Z" fill="url(#birthday-cake-cream)" stroke="#e3c6c6" strokeOpacity=".8" />
                  <path d="M61 140c20 15 55 22 91 25 72 6 153-7 174-29" fill="none" stroke="#fff" strokeOpacity=".68" strokeWidth="5" />
                  <path d="M64 151c3 8 5 19 4 31m42-21v47m51-43v52m52-48v48m52-56v47m53-61v47" fill="none" stroke="#fff" strokeOpacity=".38" strokeWidth="4" strokeLinecap="round" />
                  <path d="M65 132c10 18 28 11 37 21 10 11 22 4 31 18 9 13 22 6 32 17 9 10 23 1 34 14 11 12 23 2 35 14 11 11 23-2 34 8 11 10 23-1 35 5 11 5 24-5 38-1 15 4 29-6 42-16l2-30c-15 16-31 23-46 20-13-2-24 10-37 4-13-6-24 4-36-4-12-9-25 3-37-6-12-9-25 1-36-8-12-9-25 0-35-9-12-10-25-2-34-13-9-10-20-3-29-14Z" fill="#fff8f3" opacity=".94" />
                  <g className="birthday-gift__cake-berries" fill="url(#birthday-cake-berry)" stroke="#fff" strokeOpacity=".45" strokeWidth="2">
                    <circle cx="104" cy="116" r="12" /><circle cx="161" cy="99" r="10" /><circle cx="236" cy="110" r="12" /><circle cx="300" cy="98" r="10" />
                  </g>
                  <g className="birthday-gift__cake-pearls" fill="#fff8e9" stroke="#d9b7a8" strokeWidth="1.5">
                    <circle cx="80" cy="137" r="4" /><circle cx="132" cy="143" r="4" /><circle cx="190" cy="130" r="4" /><circle cx="260" cy="143" r="4" /><circle cx="326" cy="132" r="4" />
                  </g>
                </g>
              </svg>
            </div>
            {!blown && <p className="birthday-gift__candle-hint">Tap the flame to make a wish</p>}
          </div>
          <div className="birthday-gift__actions">
            {blown ? <button className="birthday-gift__enter" type="button" onClick={enterLab}>Enter Li Lab <span>→</span></button> : <span className="birthday-gift__waiting">Make a wish, then continue when you’re ready.</span>}
          </div>
        </section>
      )}
    </div>
  );
}
