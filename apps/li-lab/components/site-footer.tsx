"use client";

import Link from "next/link";

export function SiteFooter() {
  const replayBirthdayGift = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const url = new URL(window.location.href);
    url.searchParams.set("birthday", "1");
    window.history.replaceState(null, "", url);
    window.dispatchEvent(new Event("li-lab:replay-birthday-gift"));
  };

  return (
    <footer className="site-footer">
      <span>LEARN, THINK, CREATE</span>
      <span className="footer-meta">
        <button type="button" lang="zh-CN" className="footer-replay tour-replay" onClick={() => window.dispatchEvent(new Event("li-lab:replay-tour"))}>重新查看使用指引</button>
        <Link className="footer-replay" href="/?birthday=1" onClick={replayBirthdayGift}>REOPEN BIRTHDAY GIFT</Link>
        <Link href="/login">MANAGE WORKSPACE</Link>
        <span className="mono">LI LAB · SINGAPORE · 2026</span>
      </span>
    </footer>
  );
}
