# Li Lab · 邮箱登录启用清单

先在独立的 Supabase 测试项目验证，不要把本地开发服务连接到生产数据库。未配置 Supabase 的开发环境保留演示工作区，不能发送验证码；生产缺配置时不开放受保护功能。

1. 备份数据库，核对已有 GitHub 站主 UID、成员及 RLS。新库先执行 `supabase/schema.sql`，已有库不重跑。已有库应已应用两份 Analysis 上传迁移。核对 OWNER_GITHUB_ID 与迁移中回填的 GitHub ID 后，执行一次 [邮箱权限迁移](../supabase/migrations/20270101000100_email_access.sql)。先检查旧库是否另有向成员开放的策略；如有，先处理，避免宽泛策略叠加。
2. 在本地 .env.local 或 Vercel 对应环境配置 .env.example 中的 Supabase URL、公开 key、服务端 service role 和 OWNER_GITHUB_ID。禁止将 service role 放入公开变量。保留 GitHub OAuth 设置，允许正确的站点 /auth/callback 回调。只启用 GitHub 与 Email 两种提供商，关闭手动关联身份。启用 Email、Confirm email，禁止未验证邮箱直接登录。先确认旧版站主专用部署已下线，再开放新注册。
3. 配置发件域名和 [自定义 SMTP](https://supabase.com/docs/guides/auth/auth-smtp)，密钥只填在 Supabase 控制台。按[邮箱 OTP 文档](https://supabase.com/docs/guides/auth/auth-email-passwordless)将 Confirm signup 和 Magic Link 两个模板都改为数字码，例如：

   `<p>你的 Li Lab 验证码：<strong>{{ .Token }}</strong></p><p>请勿转发；若非本人操作请忽略。</p>`

   登录和找回密码都用邮箱 OTP，找回不注册新用户。建议配置 6 至 8 位、10 分钟有效期、60 秒重发间隔、项目级发件限流和供应商预算告警；前端倒计时不是防刷措施。若启用 CAPTCHA，需另外接入客户端挑战组件。
4. 邮件模板与发件通道就绪后，在 Supabase SQL Editor 执行 `update public.login_settings set email_ready = true where singleton;`。设置 false 可暂停展示邮箱入口（不等于在 Supabase 禁用认证）。通过 /login → 站主 GitHub 登录 → Account → 管理员邮箱白名单，可添加、更新备注、移除。只使用已验证的完整邮箱匹配，不按域名放行。即使关联同一账号，邮箱会话也不能管理白名单。若站主需要通过邮箱使用管理员功能，将该邮箱也列入白名单。
5. 用原设备原域名登录站主 GitHub，点击“导入本机历史笔记”。旧数据保留，历史发布内容导入后需重新确认发布；共享设备可在核实备份后自行清理浏览器旧数据。工作区管理员可以只读查看所有笔记、回收站和保留期内的分析结果。只有作者能编辑自己的笔记；仅管理员可发布自己的文章。Updates 共用一份。
6. 测试两个独立邮箱：注册、验证码与密码登录、重置后旧密码失效、退出、跨设备草稿、不同账号隔离、白名单增删和同会话撤权、管理员上传与删除、GitHub 回调。通过后再推广到生产。回退前先关闭新注册，保留数据及限制性 RLS；不要直接恢复允许所有成员读写的旧策略。
