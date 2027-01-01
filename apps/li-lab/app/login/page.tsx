import Link from "next/link";
import { safeNextPath } from "@/lib/auth";
import { createSupabaseServiceClient, currentUser, hasSupabaseConfig, hasSupabaseServiceConfig } from "@/lib/server/supabase";
import { AccessList, ImportLocalNotes } from "./access";
import { EmailLogin } from "./email-login";
import "./login.css";

export default async function LoginPage({ searchParams }: {
  searchParams: Promise<{ error?: string; next?: string; signedOut?: string; updated?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next, "/methods");
  const configured = hasSupabaseConfig();
  const user = configured ? await currentUser() : null;
  const ready = !user && configured && hasSupabaseServiceConfig()
    ? (await createSupabaseServiceClient().from("login_settings").select("email_ready").single()).data?.email_ready === true
    : false;
  return <main className="login-page">
    <section className="login-card" lang="zh-CN">
      <div className="eyebrow">LI LAB · {user ? user.role : "RESEARCH WORKSPACE"}</div>
      <h1>{user ? "Your account" : "Welcome to Li Lab"}</h1>
      {params.error && <p role="alert" className="auth-message error">GitHub 登录失败，请使用站主账号重试。</p>}
      {params.signedOut && <p role="status">已退出登录。</p>}
      {user ? <>
        {params.updated && <p role="status">密码已更新。</p>}
        <Link className="button primary" href="/methods/drafts">我的笔记 →</Link>
        {user.role === "admin" && <Link className="text-link" href="/workspace">查看工作区全部笔记和分析 →</Link>}
        {user.canManageAccess && <><AccessList /><ImportLocalNotes /></>}
        <details><summary>设置或修改密码</summary><EmailLogin next={next} configured account /></details>
        <form action="/auth/signout" method="post"><button className="button ghost">退出登录</button></form>
      </> : <>
        {!configured || ready ? <EmailLogin next={next} configured={configured} /> :
          <p>邮箱登录即将开放。你可以先浏览周报和公开笔记。</p>}
        {configured ? <a className={ready ? "login-secondary" : "button primary"} href={`/auth/github?next=${encodeURIComponent(next)}`}>站主 · GitHub 登录 ↗</a>
          : <p>尚未配置 Supabase，邮箱登录未启用。{process.env.NODE_ENV === "development" && <Link href={next} className="text-link">进入本地预览 →</Link>}</p>}
      </>}
    </section>
    <Link className="login-secondary" href="/">← Li Lab</Link>
  </main>;
}
