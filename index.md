---
# https://vitepress.dev/reference/default-theme-home-page
layout: home
markdownStyles: false

hero:
  name: "龙吟博客"
  text: "个人技术博客"
  tagline: <span class="hello" aria-hidden="true">👋</span> 欢迎来到龙吟工作室，记录前端、Linux 与开发工具实践
  image:
    src: /head.webp
    alt: 龙吟博客头像
  actions:
    - theme: brand
      text: 浏览文章
      link: "#explore"
    - theme: alt
      text: 龙吟工作室
      link: https://www.longyinstudio.cn/
    - theme: alt
      text: GitHub
      link: https://github.com/LongYinStudio
---

<script setup>
import HomeShowcase from './.vitepress/theme/components/HomeShowcase.vue'
</script>

<HomeShowcase />

<style>
.hello {
  font-size: 1.4rem;
  display: inline-block;
  transform-origin: 70% 70%;
}

@media (prefers-reduced-motion: no-preference) {
  .hello {
    animation: hi 2.6s infinite;
  }
}

@keyframes hi {
  0%, 50%, 100% {
    transform: rotate(0deg);
  }
  10%, 30% {
    transform: rotate(-10deg);
  }
  20% {
    transform: rotate(12deg);
  }
  40% {
    transform: rotate(9deg);
  }
}
</style>
