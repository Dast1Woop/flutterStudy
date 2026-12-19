# 冷流与热流：现做菜 vs 自助餐台

<p class="lead">同样是 Stream，有的“你订阅了才开始做”，有的“早就在出了，你来晚了就错过”。这一章解释 Dart 的单订阅 / 广播流，以及 RxSwift 的 cold / hot。</p>

<Story title="故事：两种出餐方式">

**现做菜（冷）**：你点了菜，后厨才**从头开始**为你炒。另一位顾客也点了同样的菜，后厨**再炒一份**。每个人看到的都是完整的一份。

**自助餐台（热）**：餐台**一直在出菜**，无论有没有人。你 7 点才到，就只能拿**之后**的菜，之前出的已经被别人拿走了。多位顾客**共享**同一个餐台。

</Story>

## Dart 的两种 Stream

```dart
// 单订阅流（Single-subscription）：默认，像“专属传菜通道”
final single = Stream.fromIterable([1, 2, 3]);
single.listen(print);
single.listen(print);          // 报错：Bad state: Stream has already been listened to.

// 广播流（Broadcast）：像“大堂电视叫号屏”，可以多人同时看
final controller = StreamController<int>.broadcast();
controller.stream.listen((x) => print('A: $x'));
controller.stream.listen((x) => print('B: $x'));
controller.add(1);             // A、B 都收到
```

| | 单订阅流 | 广播流 |
| --- | --- | --- |
| 餐厅 | 专属传菜通道：只有一位顾客，数据不丢 | 叫号大屏：谁都能看，晚到的看不到之前的 |
| 能被几个人订阅 | 1 个 | 任意多个 |
| 没人订阅时发的事件 | 暂存，等有人订阅再给 | 直接丢弃 |
| 典型来源 | 文件读取、HTTP 响应 | 点击、通知、`StreamController.broadcast()` |
| 转换 | `asBroadcastStream()` | — |

## RxSwift 的冷热

```swift
// 冷：每次订阅都重新执行一遍
let cold = Observable<Int>.create { observer in
    print("后厨开火")          // 每个订阅者都会触发一次
    observer.onNext(1)
    return Disposables.create()
}
cold.subscribe()   // 后厨开火
cold.subscribe()   // 后厨开火（又一次）

// 热：数据源和订阅无关
let hot = PublishSubject<Int>()
hot.onNext(1)                               // 没人订阅，这盘菜丢了
hot.subscribe(onNext: { print($0) })
hot.onNext(2)                               // 订阅者收到 2

// 冷变热
let shared = cold.share(replay: 1, scope: .whileConnected)
```

| 类型 | 冷 / 热 | 晚来的订阅者 |
| --- | --- | --- |
| `Observable.create` / `just` / `interval` | 冷 | 从头开始一份新的 |
| `PublishSubject` / `PublishRelay` | 热 | 只收到订阅之后的 |
| `BehaviorSubject` / `BehaviorRelay` | 热 | 先收到**最新一个**，再收之后的 |
| `ReplaySubject(bufferSize: n)` | 热 | 先收到**最近 n 个** |
| `.share()` / `.share(replay:)` | 冷转热 | 取决于 replay 参数 |

## Swift / Combine

```swift
let subject = PassthroughSubject<Int, Never>()      // 热，类似 Publish
let current = CurrentValueSubject<Int, Never>(0)    // 热，带最新值，类似 Behavior
```

<Compare :rows='[
  ["现做菜（冷）", "单订阅流（如 `Stream.fromIterable`、`async*`）", "`AsyncStream`（每次迭代独立）", "`Observable.create` / `just` / `interval`"],
  ["自助餐台（热）", "广播流 `StreamController.broadcast()`", "`PassthroughSubject`", "`PublishSubject` / `PublishRelay`"],
  ["带最新菜的餐台", "`rxdart` 的 `BehaviorSubject`", "`CurrentValueSubject`", "`BehaviorSubject` / `BehaviorRelay`"],
  ["回放最近几盘", "`rxdart` 的 `ReplaySubject`", "`.share(replay:)`（Combine 需自行实现）", "`ReplaySubject` / `share(replay:)`"],
  ["多个顾客共享一次烹饪", "`asBroadcastStream()`", "`.share()`", "`.share()`"],
  ["一个人订阅两次会怎样", "单订阅流报错", "各自独立", "冷：各开一次火；热：共享"]
]' />

::: warning 常见误区：Dart 的单订阅流并不“冷”
单订阅流只允许订阅一次，没有“再订阅就重新做一份”的行为，所以它不完全等同于 RxSwift 的冷 Observable。若想要多次订阅都重新开始，应该把创建流的代码封装成**函数**，每次调用返回新的 Stream（相当于“每位顾客各点一份”）。
:::

## 什么时候用广播流？

- 多个 Widget 要同时监听同一类事件（登录状态、网络状态）：广播流。
- 一个页面独占的数据（下载进度）：单订阅流。
- `StreamBuilder` 重建时会重新订阅，如果流是单订阅且已被订阅，会报错，所以要把流保存在 `State` 里，别在 `build` 里每次新建，也别重复订阅。
