<script setup lang="ts">
import { ref } from "vue";
import { withBase } from "vitepress";
import { data } from "../posts.data";

const copiedKey = ref<string>("");
const liveMessage = ref<string>("");
let timer: ReturnType<typeof setTimeout> | undefined;

const contacts = [
  { key: "qq", label: "QQ", value: "1606776851" },
  { key: "wechat", label: "WeChat", value: "JAVA1606776851" },
];

async function copyContact(key: string, label: string, value: string) {
  try {
    await navigator.clipboard.writeText(value);
    copiedKey.value = key;
    liveMessage.value = `${label} 号已复制：${value}`;
    clearTimeout(timer);
    timer = setTimeout(() => {
      copiedKey.value = "";
    }, 2000);
  } catch {
    liveMessage.value = `请手动复制 ${label}：${value}`;
  }
}
</script>

<template>
  <div id="explore" class="home-showcase">
    <section class="home-section">
      <div class="section-header">
        <div>
          <h2 class="section-title">最近更新</h2>
          <p class="section-subtitle">
            共收录 {{ data.totalCount }} 篇技术笔记，按最近更新时间排序
          </p>
        </div>
      </div>

      <div class="posts-grid">
        <article
          v-for="post in data.recentPosts"
          :key="post.link"
          class="post-card"
        >
          <div class="post-card__meta">
            <span class="post-card__tag">{{ post.category }}</span>
            <time v-if="post.date" class="post-card__date">{{ post.date }}</time>
          </div>
          <h3 class="post-card__title">
            <a :href="withBase(post.link)" class="post-card__link">
              {{ post.title }}
            </a>
          </h3>
          <p class="post-card__excerpt">
            {{ post.excerpt || "点击阅读完整笔记内容。" }}
          </p>
        </article>
      </div>
    </section>

    <section class="home-section">
      <div class="section-header">
        <div>
          <h2 class="section-title">专栏分类</h2>
          <p class="section-subtitle">按主题浏览各方向沉淀的踩坑记录与实践总结</p>
        </div>
      </div>

      <div class="categories-grid">
        <article
          v-for="cat in data.categories"
          :key="cat.key"
          class="category-card"
        >
          <header class="category-card__header">
            <h3 class="category-card__title">
              <a :href="withBase(cat.firstLink)" class="category-card__title-link">
                {{ cat.title }}
              </a>
            </h3>
            <span class="category-card__count">{{ cat.count }} 篇</span>
          </header>
          <p class="category-card__desc">{{ cat.description }}</p>
          <ul class="category-card__list">
            <li
              v-for="item in cat.items.slice(0, 3)"
              :key="item.link"
              class="category-card__item"
            >
              <a :href="withBase(item.link)" class="category-card__item-link">
                <span class="category-card__bullet" aria-hidden="true">→</span>
                <span class="category-card__item-text">{{ item.text }}</span>
              </a>
            </li>
          </ul>
        </article>
      </div>
    </section>

    <section class="home-section">
      <div class="section-header">
        <div>
          <h2 class="section-title">关于与友链</h2>
          <p class="section-subtitle">欢迎技术交流，文章如有疏漏也欢迎提 PR / Issue 一起完善</p>
        </div>
      </div>

      <div class="connect-grid">
        <div class="connect-card">
          <h3 class="connect-card__title">联系方式</h3>
          <p class="connect-card__desc">点击即可复制账号，注明来意更方便沟通。</p>
          <div class="contact-actions">
            <button
              v-for="c in contacts"
              :key="c.key"
              type="button"
              class="contact-btn"
              @click="copyContact(c.key, c.label, c.value)"
            >
              <span class="contact-btn__label">{{ c.label }}</span>
              <code class="contact-btn__value">{{ c.value }}</code>
              <span class="contact-btn__status">
                {{ copiedKey === c.key ? "已复制" : "复制" }}
              </span>
            </button>
          </div>
          <span class="visually-hidden" aria-live="polite">{{ liveMessage }}</span>
        </div>

        <div class="connect-card">
          <h3 class="connect-card__title">友情链接</h3>
          <p class="connect-card__desc">志同道合的朋友与个人站点。</p>
          <ul class="friend-list">
            <li>
              <a
                href="https://www.lollipoppp.com"
                target="_blank"
                rel="noopener noreferrer"
                class="friend-link"
              >
                <span class="friend-link__name">棒棒糖</span>
                <span class="friend-link__url">lollipoppp.com</span>
                <span class="friend-link__arrow" aria-hidden="true">↗</span>
              </a>
            </li>
            <li>
              <a
                href="https://www.longyinstudio.cn/"
                target="_blank"
                rel="noopener noreferrer"
                class="friend-link"
              >
                <span class="friend-link__name">龙吟工作室</span>
                <span class="friend-link__url">longyinstudio.cn</span>
                <span class="friend-link__arrow" aria-hidden="true">↗</span>
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home-showcase {
  max-inline-size: 1152px;
  margin-inline: auto;
  padding-inline: 24px;
  padding-block: 16px 48px;
  display: grid;
  gap: 56px;
}

