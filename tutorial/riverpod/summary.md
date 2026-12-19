# 总表、版本迁移与常见坑

<p class="lead">一张表看完 Riverpod 与 SwiftUI / RxSwift / Provider / Bloc 的对应关系，再看 2.x 到 3.0 的变化和最容易踩的坑。</p>

## Riverpod 概念总表

<Compare title="Riverpod ↔ SwiftUI ↔ RxSwift" :rows='[
  ["菜谱卡（声明）", "`final xxxProvider = ...Provider(...)`", "`@Observable class` 的类型定义", "返回 `Observable` 的函数"],
  ["中央冷柜", "`ProviderScope` / `ProviderContainer`", "`.environment(...)` 注入的那棵视图树", "依赖注入容器 + `DisposeBag`"],
  ["对讲机", "`Ref` / `WidgetRef`", "`@Environment` / `@Bindable`", "—"],
  ["能订阅的 Widget", "`ConsumerWidget` / `Consumer` / `ConsumerStatefulWidget`", "任何读取 `@Observable` 的 `View`", "`ViewController` + `bind`"],
  ["盯着电子屏", "`ref.watch`", "`body` 里读属性", "`bind(to:)` / `subscribe`"],
  ["喊一嗓子", "`ref.read(p.notifier).method()`", "`model.method()`", "`relay.accept(...)`"],
  ["铃响做副作用", "`ref.listen`", "`.onChange(of:)`", "`do(onNext:)`"],
  ["只关心一部分", "`ref.watch(p.select(...))`", "拆小 View / 属性级追踪", "`map` + `distinctUntilChanged`"],
  ["只读同步值", "`Provider`", "计算属性 / `let`", "`Observable.just`"],
  ["只读异步值", "`FutureProvider`", "`.task { await }`", "`Single`"],
  ["只读流", "`StreamProvider`", "`.task { for await }` / Combine", "`Observable`"],
  ["可修改状态（同步）", "`NotifierProvider`", "`@Observable` / `@State`", "`BehaviorRelay`"],
  ["可修改状态（异步）", "`AsyncNotifierProvider`", "`@Observable` + `async` 方法", "ViewModel + `BehaviorRelay` + `flatMap`"],
  ["三态电子屏", "`AsyncValue`", "`enum Load<T>`", "`materialize()`"],
  ["带参数的菜谱", "`family`", "带参数的初始化 / `.task(id:)`", "工厂函数"],
  ["没人点就清掉", "`autoDispose`", "视图销毁释放", "`DisposeBag`"],
  ["收桌子", "`ref.onDispose`", "`deinit`", "`Disposables.create`"],
  ["换试吃版", "`overrides`", "`.environment(\\.repo, Fake())`", "注入假 `Observable`"],
  ["让缓存作废", "`ref.invalidate` / `ref.refresh`", "重新创建对象", "重新触发源"],
  ["套餐价公式", "Provider 内 `ref.watch`", "计算属性", "`combineLatest` + `map`"],
  ["动作进度", "`AsyncNotifier` + `listen` / `Mutation`", "`phase` 枚举", "`flatMapFirst` + `startWith`"]
]' />

## 和 Provider 包、Bloc 的关系

<Compare title="状态管理方案横向对比" :headers='["", "setState", "Provider 包", "Riverpod", "Bloc / Cubit"]' :rows='[
  ["核心思想", "State 对象里改变量", "`InheritedWidget` 封装", "全局声明 + `ref` 依赖图", "事件进、状态出（Stream）"],
  ["依赖 BuildContext", "是", "是", "否", "是（`BlocProvider`）"],
  ["编译期安全", "—", "运行时可能找不到 Provider", "是", "运行时可能找不到 Bloc"],
  ["异步支持", "手写", "一般", "`AsyncValue` 一等公民", "`emit` 状态手写"],
  ["Provider 间组合", "—", "`ProxyProvider`，繁琐", "`ref.watch`，简洁", "手动订阅另一个 Bloc"],
  ["自动销毁", "`dispose`", "随 Widget", "`autoDispose`", "随 `BlocProvider`"],
  ["测试", "需 Widget 树", "需 Widget 树", "`ProviderContainer` 即可", "`bloc_test` 包"],
  ["样板代码", "最少", "少", "少（代码生成更少）", "较多（Event + State + Bloc）"],
  ["Swift 世界最像", "`@State`", "`@EnvironmentObject`", "`@Observable` + 依赖注入", "RxSwift + MVVM / TCA"]
]' />

