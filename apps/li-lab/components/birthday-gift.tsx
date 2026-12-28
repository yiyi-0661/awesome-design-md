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
            <span className="birthday-gift__box-lid" aria-hidden="true" />
            <span className="birthday-gift__box" aria-hidden="true" />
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
                </defs>
                <g className="birthday-gift__ribbon-group" filter="url(#birthday-ribbon-shadow)">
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
            <div className="birthday-gift__cake" aria-hidden="true"><span /><span /><span /></div>
            <div className="birthday-gift__plate" aria-hidden="true" />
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
