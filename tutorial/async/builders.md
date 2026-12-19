# Builder 与 Notifier：桌边电子屏

<p class="lead">异步数据最终要显示在屏幕上。<code>FutureBuilder</code> / <code>StreamBuilder</code> 就是桌边的电子屏：把“后厨进度”实时翻译成画面。</p>

<Story title="故事：桌边电子屏">

每张桌上都有一块电子屏，显示你那一单的进度：

- **排队中**（`ConnectionState.waiting`）：转圈圈。
- **已上菜**（`hasData`）：显示菜名。
- **卖完了**（`hasError`）：显示“抱歉”。

服务员不需要一直盯着后厨，也不用手动调用 `setState`。电子屏自己订阅后厨的叫号系统，**号码一变，屏幕就重画**。

</Story>

## FutureBuilder：一次性的结果

```dart
class _MenuPageState extends State<MenuPage> {
  late final Future<List<String>> _menu;      // 保存下来，别在 build 里新建

  @override
  void initState() {
    super.initState();
    _menu = fetchMenu();
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<List<String>>(
      future: _menu,
      builder: (context, snapshot) {
        if (snapshot.connectionState != ConnectionState.done) {
          return const CircularProgressIndicator();         // 排队中
        }
        if (snapshot.hasError) {
          return Text('抱歉：${snapshot.error}');             // 卖完了
        }
        return Text(snapshot.data!.join('、'));              // 上菜
      },
    );
  }
}
```

## StreamBuilder：持续更新

```dart
StreamBuilder<int>(
  stream: _countdown,                         // 同样要保存在 State 里
  initialData: 3,
  builder: (context, snapshot) {
    if (snapshot.hasError) return Text('出错 ${snapshot.error}');
    if (snapshot.connectionState == ConnectionState.done) return const Text('开席！');
    return Text('还有 ${snapshot.data} 秒');
  },
)
```

`AsyncSnapshot` 是电子屏上那一格的数据：`data`、`error`、`connectionState`。

## SwiftUI：状态驱动

SwiftUI 没有专门的 Builder，用 `@State` + `.task` 就能表达同样意思：

```swift
enum Load<T> { case loading, loaded(T), failed(Error) }

struct MenuPage: View {
    @State private var state: Load<[String]> = .loading

    var body: some View {
        Group {
            switch state {
            case .loading:        ProgressView()
            case .loaded(let m):  Text(m.joined(separator: "、"))
            case .failed(let e):  Text("抱歉：\(e.localizedDescription)")
            }
        }
        .task {
            do { state = .loaded(try await fetchMenu()) }
            catch { state = .failed(error) }
        }
    }
}

// 持续更新的流
.task {
    for await n in countdown(from: 3) { seconds = n }   // 视图消失会自动取消
}
.onReceive(publisher) { value in ... }                  // Combine
```

## RxSwift：bind

```swift
viewModel.menu                          // Observable<[String]>
    .observe(on: MainScheduler.instance)
    .bind(to: label.rx.text)            // 电子屏
    .disposed(by: bag)

viewModel.isLoading
    .bind(to: activityIndicator.rx.isAnimating)
    .disposed(by: bag)
```

<Compare :rows='[
  ["一次性电子屏", "`FutureBuilder`", "`.task { await ... }` + `@State`", "`Single` + `bind(to:)`"],
  ["持续更新电子屏", "`StreamBuilder`", "`.task { for await }` / `.onReceive`", "`Observable` + `bind(to:)`"],
  ["排队中", "`ConnectionState.waiting`", "`state = .loading`", "`isLoading` 流"],
  ["上菜", "`snapshot.hasData` / `snapshot.data`", "`state = .loaded(v)`", "`onNext` 的值"],
  ["卖完了", "`snapshot.hasError`", "`catch { state = .failed }`", "`onError` / `catch`"],
  ["谁负责订阅与取消", "Builder 内部自动管理", "`.task` 随视图自动取消", "`DisposeBag`（手动）"],
  ["该保存在哪", "`State` 的字段（别在 `build` 里创建）", "`@State` / `@StateObject`", "ViewModel 的属性"]
]' />

## ValueNotifier / ChangeNotifier：本地的小电子屏

不是所有变化都来自后厨。**单个值的变化**可以用更轻的 `ValueNotifier`：

```dart
final counter = ValueNotifier<int>(0);

ValueListenableBuilder<int>(
  valueListenable: counter,
  builder: (context, value, child) => Text('$value'),
);

counter.value++;            // 直接赋值，自动通知
```

<Compare title="本地可观察值" :rows='[
  ["桌上的小计数牌", "`ValueNotifier<T>`", "`@State var x`", "`BehaviorRelay<T>`"],
  ["监听它的电子屏", "`ValueListenableBuilder`", "`body` 自动订阅", "`bind(to:)`"],
  ["多个字段的小账本", "`ChangeNotifier` + `ListenableBuilder`", "`ObservableObject`", "多个 Relay 组成的 ViewModel"],
  ["通知变了", "`value = x` / `notifyListeners()`", "赋值 / `@Published`", "`accept(x)`"]
]' />

## 一句话选型

| 数据 | 选择 |
| --- | --- |
| 只有一个页面用的小值（开关、计数） | `setState`，或 `ValueNotifier` |
| 一次性异步请求的展示 | `FutureBuilder`（或直接 `initState` 里 await + `setState`） |
| 持续推送（聊天、下载、定位） | `StreamBuilder` |
| 复杂的跨页面状态 | Provider / Bloc / Riverpod（见前面章节） |

::: warning 经典坑：在 build 里创建 Future
```dart
FutureBuilder(future: fetchMenu(), ...)    // 错：每次 build 都重新发请求
```
`build` 一重跑就会换一张新小票，屏幕上反复转圈、后厨被重复打扰。应当把 Future 保存到 `State` 的字段里，只在 `initState` 创建一次。
:::
