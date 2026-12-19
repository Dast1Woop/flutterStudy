# 概念速查总表

<p class="lead">全教程的核心对照，放在一页里。每一行第一列是“餐厅里的它”。</p>

## UI 与布局

<Compare :rows='[
  ["整家餐厅", "`runApp` + `MaterialApp`", "`@main App` + `WindowGroup`", "`AppDelegate`"],
  ["点菜单", "`Widget`", "`View`", "—"],
  ["写菜单", "`build(BuildContext)`", "`body`", "—"],
  ["给菜加工", "嵌套 Widget：`Padding` `Center` `Container`", "链式 modifier", "—"],
  ["竖 / 横 / 叠", "`Column` / `Row` / `Stack`", "`VStack` / `HStack` / `ZStack`", "`UIStackView`"],
  ["撑满", "`Expanded`", "`Spacer` / `.frame(maxWidth:)`", "Auto Layout"],
  ["长菜单", "`ListView.builder`", "`List` / `LazyVStack`", "`UITableView`"],
  ["装修手册", "`ThemeData`", "`.tint` / Environment", "`UIAppearance`"]
]' />

## 状态

<Compare :rows='[
  ["固定套餐", "`StatelessWidget`", "无 `@State` 的 `View`", "—"],
  ["自助火锅", "`StatefulWidget` + `State`", "`@State`", "—"],
  ["喊一声换菜", "`setState(() {})`", "赋值（自动）", "`relay.accept(x)`"],
  ["领班对讲机（子→父）", "`ValueChanged<T>` / `VoidCallback`", "`@Binding` / 闭包", "`PublishRelay`"],
  ["店内公告栏", "`InheritedWidget` / `X.of(context)`", "`@Environment` / `@EnvironmentObject`", "依赖注入"],
  ["中央厨房", "`ChangeNotifier` + Provider / Bloc / Riverpod", "`ObservableObject` / `@Observable`", "ViewModel + `BehaviorRelay`"],
  ["入座 / 离席", "`initState` / `dispose`", "`onAppear` / `onDisappear` / `.task`", "`viewDidLoad` / `DisposeBag`"],
  ["订阅并刷新", "`context.watch` / `Consumer` / `BlocBuilder`", "自动", "`bind(to:)`"]
]' />

## 异步与响应式

<Compare :rows='[
  ["取餐小票", "`Future<T>`", "`async throws -> T`", "`Single<T>`"],
  ["等小票", "`await` / `.then`", "`await`", "`subscribe(onSuccess:)`"],
  ["同时等多张", "`Future.wait`", "`async let` / `TaskGroup`", "`Single.zip`"],
  ["传菜带", "`Stream<T>`", "`AsyncSequence` / Combine", "`Observable<T>`"],
  ["坐到带子前", "`listen`", "`for await` / `sink`", "`subscribe`"],
  ["起身离开", "`cancel()`", "取消 Task / `AnyCancellable`", "`dispose()` / `DisposeBag`"],
  ["带子入口", "`StreamController`", "`AsyncStream.Continuation` / `PassthroughSubject`", "`PublishSubject`"],
  ["自助餐台（热）", "`StreamController.broadcast`", "`PassthroughSubject`", "`PublishSubject` / `share()`"],
  ["带最新值的餐台", "`BehaviorSubject`（rxdart）", "`CurrentValueSubject`", "`BehaviorRelay`"],
  ["加工站", "`map` `where` `take` `asyncMap`", "`map` `filter` `prefix`", "`map` `filter` `take`"],
  ["防抖 / 切换", "`debounceTime` / `switchMap`（rxdart）", "`.task(id:)` / `debounce`（Combine）", "`debounce` / `flatMapLatest`"],
  ["桌边电子屏", "`FutureBuilder` / `StreamBuilder`", "`.task` / `.onReceive`", "`bind(to:)`"]
]' />

## 导航、风格、动画、测试

<Compare :rows='[
  ["领位员", "`Navigator.push` / `pop`", "`NavigationStack` / `dismiss`", "`UINavigationController`"],
  ["中餐厅 / 日料店", "Material / Cupertino", "系统原生", "UIKit"],
  ["调光灯", "`AnimatedContainer`", "`.animation(_:value:)`", "—"],
  ["模拟顾客", "`testWidgets` + `pump`", "ViewInspector / XCUITest", "`RxTest`"],
  ["不关店换菜单", "Hot Reload", "Xcode Previews", "—"]
]' />

## 语言层面：Dart ↔ Swift

| 概念 | Dart | Swift |
| --- | --- | --- |
| 常量 / 变量 | `final` / `const` / `var` | `let` / `var` |
| 可空类型 | `String?`，`!` 强制解包，`??` 空合并 | `String?`，`!`，`??` |
| 先判空再用 | `if (x != null) { ... }` | `if let x { ... }` |
| 闭包 / 函数类型 | `(int a) => a * 2`，`void Function(int)` | `{ a in a * 2 }`，`(Int) -> Void` |
| 异步 | `Future` + `async/await` | `async/await` |
| 类 / 结构体 | 只有 `class`（无值类型 struct） | `struct`（值）与 `class`（引用） |
| 命名参数 | `f({required int a, int b = 1})` | `f(a: Int, b: Int = 1)` |
| 字符串插值 | `'Hi $name'`、`'${a + b}'` | `"Hi \(name)"` |
| 私有 | 下划线前缀 `_x`（库私有） | `private` |
| mixin | `with` | 协议扩展（近似） |
| 集合展开 | `[...a, 1]` | `a + [1]` |
