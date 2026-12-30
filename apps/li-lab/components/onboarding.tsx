"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useWorkspace } from "./workspace-store";
import { tourSteps, type TourStep } from "./tour-steps";
import { trackTarget } from "./tour-position";
import "./onboarding.css";

const marker = "li-lab-onboarding-v1";
type Stage = "welcome" | number | "finish";
type Position = { path: string; y: number };

export function Onboarding() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const restore = useRef<Position | null>(null);
  const dismiss = useCallback((position?: Position) => {
    restore.current = position ?? null;
    setOpen(false);
  }, []);
  useLayoutEffect(() => {
    const position = restore.current;
    if (!open && position?.path === path) {
      window.scrollTo({ top: position.y, behavior: "instant" });
      restore.current = null;
    }
  }, [path, open]);
  useEffect(() => {
    const replay = () => setOpen(true);
    window.addEventListener("li-lab:replay-tour", replay);
    const timer = window.setTimeout(() => {
      try {
        if (localStorage.getItem(marker)) return;
      } catch { /* The tour can also run without persistent storage. */ }
      replay();
    }, 0);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("li-lab:replay-tour", replay);
    };
  }, []);
  return open ? <Guide dismiss={dismiss} /> : null;
}

function Guide({ dismiss }: { dismiss: (position?: Position) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const path = usePathname();
  const { canPreviewWorkspace } = useWorkspace();
  const [stage, setStage] = useState<Stage>("welcome");
  const [steps, setSteps] = useState<TourStep[]>([]);
  const [origin] = useState(() => ({ path, url: location.pathname + location.search + location.hash, y: window.scrollY }));
  const index = typeof stage === "number" ? stage : -1;
  const step = steps[index];
  const navigated = useRef(false);

  useLayoutEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    try { localStorage.setItem(marker, "seen"); } catch { /* Storage is optional. */ }
    const onHistory = () => dismiss();
    window.addEventListener("popstate", onHistory);
    return () => {
      window.removeEventListener("popstate", onHistory);
      modal.close();
    };
  }, [dismiss]);

  useLayoutEffect(() => {
    if (!step) dialog.current?.querySelector<HTMLElement>(".guide-paper")?.focus({ preventScroll: true });
  }, [step, stage]);

  function close() {
    dismiss(origin);
    if (navigated.current) router.replace(origin.url, { scroll: false });
  }

  function move(to: number) {
    const route = steps[to]?.path;
    if (route && route !== path) {
      navigated.current = true;
      // Don't carry the footer's scroll anchor into a long research issue.
      window.scrollTo({ top: 0, behavior: "instant" });
      router.replace(route, { scroll: false });
    }
    setStage(to < 0 ? "welcome" : to >= steps.length ? "finish" : to);
  }

  function begin() {
    const stayHere = ["/login", "/analysis", "/updates", "/methods/drafts", "/methods/new"].includes(origin.path);
    setSteps(tourSteps(canPreviewWorkspace, stayHere));
    setStage(0);
  }

  return (
    <dialog ref={dialog} lang="zh-CN" aria-labelledby="guide-title" className={`guide ${step ? "guide--tour" : ""}`}
      data-nav-step={step?.nav || undefined} onCancel={(e) => { e.preventDefault(); close(); }}
      onKeyDown={(e) => {
        if (e.altKey || e.metaKey || e.ctrlKey) return;
        if (e.key === "Escape") { e.preventDefault(); close(); }
        if (!step || e.repeat) return;
        if (e.key === "ArrowRight") { e.preventDefault(); move(index + 1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); move(index - 1); }
      }}>
      {step ? <Coach key={index} step={step} path={path} index={index} total={steps.length} move={move} close={close} /> :
        <section key={stage} tabIndex={-1} className={`guide-paper ${stage === "finish" ? "guide-end" : ""}`}>
          <button type="button" aria-label="关闭" className="guide-close" onClick={close}>×</button>
          {stage === "welcome" ? <Welcome begin={begin} close={close} /> : <Finish close={close} />}
        </section>}
    </dialog>
  );
}

