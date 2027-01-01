import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EmailLogin } from "@/app/login/email-login";

const auth = vi.hoisted(() => ({
  signInWithOtp: vi.fn(), verifyOtp: vi.fn(), signInWithPassword: vi.fn()
}));
vi.mock("@/lib/supabase-browser", () => ({ getSupabaseBrowserClient: () => ({ auth }) }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

function start() {
  render(<EmailLogin next="/methods" configured />);
  fireEvent.change(screen.getByPlaceholderText("you@example.com"), { target: { value: "Reader@Example.org" } });
  auth.signInWithOtp.mockResolvedValue({ error: null });
  auth.verifyOtp.mockResolvedValue({ data: { session: {}, user: {
    created_at: new Date().toISOString(), user_metadata: {}
  } }, error: null });
}
function click(name: string) { fireEvent.click(screen.getByRole("button", { name })); }

describe("email login", () => {
  it("allows registration, limits repeat requests and offers an optional password", async () => {
    start();
    click("获取验证码");
    expect(await screen.findByText(/60s/)).toBeDisabled();
    expect(auth.signInWithOtp).toHaveBeenCalledWith({ email: "reader@example.org", options: { shouldCreateUser: true } });
    fireEvent.change(screen.getByPlaceholderText("输入邮件中的验证码"), { target: { value: "123456" } });
    click("登录 →");
    expect(await screen.findByText("稍后再说")).toHaveAttribute("href", "/methods");
    expect(auth.verifyOtp).toHaveBeenCalledWith({ email: "reader@example.org", token: "123456", type: "email" });
  });
  it("retains email between tabs and never auto-registers a password reset", async () => {
    start();
    click("密码登录");
    click("忘记密码？");
    click("获取验证码");
    await screen.findByText(/若该邮箱已注册/);
    expect(auth.signInWithOtp).toHaveBeenCalledWith({ email: "reader@example.org", options: { shouldCreateUser: false } });
    fireEvent.change(screen.getByPlaceholderText("输入邮件中的验证码"), { target: { value: "12345678" } });
    click("验证邮箱 →");
    expect(await screen.findByText("设置新密码")).toBeInTheDocument();
  });
  it("keeps errors generic and stops duplicate submits", async () => {
    start();
    click("密码登录");
    auth.signInWithPassword.mockResolvedValue({ error: { status: 400 } });
    fireEvent.change(screen.getByPlaceholderText("输入密码"), { target: { value: "example-only" } });
    click("登录 →");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("邮箱或密码不正确"));
    expect(auth.signInWithPassword).toHaveBeenCalledOnce();
  });
});