怎么选：

- 小页面、局部状态：`setState`。
- 新项目、中大型应用、异步多：**Riverpod**。
- 团队偏爱严格的“事件 → 状态”模型，或已有 Bloc 生态：Bloc。
- 老项目已经在用 Provider 包：可以渐进迁移（两者可以共存，逐个页面换）。

## 从 Provider 包迁移到 Riverpod

| Provider 包 | Riverpod |
| --- | --- |
| `ChangeNotifier` + `ChangeNotifierProvider` | `Notifier` + `NotifierProvider`（Riverpod 3 中 `ChangeNotifierProvider` 属于 legacy） |
| `context.watch<T>()` | `ref.watch(provider)` |
| `context.read<T>()` | `ref.read(provider)` |
| `context.select(...)` | `ref.watch(provider.select(...))` |
| `Consumer<T>` | `Consumer` + `ref.watch` |
| `ProxyProvider` | Provider 内直接 `ref.watch` |
| `FutureProvider`（Provider 包） | `FutureProvider`（Riverpod，返回 `AsyncValue`） |
| `MultiProvider` | 不需要，Provider 是全局声明 |
| `runApp(MultiProvider(...))` | `runApp(ProviderScope(child: ...))` |

## Riverpod 2.x → 3.0 变化清单

| 变化 | 影响 | 怎么改 |
| --- | --- | --- |
| **自动重试** | Provider 初始化失败默认重试（最多 10 次，指数退避） | 需要关闭时用 `retry: (count, error) => null` |
| **不可见时暂停** | 被盖住的页面里的监听会暂停 | 需要保持时用 `TickerMode(enabled: true)` |
| **`Ref` 销毁后使用会抛异常** | `await` 之后用 `ref`/`state` 可能抛 `UnmountedRefException` | 先检查 `if (!ref.mounted) return;` |
| **`StateProvider`、`StateNotifierProvider`、`ChangeNotifierProvider` 变为 legacy** | 不再从主入口导出 | 改用 `NotifierProvider`，或 `import 'package:flutter_riverpod/legacy.dart'` |
| **所有 Provider 统一用 `==` 过滤更新** | 以前部分用 `identical` | 状态类实现 `==`；`StreamProvider` 重复值会被过滤 |
| **`Ref` 简化，去掉子类** | `FooRef` 类型消失 | 代码生成里统一用 `Ref ref` |
| **`AutoDispose*` 类移除** | `AutoDisposeNotifier` 等不存在 | 用 `Notifier`，`.autoDispose` 作为修饰符 |
| **`FamilyNotifier` 合并进 `Notifier`** | 手写 family Notifier 改为构造函数传参 | 见“family 与生命周期”一章 |
| **`AsyncValue.valueOrNull` → `value`** | 旧的 `value` 被移除 | 全局替换 `valueOrNull` 为 `value` |
| **`AsyncValue` 变成 sealed** | 可以穷尽式 `switch` | 好事，无需改动 |
| **失败被包装为 `ProviderException`** | `try { await ref.read(p.future) } on MyError` 抓不到 | 抓 `ProviderException` 并看 `.exception`，或使用 `AsyncValue` |
| **`ProviderObserver` 接口变化** | 方法参数改为 `ProviderObserverContext` | 按新签名重写 |
| **新增** | `Ref.mounted`、`Mutation`（实验）、离线持久化（实验）、`ProviderContainer.test`、`overrideWithBuild`、泛型 Provider | 按需使用 |