function Coach({ step, path, index, total, move, close }: {
  step: TourStep; path: string; index: number; total: number; move: (n: number) => void; close: () => void;
}) {
  const ring = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLElement>(null);
  const [fallback, setFallback] = useState(false);
  useLayoutEffect(() => {
    const card = note.current!;
    const outline = ring.current!;
    card.focus({ preventScroll: true });
    let stop: (() => void) | undefined;
    function locate() {
      stop?.();
      const target = Array.from(document.querySelectorAll<HTMLElement>(step.target)).find(el => el.getClientRects().length);
      outline.hidden = !target;
      card.classList.toggle("guide-pinned", Boolean(target));
      if (target) {
        stop = trackTarget(target, outline, card);
      } else {
        card.removeAttribute("style");
      }
      return Boolean(target);
    }
    const breakpoint = window.matchMedia("(max-width: 820px)");
    const waiting = step.path && path !== step.path;
    const observer = new MutationObserver(() => { if (locate()) observer.disconnect(); });
    if (!waiting && !locate()) observer.observe(document.body, { childList: true, subtree: true });
    if (!waiting) breakpoint.addEventListener("change", locate);
    const timer = window.setTimeout(() => {
      if (outline.hidden) setFallback(true);
      observer.disconnect();
    }, waiting ? 6000 : 1000);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      breakpoint.removeEventListener("change", locate);
      stop?.();
    };
  }, [step, path]);

  const loading = step.path && step.path !== path && !fallback;
  const description = fallback && path === "/login" ? "这个工具需要站主权限。请用授权的 GitHub 账号登录后使用。"
    : fallback && step.section === "Research" && path === step.path ? "这里暂时没有可读的论文。下次周报发布后，再来看看吧。"
    : step.text;
  return (
    <>
      <div className="guide-ring" ref={ring} hidden aria-hidden="true" />
      <section className="guide-paper guide-note" tabIndex={-1} ref={note} aria-live="polite">
        <div className="guide-row">
          <span className="meta">{String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")} · {step.section}</span>
          <button type="button" className="guide-plain" onClick={close}>跳过</button>
        </div>
        <h2 id="guide-title">{step.title}</h2>
        <p>{loading ? "正在打开 " + step.section + "…" : description}</p>
        <div className="guide-row guide-controls">
          <button type="button" className="guide-plain" onClick={() => move(index - 1)}>← 上一步</button>
          <span className="guide-progress" aria-hidden="true">
            {Array.from({ length: total }, (_, n) => <i key={n} className={n <= index ? "filled" : ""} />)}
          </span>
          <button type="button" className="button primary" onClick={() => move(index + 1)}>{index === total - 1 ? "完成" : "下一步"} →</button>
        </div>
      </section>
    </>
  );
}

function Welcome({ begin, close }: { begin: () => void; close: () => void }) {
  return (
    <>
      <div className="guide-heading"><span>Li Lab</span><i /> <span className="meta">A NOTE FOR YOU</span></div>
      <h2 id="guide-title">恭喜小宝毕业啦！<span>🎓</span></h2>
      <p className="guide-lead">欢迎来到属于你的 Li Lab！</p>
      <p>希望在接下来的日子里，Li Lab 能成为你的科研好伙伴，陪你探索感兴趣的问题，记录每一个灵光一现的瞬间。</p>
      <p className="guide-intro">在这里，我可以帮你……</p>
      <ul>
        <li><strong>发现新知</strong><span>每周将你关注领域的最新论文送到你的邮箱。</span></li>
        <li><strong>陪你读论文</strong><span>做你阅读文献时的得力小助手。</span></li>
        <li><strong>留住灵感</strong><span>记录你的科研感悟、奇思妙想和每一点进步。</span></li>
      </ul>
      <p>希望小宝科研顺利，生活也顺顺利利哦～<br />尽情探索吧！</p>
      <p className="guide-ps">P.S. 更多个性化服务，请咨询臭臭。</p>
      <div className="guide-actions">
        <button type="button" className="button primary" onClick={begin}>带我逛逛 →</button>
        <button type="button" className="guide-plain" onClick={close}>我自己探索</button>
      </div>
    </>
  );
}

function Finish({ close }: { close: () => void }) {
  return (
    <>
      <svg className="guide-stars" viewBox="0 0 148 70" fill="none" aria-hidden="true">
        <ellipse cx="74" cy="38" rx="62" ry="12" transform="rotate(-16 74 38)" stroke="currentColor" opacity=".45" />
        <path d="M74 7 Q76 31 97 34 Q76 36 74 61 Q71 37 51 34 Q71 31 74 7Z" fill="currentColor" />
        <path d="M109 2 Q110 12 119 13 Q110 15 109 25 Q107 15 99 13 Q107 11 109 2Z" fill="var(--pink)" />
        <path d="M32 22 Q33 30 40 31 Q33 32 32 41 Q31 32 24 31 Q31 30 32 22Z" fill="#c7954e" />
        <circle cx="122" cy="34" r="3" fill="currentColor" />
      </svg>
      <h2 id="guide-title">好啦，介绍完毕！</h2>
      <p>接下来，这里就交给你啦。<br />希望你永远保持好奇，享受探索的乐趣。</p>
      <p className="guide-lead">科研加油，小宝！</p>
      <p className="guide-ps">Made with love, by 臭臭.</p>
      <button type="button" className="button primary" onClick={close}>开始探索 →</button>
    </>
  );
}
