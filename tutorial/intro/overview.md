# 简介：一家餐厅，三种经营哲学

<p class="lead">Flutter、SwiftUI、RxSwift 看起来是三个东西，其实在解决同一家餐厅的两类问题：<strong>怎么把菜单画出来</strong>，以及<strong>后厨的菜怎么送到顾客桌上</strong>。</p>

## 学完你能做什么

- 看懂 Flutter 里 Widget、State、Future、Stream 在做什么，以及为什么这样设计。
- 把已有的 SwiftUI / RxSwift 经验，逐项“翻译”成 Flutter 的写法。
- 读懂本仓库里每个示例工程（`state_manager`、`parent_manage_state`、`startup_woop`、`cupertino_Test`）。

## 三者各管什么

| 技术 | 解决的问题 | 餐厅里的位置 |
| --- | --- | --- |
| **Flutter（Dart）** | 声明式 UI 框架 + 语言自带的 `Future` / `Stream` | 整家餐厅：大堂 + 后厨的基本流程 |
| **SwiftUI** | 苹果平台的声明式 UI 框架 | 另一家连锁店的大堂（流程和 Flutter 很像） |
| **RxSwift** | 响应式事件流库，管“数据随时间变化” | 后厨的传菜带和叫号系统 |

所以对照关系是：

- **Flutter 的 Widget 体系 ↔ SwiftUI**：都是“声明式 UI”，画面是状态的函数。
- **Flutter 的 `Future` / `Stream` ↔ RxSwift（以及 Swift 的 async/await）**：都是处理异步和事件流。

<Story title="故事开场：同一个晚上，三家餐厅">

**Flutter 餐厅**、**SwiftUI 餐厅**、**RxSwift 后厨** 同一天晚上开张。

顾客小明走进 Flutter 餐厅，拿起**点菜单**（Widget）写下“一份炒饭”。服务员把单子交给后厨，后厨给他一张**取餐小票**（Future）。过几分钟叫号，炒饭上桌。

隔壁 SwiftUI 餐厅的点菜单叫 View，流程几乎一样，只是服务员的暗号换了：用 `@State` 记桌台状态，用 `@Binding` 和领班共用一本账。

而 RxSwift 是一套**传菜带系统**：后厨每做好一道菜就放上传菜带（`Observable`），谁坐在带子前（`subscribe`）谁就能拿。Flutter 里同样有传菜带，叫 `Stream`。

</Story>

## 本教程的角色表

<Cast />

## 这套教程怎么读

每一章都按同一个节奏：

1. **餐厅故事**：先用一个场景讲清楚直觉。
2. **Flutter 写法**：真实 Dart 代码。
3. **SwiftUI / RxSwift 对照**：同一件事换成熟悉的写法。
4. **对照表**：四列一眼看清（餐厅 / Flutter / SwiftUI / RxSwift）。
5. **仓库里的例子**：指向你已经写过的代码。

::: tip 提示
Dart 和 Swift 语法上很接近（类型推断、可空类型、闭包、`async/await`）。如果你会 Swift，读 Dart 代码基本没有障碍。
:::

<Compare title="先看一个总览" :rows='[
  ["整家餐厅", "`runApp(MyApp())`", "`@main struct MyApp: App`", "—"],
  ["点菜单", "`Widget`", "`View`", "—"],
  ["领班的账本", "`State` + `setState`", "`@State` / `@Binding`", "`BehaviorRelay`"],
  ["取餐小票", "`Future<T>`", "`async` 函数", "`Single<T>`"],
  ["传菜带", "`Stream<T>`", "`AsyncSequence` / `Publisher`", "`Observable<T>`"],
  ["结账离席", "`subscription.cancel()`", "`Task` 取消", "`DisposeBag`"]
]' />

下一章我们先让餐厅开张。