升级建议：先升级依赖，跑 `flutter analyze`，按报错逐个替换；`createContainer` 之类自写的测试工具换成 `ProviderContainer.test()`。

## 常见坑速查

| 现象 | 原因 | 餐厅比喻 | 解决 |
| --- | --- | --- | --- |
| 界面不刷新 | `build` 里用了 `ref.read` | 看一眼菜单就走，不再盯电子屏 | 改 `ref.watch` |
| 点击后什么都没发生 | Notifier 里原地修改了 List / Map | 在旧账本上涂改，别人看不出变化 | `state = [...state, x]` 创建新对象 |
| 页面一退出，购物车没了 | 购物车 Provider 用了 `autoDispose`（或代码生成默认） | 没人盯着就被清掉了 | 手写不加 `.autoDispose`；生成用 `keepAlive: true` |
| `No ProviderScope found` | `runApp` 外没包 `ProviderScope` | 没有中央厨房 | `runApp(ProviderScope(child: ...))` |
| 菜单被反复请求 | `autoDispose` 的 Provider 在页面切换时被销毁再创建 | 每次都重做 | `keepAlive` / `cacheFor` |
| family 参数每次都重新请求 | 参数是 `List` / 新对象，`==` 不相等 | 每次都换一个新桌号 | 用 record、`String`、`int` 或实现 `==` |
| `UnmountedRefException` | `await` 后用了已销毁 Provider 的 `ref` | 顾客已离席还在记账 | `if (!ref.mounted) return;` |
| 报错 “Tried to modify a provider while the widget tree was building” | 在 `build` 里修改别的 Provider 的状态 | 写菜单时偷偷改别人的账本 | 把修改放到事件回调 / `Future(() {...})` / 用派生状态 |
| 回调里 `watch` 报错或表现奇怪 | `onPressed` 里用 `watch` | 应该喊话却盯屏 | 改 `read` |
| 某些 Provider 在后台页面不更新 | 3.0 不可见时暂停 | 被盖住的桌子电子屏休眠 | 需要持续更新就 `TickerMode(enabled: true)` |
| 测试之间互相影响 | 共享了 container | 上一桌的菜没撤 | 每个测试 `ProviderContainer.test()` |
| 代码生成找不到 `_$Xxx` | 缺 `part '文件名.g.dart'` 或没跑 `build_runner` | 打印机没开 | 加 `part` 行，运行 `dart run build_runner watch` |
| 热重载后状态没变化 | Notifier 的 `build` 逻辑改了，但 Provider 已缓存 | 菜谱改了，冷柜里还是旧菜 | Hot Restart |

## 一页纸的最佳实践

1. **Provider 都是全局 `final`**，状态在 `ProviderScope` 里，不要把 Provider 声明在 Widget 里或函数里。
2. **派生值放在 Provider 里**，不在 `build` 里重复计算。
3. **不可变状态**：`state = 新对象`，配合 `copyWith`。
4. **`build` 里 `watch`，事件里 `read`，副作用用 `listen`**。
5. **依赖注入**：仓库、API 客户端用 `Provider` 暴露，业务只依赖抽象。
6. **页面级、带参数的 Provider 用 `autoDispose`**，全局状态常驻。
7. **`await` 之后检查 `ref.mounted`**；异常用 `AsyncValue.guard`。
8. **测试从 `ProviderContainer.test()` 开始**，mock 仓库而不是 Notifier。
9. **用 `select` 或拆 `Consumer`** 减少重建，但不要过早优化。
10. 打开 `riverpod_lint`，它能提前发现大多数上面的错误。

## 继续学习

- 官方文档：<https://riverpod.dev>
- Riverpod 3.0 新特性：<https://riverpod.dev/docs/whats_new>
- 2.x → 3.0 迁移指南：<https://riverpod.dev/docs/3.0_migration>
- 配合 [学习路线](/appendix/roadmap) 里的“Provider 管理购物车”练习，把仓库里的 `parent_manage_state` 改写成 Riverpod 版本。
