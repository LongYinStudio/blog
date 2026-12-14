import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import BOARD from "../catalogue/BOARD";
import CSS from "../catalogue/CSS";
import HTML from "../catalogue/HTML";
import IDE from "../catalogue/IDE";
import JS from "../catalogue/JS";
import LINUX from "../catalogue/LINUX";
import OTHERS from "../catalogue/OTHERS";
import VUE from "../catalogue/VUE";

export interface PostItem {
  title: string;
  link: string;
  category: string;
  categoryKey: string;
  date: string;
  timestamp: number;
  excerpt: string;
}

export interface CategoryGroup {
  key: string;
  title: string;
  description: string;
  count: number;
  firstLink: string;
  items: { text: string; link: string }[];
}

export interface PostsData {
  totalCount: number;
  recentPosts: PostItem[];
  categories: CategoryGroup[];
}

declare const data: PostsData;
export { data };

const ROOT_DIR = process.cwd();

const CATEGORY_DEFS = [
  {
    key: "JS",
    title: "JavaScript",
    description: "DOM 观察器、异步取消、滚动与交互实践",
    items: JS,
  },
  {
    key: "CSS",
    title: "CSS",
    description: "布局模型、包含块与视觉样式技巧",
    items: CSS,
  },
  {
    key: "HTML",
    title: "HTML",
    description: "表单输入体验、下载与图片懒加载细节",
    items: HTML,
  },
  {
    key: "VUE",
    title: "Vue",
    description: "Vue 生态与组件开发笔记",
    items: VUE,
  },
  {
    key: "LINUX",
    title: "Linux",
    description: "Arch Linux 运维、系统调优与问题排查",
    items: LINUX,
  },
  {
    key: "IDE",
    title: "IDE 与编辑器",
    description: "VS Code、IDEA 与 Neovim 插件配置",
    items: IDE,
  },
  {
    key: "BOARD",
    title: "开发板",
    description: "嵌入式网络、热点与硬件折腾记录",
    items: BOARD,
  },
  {
    key: "OTHERS",
    title: "其他",
    description: "数据库容器、Git 规范、终端录制与工程工具",
    items: OTHERS,
  },
];

function resolveMarkdownPath(link: string): string {
  const clean = link.replace(/^\//, "");
  const withExt = clean.endsWith(".md") ? clean : `${clean}.md`;
  return path.resolve(ROOT_DIR, withExt);
}

function normalizeRoute(link: string): string {
  const withoutExt = link.replace(/\.(md|html)$/i, "");
  return `${withoutExt}.html`;
}

function getPostTimestamp(filePath: string): number {
  try {
    const iso = execFileSync(
      "git",
      ["log", "-1", "--format=%aI", "--", filePath],
      { cwd: ROOT_DIR, encoding: "utf-8" }
    ).trim();
    if (iso) {
      const time = Date.parse(iso);
      if (!Number.isNaN(time)) {
        return time;
      }
    }
  } catch {
    // Fall back to filesystem mtime when git history is unavailable.
  }

  try {
    return fs.statSync(filePath).mtimeMs;
  } catch {
    return 0;
  }
}

function formatDate(timestamp: number): string {
  if (!timestamp) {
    return "";
  }
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(timestamp));
}

function extractExcerpt(filePath: string): string {
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    const lines = raw
      .replace(/^---[\s\S]*?---\s*/, "")
      .split("\n")
      .map((line) => line.trim());

    const quoteLine = lines.find(
      (line) => line.startsWith(">") && line.replace(/^>+\s*/, "").length > 6
    );
    const candidate =
      quoteLine?.replace(/^>+\s*/, "") ??
      lines.find(
        (line) =>
          line.length > 0 &&
          !line.startsWith("#") &&
          !line.startsWith("```") &&
          !line.startsWith(":::") &&
          !line.startsWith("|") &&
          !line.startsWith("![") &&
          !line.startsWith("<")
      ) ??
      "";

    const plain = candidate
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[`*_~]/g, "")
      .replace(/<[^>]+>/g, "")
      .trim();

    if (plain.length <= 72) {
      return plain;
    }
    return `${plain.slice(0, 70)}…`;
  } catch {
    return "";
  }
}

export default {
  watch: [
    "../../HTML/*.md",
    "../../CSS/*.md",
    "../../JS/*.md",
    "../../VUE/*.md",
    "../../IDE/*.md",
    "../../LINUX/*.md",
    "../../BOARD/*.md",
    "../../OTHERS/*.md",
    "../catalogue/*.ts",
  ],
  load(): PostsData {
    const allPosts: PostItem[] = [];
    const categories: CategoryGroup[] = CATEGORY_DEFS.map((cat) => {
      const normalizedItems = cat.items.map((item) => ({
        text: item.text,
        link: normalizeRoute(item.link),
      }));

      for (const item of cat.items) {
        const filePath = resolveMarkdownPath(item.link);
        const timestamp = getPostTimestamp(filePath);
        allPosts.push({
          title: item.text,
          link: normalizeRoute(item.link),
          category: cat.title,
          categoryKey: cat.key,
          date: formatDate(timestamp),
          timestamp,
          excerpt: extractExcerpt(filePath),
        });
      }

      return {
        key: cat.key,
        title: cat.title,
        description: cat.description,
        count: normalizedItems.length,
        firstLink: normalizedItems[0]?.link ?? "/",
        items: normalizedItems,
      };
    });

    const recentPosts = [...allPosts]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 6);

    return {
      totalCount: allPosts.length,
      recentPosts,
      categories,
    };
  },
};
