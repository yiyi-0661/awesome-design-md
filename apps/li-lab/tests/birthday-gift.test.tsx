import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BirthdayGift } from "@/components/birthday-gift";
import { SiteFooter } from "@/components/site-footer";

describe("BirthdayGift", () => {
  beforeEach(() => {
    let store: Record<string, string> = {};
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => store[key] ?? null,
        setItem: (key: string, value: string) => { store[key] = value; },
        removeItem: (key: string) => { delete store[key]; },
        clear: () => { store = {}; }
      }
    });
    window.localStorage.clear();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    document.body.classList.remove("birthday-gift-open");
  });

  it("opens automatically on a first visit and completes the birthday ritual", async () => {
    render(<BirthdayGift />);
    act(() => vi.advanceTimersByTime(0));
    expect(screen.getByRole("button", { name: "Open your birthday gift" })).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Open your birthday gift" }));
      await Promise.resolve();
    });
    act(() => vi.advanceTimersByTime(1500));
    expect(screen.getByRole("button", { name: "Blow out the birthday candle" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Blow out the birthday candle" }));
    expect(screen.getByText("生日快乐，宝宝蛋")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Enter Li Lab/ }));
    vi.advanceTimersByTime(760);
    expect(window.localStorage.getItem("li-lab-birthday-gift-v1")).toBe("opened");
  });

  it("can be replayed from the site-wide event", async () => {
    window.localStorage.setItem("li-lab-birthday-gift-v1", "opened");
    render(<BirthdayGift />);
    act(() => vi.advanceTimersByTime(0));
    expect(screen.queryByRole("button", { name: "Open your birthday gift" })).not.toBeInTheDocument();
    await act(async () => {
      window.dispatchEvent(new Event("li-lab:replay-birthday-gift"));
      await Promise.resolve();
    });
    expect(screen.getByRole("button", { name: "Open your birthday gift" })).toBeInTheDocument();
  });

  it("honors the explicit birthday replay URL even after the first visit", () => {
    window.localStorage.setItem("li-lab-birthday-gift-v1", "opened");
    window.history.pushState({}, "", "/?birthday=1");
    render(<BirthdayGift />);
    act(() => vi.advanceTimersByTime(0));
    expect(screen.getByRole("button", { name: "Open your birthday gift" })).toBeInTheDocument();
    window.history.replaceState({}, "", "/");
  });

  it("reopens immediately from the footer without a page refresh", async () => {
    window.localStorage.setItem("li-lab-birthday-gift-v1", "opened");
    render(<><BirthdayGift /><SiteFooter /></>);
    act(() => vi.advanceTimersByTime(0));
    expect(screen.queryByRole("button", { name: "Open your birthday gift" })).not.toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole("link", { name: "REOPEN BIRTHDAY GIFT" }));
      await Promise.resolve();
    });

    expect(window.location.search).toBe("?birthday=1");
    expect(screen.getByRole("button", { name: "Open your birthday gift" })).toBeInTheDocument();
    window.history.replaceState({}, "", "/");
  });
});
