<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    rows: string[][]
    headers?: string[]
    title?: string
  }>(),
  {
    headers: () => ['餐厅里', 'Flutter / Dart', 'SwiftUI', 'RxSwift'],
    title: '概念对照'
  }
)

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const fmt = (s: string) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>')

const cells = computed(() => props.rows.map((r) => r.map(fmt)))
</script>

<template>
  <div class="cmp">
    <div class="cmp-title">{{ title }}</div>
    <div class="cmp-scroll">
      <table class="cmp-table">
        <thead>
          <tr>
            <th v-for="(h, i) in headers" :key="i" :class="`col-${i}`">{{ h }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(r, ri) in cells" :key="ri">
            <td
              v-for="(c, ci) in r"
              :key="ci"
              :class="`col-${ci}`"
              :data-label="headers[ci]"
              v-html="c"
            />
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
