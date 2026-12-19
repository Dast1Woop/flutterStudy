# 学习路线

<p class="lead">从“开一家小店”到“管理连锁餐厅”的路线图。</p>

## 阶段一：小店（本仓库已涵盖）

- [x] 第一个应用：`first_flutter_app`、`flutter_application_221017`
- [x] `setState`：`state_manager`
- [x] 父组件管状态：`parent_manage_state`
- [x] `.of(context)` 与 `Builder`：`first_flutter_app` 的 `GetStateObjectRoute`
- [x] `Future` / `Stream`：`startup_woop`
- [x] Cupertino 风格：`cupertino_Test`

## 阶段二：多店经营（下一步）

| 主题 | 建议动手练习 | 对照 |
| --- | --- | --- |
| 列表与网络请求 | 用 `http` 包获取菜单，`FutureBuilder` 展示 | SwiftUI `.task` + `URLSession` |
| Provider 管理购物车 | 把 `parent_manage_state` 的 `_active` 抽成 `ChangeNotifier` | `ObservableObject` |
| Riverpod 点餐 App | 跟着 [Riverpod 详解](/riverpod/intro) 的实战章节做，再改成 `@riverpod` 代码生成版 | `@Observable` + 依赖注入 |
| 搜索框防抖 | `rxdart` 的 `debounceTime` + `switchMap` | RxSwift `debounce` + `flatMapLatest` |
| 导航 | 菜单页 → 详情页 → 带回结果 | `NavigationStack` |
| 本地存储 | `shared_preferences` / `sqflite` / `drift` | `UserDefaults` / CoreData / SwiftData |

## 阶段三：连锁餐厅（进阶）

- Bloc / Riverpod 架构、依赖注入。
- 平台通道（Platform Channel）：Flutter 与原生 Swift / Kotlin 通信，餐厅与外卖平台之间的接口。
- 性能：`const` 构造、`RepaintBoundary`、`ListView.builder`、DevTools 分析。
- `Isolate`：另开一个独立后厨（不共享内存）处理重计算。
- 自动化测试与 CI。

## 推荐资料

- Flutter 官方文档：<https://docs.flutter.dev>
- 《Flutter 实战》（仓库的 Future 学习提交引用的教程）：<https://book.flutterchina.club>
- Dart 语言导览：<https://dart.dev/language>
- RxDart：<https://pub.dev/packages/rxdart>
- Flutter for SwiftUI developers（官方迁移指南）：<https://docs.flutter.dev/get-started/flutter-for/swiftui-devs>
