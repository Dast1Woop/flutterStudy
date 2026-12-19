<script setup lang="ts">
import { withBase } from 'vitepress'

const chapters = [
  { t: '1. 开店准备', d: '三种经营哲学、第一个应用', l: '/intro/overview' },
  { t: '2. Widget：点菜单', d: 'build、布局、列表与主题', l: '/widget/basics' },
  { t: '3. 状态管理：桌台与账本', d: 'setState、回调、.of、Provider、生命周期', l: '/state/stateless-stateful' },
  { t: '4. Riverpod 详解：中央厨房', d: 'Provider、Notifier、AsyncValue、family、代码生成、测试、点餐实战', l: '/riverpod/intro' },
  { t: '5. 异步与响应式：后厨出餐', d: 'Future、Stream、冷热流、运算符', l: '/async/future' },
  { t: '6. 进阶', d: '导航、Cupertino、动画、测试', l: '/advanced/navigation' },
  { t: '附录', d: '速查表、常见坑、学习路线', l: '/appendix/cheatsheet' }
]
</script>

<template>
  <div class="chapter-grid">
    <a v-for="c in chapters" :key="c.l" :href="withBase(c.l)">
      {{ c.t }}<small>{{ c.d }}</small>
    </a>
  </div>
</template>
