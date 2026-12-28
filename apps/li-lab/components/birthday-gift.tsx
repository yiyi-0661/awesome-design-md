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
    window.addEventListener(REPLAY_EVENT, replay);
    return () => {
      active = false;
      window.clearTimeout(initTimer);
      window.removeEventListener(REPLAY_EVENT, replay);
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
            <p>There is a little warmth waiting inside.</p>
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
            <span className="birthday-gift__ribbon birthday-gift__ribbon--vertical" aria-hidden="true" />
            <span className="birthday-gift__ribbon birthday-gift__ribbon--horizontal" aria-hidden="true" />
            <span className="birthday-gift__bow" aria-hidden="true"><i /><i /><b /></span>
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
