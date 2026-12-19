import { defineConfig } from 'vitepress'

const sidebar = [
  {
    text: '1. 开店准备',
    items: [
      { text: '简介：一家餐厅，三种经营哲学', link: '/intro/overview' },
      { text: '第一个应用：开张营业', link: '/intro/first-app' }
    ]
  },
  {
    text: '2. Widget：点菜单',
    items: [
      { text: 'Widget 与 build', link: '/widget/basics' },
      { text: '布局：摆桌子', link: '/widget/layout' },
      { text: '列表与主题', link: '/widget/list-theme' }
    ]
  },
  {
    text: '3. 状态管理：桌台与账本',
    items: [
      { text: '有状态与无状态', link: '/state/stateless-stateful' },
      { text: 'setState：喊一声“换菜了”', link: '/state/setstate' },
      { text: '父组件管状态：领班与对讲机', link: '/state/parent-state' },
      { text: '.of(context)：店内公告栏', link: '/state/inherited' },
      { text: 'Provider / Bloc：中央厨房', link: '/state/provider-bloc' },
      { text: '生命周期：入座到离席', link: '/state/lifecycle' }
    ]
  },
  {
    text: '4. Riverpod 详解：中央厨房',
    items: [
      { text: '简介与安装', link: '/riverpod/intro' },
      { text: '六种 Provider：菜谱卡', link: '/riverpod/providers' },
      { text: 'Consumer 与 ref：对讲机', link: '/riverpod/consumer' },
      { text: 'Notifier：主厨与账本', link: '/riverpod/notifier' },
      { text: '异步：AsyncValue 电子屏', link: '/riverpod/async' },
      { text: 'family 与 autoDispose', link: '/riverpod/family-dispose' },
      { text: '组合、依赖注入与 override', link: '/riverpod/combining' },
      { text: '代码生成 @riverpod', link: '/riverpod/codegen' },
      { text: '副作用与 Mutation', link: '/riverpod/side-effects' },
      { text: '实战：点餐 App', link: '/riverpod/practice' },
      { text: '测试', link: '/riverpod/testing' },
      { text: '总表、迁移与常见坑', link: '/riverpod/summary' }
    ]
  },
  {
    text: '5. 异步与响应式：后厨出餐',
    items: [
      { text: 'Future：取餐小票', link: '/async/future' },
      { text: 'Stream：传菜带', link: '/async/stream' },
      { text: '冷流与热流', link: '/async/cold-hot' },
      { text: '运算符：传菜带上的加工站', link: '/async/operators' },
      { text: 'Builder 与 Notifier：桌边电子屏', link: '/async/builders' }
    ]
  },
  {
    text: '6. 进阶',
    items: [
      { text: '导航：领位员', link: '/advanced/navigation' },
      { text: 'Material 与 Cupertino', link: '/advanced/cupertino' },
      { text: '动画', link: '/advanced/animation' },
      { text: '测试与调试', link: '/advanced/testing' }
    ]
  },
  {
    text: '附录',
    items: [
      { text: '概念速查总表', link: '/appendix/cheatsheet' },
      { text: '常见坑', link: '/appendix/pitfalls' },
      { text: '学习路线', link: '/appendix/roadmap' }
    ]
  }
]

export default defineConfig({
  lang: 'zh-CN',
  title: 'Flutter 对照教程',
  description: '用餐厅故事，对照 SwiftUI 与 RxSwift 学 Flutter',
  base: process.env.BASE_URL ?? '/',
  cleanUrls: true,
  lastUpdated: false,
  themeConfig: {
    siteTitle: 'Flutter 对照教程',
    nav: [
      { text: '首页', link: '/' },
      { text: '开始学习', link: '/intro/overview' },
      { text: '状态管理', link: '/state/stateless-stateful' },
      { text: 'Riverpod', link: '/riverpod/intro' },
      { text: '异步与 Rx', link: '/async/future' },
      { text: '速查表', link: '/appendix/cheatsheet' }
    ],
    sidebar,
    outline: { level: [2, 3], label: '本页目录' },
    docFooter: { prev: '❮ 上一章', next: '下一章 ❯' },
    returnToTopLabel: '回到顶部',
    sidebarMenuLabel: '章节目录',
    darkModeSwitchLabel: '外观',
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: '搜索教程', buttonAriaLabel: '搜索教程' },
          modal: {
            noResultsText: '没有找到相关内容',
            resetButtonTitle: '清除',
            footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' }
          }
        }
      }
    }
  }
})
