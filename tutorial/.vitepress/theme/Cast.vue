<script setup lang="ts">
const cast = [
  { icon: '🧑', role: '顾客', is: '用户', note: '点击、输入、滑动：一切需求的源头' },
  { icon: '📋', role: '点菜单', is: 'Widget / View', note: '只描述“我要什么”，轻、不可变、随时重写' },
  { icon: '🙋', role: '服务员', is: '事件回调 / Action', note: '接住顾客的动作，转告给领班或后厨' },
  { icon: '🧑‍💼', role: '领班', is: 'State / @State / ViewModel', note: '记着每张桌子现在的情况' },
  { icon: '👨‍🍳', role: '后厨', is: '数据层：网络、数据库、计算', note: '慢，但能做出真正的菜' },
  { icon: '🎫', role: '取餐小票', is: 'Future / async / Single', note: '一次性的结果承诺' },
  { icon: '🍣', role: '传菜带', is: 'Stream / Observable', note: '一道接一道、持续不断的结果' },
  { icon: '📢', role: '店内公告栏', is: 'InheritedWidget / @Environment', note: '全店共享，抬头就能看' }
]
</script>

<template>
  <div class="cast">
    <div v-for="c in cast" :key="c.role" class="cast-card">
      <div class="cast-icon">{{ c.icon }}</div>
      <div class="cast-main">
        <div class="cast-role">{{ c.role }}</div>
        <div class="cast-is">= {{ c.is }}</div>
        <div class="cast-note">{{ c.note }}</div>
      </div>
    </div>
  </div>
</template>
