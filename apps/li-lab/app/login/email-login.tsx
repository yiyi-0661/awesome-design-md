"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

type Mode = "code" | "password" | "recover" | "profile" | "reset";

export function EmailLogin({ next, configured, account = false }: { next: string; configured: boolean; account?: boolean }) {
  const [mode, setMode] = useState<Mode>(account ? "reset" : "code");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const [feedback, setFeedback] = useState("");
  const setting = mode === "profile" || mode === "reset";
  const otp = mode === "code" || mode === "recover";
  const address = email.trim().toLowerCase();

  useEffect(() => {
    if (!remaining) return;
    const timer = window.setTimeout(() => setRemaining(remaining - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [remaining]);

  function switchTo(value: Mode) {
    setMode(value);
    setToken("");
    setPassword("");
    setFeedback("");
    setVisible(false);
  }

  async function submit(send: boolean) {
    if (!configured || busy || (send && remaining)) return;
    setBusy(true);
    setFeedback("");
    try {
      const auth = getSupabaseBrowserClient().auth;
      if (send) {
        const { error } = await auth.signInWithOtp({ email: address, options: { shouldCreateUser: mode === "code" } });
        if (error && (mode !== "recover" || error.status === 429 || !error.status || error.status >= 500)) throw error;
        setRemaining(60);
        setToken("");
        setFeedback(mode === "recover" ? "若该邮箱已注册，验证码会发送至你的邮箱。" : "请查收验证码，也可以检查垃圾邮件。");
        return;
      }
      if (setting) {
        const { error } = await auth.updateUser({
          ...(password ? { password } : {}),
          ...(mode === "profile" ? { data: { nickname: nickname.trim(), profileSet: true } } : {})
        });
        if (error) throw error;
        if (password) {
          const { error: logoutError } = await auth.signOut({ scope: "others" });
          if (logoutError) { setFeedback("密码已更新，请在其他设备手动退出。"); return; }
        }
      } else if (otp) {
        const { data, error } = await auth.verifyOtp({ email: address, token: token.trim(), type: "email" });
        if (error || !data.session) throw error;
        if (mode === "recover") return switchTo("reset");
        if (!data.user?.user_metadata?.profileSet && data.user?.created_at &&
            Date.now() - Date.parse(data.user.created_at) < 10 * 60_000) return switchTo("profile");
      } else {
        const { error } = await auth.signInWithPassword({ email: address, password });
        if (error) throw error;
      }
      window.location.assign(account ? "/login?updated=1" : next);
    } catch (err) {
      const status = (err as {status?: number} | null)?.status;
      if (status === 429) setRemaining(60);
      setFeedback(status === 429 ? "请求太频繁，请稍后再试。" : send ? "验证码发送失败，请稍后重试。"
        : setting ? "保存失败，请使用不同的新密码或重新验证邮箱。"
        : otp ? "验证码无效或已过期，请重新获取。" : "邮箱或密码不正确，请重试。");
    } finally { setBusy(false); }
  }

  return <>
    {!setting && mode !== "recover" ? <div className="login-tabs">
      <button disabled={busy} aria-pressed={otp} onClick={() => switchTo("code")}>邮箱验证码</button>
      <button disabled={busy} aria-pressed={!otp} onClick={() => switchTo("password")}>密码登录</button>
    </div> : <div className="meta">{mode === "profile" ? "完善资料 · 可跳过" : mode === "recover" ? "验证邮箱以重置密码" : "设置新密码"}</div>}
    <form key={mode} onSubmit={event => {
      event.preventDefault();
      void submit(false);
    }}>
      {!setting && <label>邮箱地址
        <input type="email" required autoComplete="email" placeholder="you@example.com" value={email} disabled={busy}
          onChange={event => { setEmail(event.target.value); setToken(""); setFeedback(""); }} />
      </label>}
      {mode === "profile" && <label>昵称（可选）<input maxLength={40} autoComplete="nickname" value={nickname} onChange={e => setNickname(e.target.value)} /></label>}
      {otp ? <label>验证码
        <span className="login-input">
          <input required inputMode="numeric" autoComplete="one-time-code" maxLength={10} pattern="[0-9]{6,10}" placeholder="输入邮件中的验证码" value={token} onChange={e => setToken(e.target.value.trim())} />
          <button type="button" onClick={event => {
            if (event.currentTarget.form?.querySelector("input")?.reportValidity()) void submit(true);
          }} disabled={busy || remaining > 0 || !configured}>{remaining ? remaining + "s 后重发" : "获取验证码"}</button>
        </span>
      </label> : <label>{setting ? "新密码" : "密码"}
        <span className="login-input">
          <input type={visible ? "text" : "password"} autoComplete={setting ? "new-password" : "current-password"}
            required={mode !== "profile"} minLength={setting ? 8 : undefined} placeholder={setting ? "至少 8 位" : "输入密码"}
            value={password} onChange={e => setPassword(e.target.value)} />
          <button type="button" onClick={() => setVisible(!visible)}>{visible ? "隐藏" : "显示"}</button>
        </span>
      </label>}
      {mode === "password" && <button type="button" className="login-secondary" disabled={busy} onClick={() => switchTo("recover")}>忘记密码？</button>}
      {feedback && <p role="status">{feedback}</p>}
      <button className="button primary" type="submit" disabled={!configured || busy}>{busy ? "请稍候…" : setting ? "保存 →" : mode === "recover" ? "验证邮箱 →" : "登录 →"}</button>
      {mode === "code" && <p>首次验证后自动注册。管理员可查看站内笔记。</p>}
      {mode === "profile" && <a className="login-secondary" href={next}>稍后再说</a>}
      {mode === "recover" && <button type="button" disabled={busy} className="login-secondary" onClick={() => switchTo("password")}>返回登录</button>}
    </form>
  </>;
}
