"use client";

import { useEffect, useRef, useState } from "react";

import "./birthday.css";
import { Parcel } from "./parcel";
import Image from "next/image";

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

export function BirthdayGift({ children }: { children?: React.ReactNode }) {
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
    if (phase === "package") new window.Image().src = "/birthday-planet.webp";
    if (phase !== "opening") return;
    const timer = window.setTimeout(() => setPhase("cake"), window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 100 : 2300);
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

  // Only mount the welcome after the birthday ritual, including on replay.
  if (!phase) return children ?? null;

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
    const url = new URL(window.location.href);
    if (url.searchParams.has("birthday")) {
      url.searchParams.delete("birthday");
      window.history.replaceState(null, "", url);
    }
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
            <div className="eyebrow">A SPECIAL THING · MADE FOR YOU</div>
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
            <Parcel opening={phase === "opening"} />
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
            <Image src="/birthday-planet.webp" width={1254} height={1254} unoptimized loading="eager" alt="A midnight-blue planet cake with a rose, the Little Prince, a fox and golden stars" />
            <button className="birthday-gift__candle" type="button" onClick={blowOutCandle} aria-label={blown ? "The candle is out" : "Blow out the birthday candle"}>
              <span className="ember" aria-hidden="true"/>
              {blown && <svg className="wisp" viewBox="0 0 80 140" aria-hidden="true">
                <path d="M40 140 C40 117 66 115 43 90 S14 60 42 43 Q63 30 34 0"/>
                <path d="M40 140 Q26 120 44 101 T39 60 Q20 43 53 8"/>
              </svg>}
            </button>
          </div>
          <div className="birthday-gift__actions">
            {blown ? <button className="birthday-gift__enter" type="button" onClick={enterLab}>Enter Li Lab <span>→</span></button> : <span className="birthday-gift__waiting">Make a wish, then tap the flame.</span>}
          </div>
        </section>
      )}
    </div>
  );
}
