<script setup lang="ts">
withDefaults(defineProps<{ title?: string; icon?: string }>(), {
  title: '餐厅故事',
  icon: '🍽️'
})
</script>

<template>
  <aside class="story">
    <div class="story-head">
      <span class="story-icon">{{ icon }}</span>
      <span class="story-title">{{ title }}</span>
    </div>
    <div class="story-body"><slot /></div>
  </aside>
</template>
