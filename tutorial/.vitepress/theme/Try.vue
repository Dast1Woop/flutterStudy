<script setup lang="ts">
const props = withDefaults(defineProps<{ lang?: 'dart' | 'swift'; label?: string }>(), {
  lang: 'dart'
})
const urls = {
  dart: 'https://dartpad.dev/?channel=stable',
  swift: 'https://swiftfiddle.com/'
}
const names = { dart: 'DartPad', swift: 'SwiftFiddle' }
</script>

<template>
  <a class="try-btn" :href="urls[props.lang]" target="_blank" rel="noopener">
    {{ label ?? `在 ${names[props.lang]} 里试一试` }} »
  </a>
</template>