@media (min-width: 640px) {
  .home-showcase {
    padding-inline: 48px;
  }
}

@media (min-width: 960px) {
  .home-showcase {
    padding-inline: 64px;
  }
}

.home-section {
  display: grid;
  gap: 20px;
}

.section-header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.section-title {
  margin: 0;
  border: 0;
  padding: 0;
  font-size: 1.375rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--vp-c-text-1);
}

.section-subtitle {
  margin: 6px 0 0;
  font-size: 0.9375rem;
  color: var(--vp-c-text-2);
}

/* Recent posts grid with subgrid row alignment */
.posts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
  gap: 16px;
}

.post-card {
  position: relative;
  grid-row: span 3;
  display: grid;
  grid-template-rows: auto auto 1fr;
  grid-template-rows: subgrid;
  gap: 10px;
  padding: 20px;
  border-radius: 14px;
  background-color: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  min-inline-size: 0;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease,
    box-shadow 0.2s ease;
}

@media (prefers-reduced-motion: no-preference) {
  .post-card {
    transition:
      border-color 0.2s ease,
      background-color 0.2s ease,
      box-shadow 0.2s ease,
      transform 0.2s ease;
  }

  .post-card:has(.post-card__link:hover) {
    transform: translateY(-2px);
  }
}

.post-card:has(.post-card__link:hover) {
  border-color: var(--vp-c-brand-1);
  background-color: var(--vp-c-bg-elv);
  box-shadow: var(--vp-shadow-2);
}

.post-card:has(.post-card__link:focus-visible) {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
  border-color: var(--vp-c-brand-1);
}

.post-card__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.post-card__tag {
  display: inline-flex;
  align-items: center;
  padding-inline: 10px;
  padding-block: 3px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--vp-c-brand-1);
  background-color: var(--vp-c-brand-soft);
}

.post-card__date {
  font-size: 0.8125rem;
  color: var(--vp-c-text-3);
  font-variant-numeric: tabular-nums;
}

.post-card__title {
  margin: 0;
  font-size: 1.0625rem;
  font-weight: 600;
  line-height: 1.4;
  color: var(--vp-c-text-1);
}

.post-card__link {
  color: inherit;
  text-decoration: none;
}

.post-card__link::after {
  content: "";
  position: absolute;
  inset: 0;
}

.post-card__link:focus-visible {
  outline: none;
}

.post-card__excerpt {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--vp-c-text-2);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  line-clamp: 2;
  overflow: clip;
}

/* Categories grid */
.categories-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
  gap: 16px;
}

.category-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 18px 20px;
  border-radius: 14px;
  background-color: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  min-inline-size: 0;
  transition: border-color 0.2s ease;
}

.category-card:hover {
  border-color: var(--vp-c-brand-2);
}

