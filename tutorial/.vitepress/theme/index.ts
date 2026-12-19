import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import Compare from './Compare.vue'
import Story from './Story.vue'
import Cast from './Cast.vue'
import Try from './Try.vue'
import Chapters from './Chapters.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('Compare', Compare)
    app.component('Story', Story)
    app.component('Cast', Cast)
    app.component('Try', Try)
    app.component('Chapters', Chapters)
  }
} satisfies Theme
