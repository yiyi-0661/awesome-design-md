export type TourStep = {
  section: string;
  title: string;
  text: string;
  target: string;
  path?: string;
  nav?: boolean;
};

const home = {
  section: "Li Lab", title: "你的科研首页", target: ".wordmark",
  text: "无论逛到哪里，点左上角的 Li Lab 就能回到首页。点 Begin exploring，去看最新周报。"
};

function entry(section: string, title: string, text: string): TourStep {
  return { section, title, text, nav: true, target: `.desktop-links a[href="/${section.toLowerCase()}"]` };
}

export function tourSteps(privateAccess: boolean, stayHere: boolean): TourStep[] {
  const access = privateAccess ? "" : "用授权的 GitHub 账号登录后，";
  const updates = entry("Updates", "定制你的论文推送", access + "在 Updates 添加关键词，选好推送日期和篇数，点 Save settings 保存。");
  const analysis = entry("Analysis", "你的论文阅读助手", access + "在 Analysis 选择一篇文字版 PDF，梳理核心方法、溯源文献和相关论文。");
  const methods = entry("Methods", "留住每一点灵感", access + "点 Write a new note 写下灵感。草稿保存在当前浏览器，点 DRAFTS 就能接着写。");
  const about = entry("About", "认识 Li Lab", "在 About 里，你可以看到 Li Lab 的网站介绍，了解它如何陪你学习、思考和创造。");

  // Don't navigate away from an editor, upload, settings form or sign-in callback.
  if (stayHere) return [
    home,
    entry("Research", "发现感兴趣的论文", "在 Archive 按日期选周报，点 Contents 定位论文，再点标题读原文。"),
    updates, analysis, methods,
    { section: "Workspace", title: "你的工作区", target: '.footer-meta a[href="/login"]',
      text: "从页脚 Manage workspace 查看登录状态。想再逛一遍，点旁边的「重新查看使用指引」。" },
    about
  ];

  return [
    home,
    { section: "Research", title: "翻阅每一期周报", path: "/research", target: ".issue-list-link.active, .issue-picker summary",
      text: "最近的周报排在最前面。在 Archive 里选一个日期，就能读到那一期的论文摘要。" },
    { section: "Research", title: "找到想读的那一篇", path: "/research", target: ".brief-index button",
      text: "点 Contents 展开本期目录，选一篇跳到解读。想看原文，点论文标题就好。" },
    privateAccess ? { ...updates, nav: false, path: "/updates", target: ".topic-composer",
      text: "输入研究方向，点 Add topic。往下选推送日期和篇数，点 Save settings，下次推送就按你的选择来。" } : updates,
    privateAccess ? { ...analysis, nav: false, path: "/analysis", target: ".analysis-sidebar .dropzone",
      text: "点 Browse files 选一篇文字版 PDF，就能梳理核心方法、溯源文献和相关论文。分析后还可以生成笔记草稿。" } : analysis,
    { ...methods, nav: false, path: "/methods", target: '.methods-page a[href="/methods/drafts?new=1"]' },
    { ...about, nav: false, path: "/about", target: ".about-copy p" }
  ];
}
