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
      <span className="footer-meta"><Link className="footer-replay" href="/?birthday=1" onClick={replayBirthdayGift}>REOPEN BIRTHDAY GIFT</Link><Link href="/login">MANAGE WORKSPACE</Link><span className="mono">LI LAB · SINGAPORE · 2026</span></span>
    </footer>
  );
}
