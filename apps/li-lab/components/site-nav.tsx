"use client";

import { useWorkspace } from "./workspace-store";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";

const links = [
  ["Research", "/research"],
  ["Methods", "/methods"],
  ["Analysis", "/analysis"],
  ["Updates", "/updates"],
  ["About", "/about"]
] as const;

function NavPending() {
  const { pending } = useLinkStatus();
  return pending ? <span aria-hidden="true" className="nav-pending" /> : null;
}

export function SiteNav() {
  const pathname = usePathname();
  const menu = useRef<HTMLElement>(null);
  const current = links.find(([, href]) => pathname.startsWith(href))?.[0]
    ?? (pathname === "/login" ? "Workspace" : "Home");
  const { user } = useWorkspace();
  const account = <Link href="/login" aria-current={pathname === "/login" ? "page" : undefined}>{user && user.id !== "demo-owner" ? "Account" : "Sign in"}<NavPending /></Link>;
  const items = links.filter(([, href]) => user?.role === "admin" || !["/analysis", "/updates"].includes(href)).map(([label, href]) => (
    <Link key={href} href={href} aria-current={label === current ? "page" : undefined}>
      {label}<NavPending />
    </Link>
  ));
  return (
    <header className="site-nav">
      <Link className="wordmark" href="/" aria-label="Li Lab — return to homepage">
        Li Lab<NavPending />
      </Link>
      <nav className="desktop-links" aria-label="Primary navigation">{items}{account}</nav>
      <button className="menu-trigger" popoverTarget="mobile-menu" aria-label={`Menu · ${current}`}>
        {current}
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22">
          <path d="M1 8h20M1 14h20" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      <nav key={pathname} ref={menu} id="mobile-menu" popover="auto" aria-label="Mobile navigation"
        onClick={(event) => { if ((event.target as Element).closest("a")) menu.current?.hidePopover(); }}>
        {items}
        {account}
      </nav>
    </header>
  );
}