.category-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.category-card__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.category-card__title-link {
  color: inherit;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  min-block-size: 28px;
}

.category-card__title-link:hover {
  color: var(--vp-c-brand-1);
}

.category-card__title-link:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
  border-radius: 4px;
}

.category-card__count {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--vp-c-text-2);
  background-color: var(--vp-c-default-soft);
  padding-inline: 8px;
  padding-block: 2px;
  border-radius: 999px;
  white-space: nowrap;
}

.category-card__desc {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.55;
  color: var(--vp-c-text-2);
}

.category-card__list {
  list-style: none;
  margin: auto 0 0;
  padding: 8px 0 0;
  border-top: 1px solid var(--vp-c-divider);
  display: grid;
  gap: 4px;
}

.category-card__item-link {
  display: flex;
  align-items: center;
  gap: 6px;
  min-block-size: 28px;
  font-size: 0.8125rem;
  color: var(--vp-c-text-2);
  text-decoration: none;
  border-radius: 6px;
  padding-inline: 4px;
  transition:
    color 0.15s ease,
    background-color 0.15s ease;
}

.category-card__item-link:hover {
  color: var(--vp-c-brand-1);
  background-color: var(--vp-c-brand-soft);
}

.category-card__item-link:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 1px;
}

.category-card__bullet {
  color: var(--vp-c-text-3);
  flex-shrink: 0;
}

.category-card__item-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Connect & Friend links */
.connect-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
  gap: 16px;
}

.connect-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
  border-radius: 14px;
  background-color: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  min-inline-size: 0;
}

.connect-card__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.connect-card__desc {
  margin: 0;
  font-size: 0.875rem;
  color: var(--vp-c-text-2);
}

.contact-actions {
  display: grid;
  gap: 10px;
}

.contact-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  inline-size: 100%;
  min-block-size: 42px;
  padding: 8px 14px;
  border-radius: 10px;
  border: 1px solid var(--vp-c-divider);
  background-color: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 0.875rem;
  cursor: pointer;
  text-align: start;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease;
}

.contact-btn:hover {
  border-color: var(--vp-c-brand-1);
  background-color: var(--vp-c-bg-elv);
}

.contact-btn:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.contact-btn__label {
  font-weight: 600;
  color: var(--vp-c-text-2);
  min-inline-size: 56px;
}

.contact-btn__value {
  font-family: var(--vp-font-family-mono);
  font-size: 0.875rem;
  color: var(--vp-c-text-1);
  background: transparent;
  padding: 0;
}

.contact-btn__status {
  margin-inline-start: auto;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--vp-c-brand-1);
}

.friend-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 10px;
}

.friend-link {
  display: flex;
  align-items: center;
  gap: 10px;
  min-block-size: 42px;
  padding: 8px 14px;
  border-radius: 10px;
  border: 1px solid var(--vp-c-divider);
  background-color: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  text-decoration: none;
  font-size: 0.875rem;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease;
}

.friend-link:hover {
  border-color: var(--vp-c-brand-1);
  background-color: var(--vp-c-bg-elv);
}

.friend-link:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.friend-link__name {
  font-weight: 600;
}

.friend-link__url {
  color: var(--vp-c-text-3);
  font-size: 0.8125rem;
}

.friend-link__arrow {
  margin-inline-start: auto;
  color: var(--vp-c-brand-1);
}

.visually-hidden {
  position: absolute;
  clip-path: inset(50%);
  overflow: hidden;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  border: 0;
  white-space: nowrap;
}

@media (forced-colors: active) {
  .post-card,
  .category-card,
  .connect-card,
  .contact-btn,
  .friend-link {
    border: 1px solid CanvasText;
  }

  .post-card:has(.post-card__link:focus-visible),
  .contact-btn:focus-visible,
  .friend-link:focus-visible,
  .category-card__title-link:focus-visible,
  .category-card__item-link:focus-visible {
    outline: 2px solid Highlight;
  }
}
</style>
