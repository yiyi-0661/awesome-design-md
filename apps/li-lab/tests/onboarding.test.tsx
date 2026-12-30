import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BirthdayGift } from "@/components/birthday-gift";
import { Onboarding } from "@/components/onboarding";
import { SiteFooter } from "@/components/site-footer";
import { tourSteps } from "@/components/tour-steps";
import { placeNote } from "@/components/tour-position";

const route = vi.hoisted(() => ({ path: "/", replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => route, usePathname: () => route.path }));
vi.mock("@/components/workspace-store", () => ({ useWorkspace: () => ({ canPreviewWorkspace: false }) }));

function click(name: RegExp) {
  fireEvent.click(screen.getByRole("button", { name }));
}

function mount() {
  const view = render(<><Onboarding /><SiteFooter /></>);
  act(() => vi.advanceTimersByTime(0));
  return view;
}

describe("graduation welcome", () => {
  beforeEach(() => {
    route.path = "/";
    route.replace.mockReset();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const memory = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (key: string) => memory.get(key), setItem: (key: string, value: string) => memory.set(key, value) });
    vi.stubGlobal("scrollTo", vi.fn());
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    Object.assign(HTMLDialogElement.prototype, {
      showModal(this: HTMLDialogElement) { this.open = true; },
      close(this: HTMLDialogElement) { this.open = false; }
    });
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("waits for the birthday scene to exit and never stacks the two dialogs", () => {
    render(<BirthdayGift><Onboarding /></BirthdayGift>);
    act(() => vi.advanceTimersByTime(0));
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    click(/Open your birthday/);
    act(() => vi.advanceTimersByTime(2300));
    click(/Blow out/);
    click(/Enter Li Lab/);
    act(() => vi.advanceTimersByTime(759));
    expect(screen.queryByText(/恭喜小宝/)).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    act(() => vi.advanceTimersByTime(0));
    expect(screen.getByRole("dialog", { name: /恭喜小宝/ })).toBeInTheDocument();
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
  });

  it("only auto-opens once, replays on demand and supports Escape and skip", () => {
    const view = mount();
    click(/我自己探索/);
    view.unmount();
    mount();
    expect(screen.queryByRole("dialog")).toBeNull();
    click(/重新查看使用指引/);
    click(/带我逛逛/);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    click(/重新查看使用指引/);
    click(/带我逛逛/);
    click(/跳过/);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("preserves the editor route through all seven steps, including back and finish", () => {
    route.path = "/methods/drafts";
    mount();
    click(/带我逛逛/);
    const arrow = (key: string) => fireEvent.keyDown(screen.getByRole("dialog"), { key });
    arrow("ArrowRight");
    expect(screen.getByText(/02 \/ 07/)).toBeInTheDocument();
    arrow("ArrowLeft");
    expect(screen.getByText(/01 \/ 07/)).toBeInTheDocument();
    for (let i = 1; i < 7; i++) click(/下一步/);
    expect(screen.getByText("07 / 07 · About")).toBeInTheDocument();
    expect(screen.getByText(/网站介绍/)).toBeInTheDocument();
    click(/完成/);
    expect(screen.getByText(/科研加油/)).toBeInTheDocument();
    click(/开始探索/);
    expect(route.replace).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("only visits protected pages for the workspace owner", () => {
    const guest = tourSteps(false, false);
    expect(guest.filter(step => step.nav).map(step => step.section)).toEqual(["Updates", "Analysis"]);
    expect(guest.every(step => !step.path || ["/research", "/methods", "/about"].includes(step.path))).toBe(true);
    expect(guest.at(-1)).toMatchObject({ section: "About", path: "/about", target: ".about-copy p" });
    expect(tourSteps(true, false).map(step => step.path)).toEqual([undefined, "/research", "/research", "/updates", "/analysis", "/methods", "/about"]);
    expect(tourSteps(true, true).every(step => !step.path)).toBe(true);
  });

  it.each([
    [375, 667, 22, 264, 330, 52],
    [320, 568, 17, 80, 282, 256],
    [667, 320, 24, 68, 180, 40],
    [1280, 720, 1120, 30, 65, 32],
    [390, 844, 22, 774, 170, 40]
  ])("keeps the spotlight clear on %i × %i", (width, height, x, y, w, h) => {
    const anchor = new DOMRect(x, y, w, h);
    const cardWidth = Math.min(350, width - 28);
    const { left, top, limit } = placeNote(anchor, cardWidth, 260, { width, height });
    const bottom = top + Math.min(limit, 260);
    expect(left).toBeGreaterThanOrEqual(14);
    expect(left + cardWidth).toBeLessThanOrEqual(width - 14);
    expect(top).toBeGreaterThanOrEqual(14);
    expect(bottom).toBeLessThanOrEqual(height - 14);
    expect(top > anchor.bottom || bottom < anchor.top || left > anchor.right || left + cardWidth < anchor.left).toBe(true);
  });
});
