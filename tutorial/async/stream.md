# Stream：传菜带

<p class="lead">Future 是一张只叫一次号的小票；Stream 是一条<strong>持续运转的传菜带</strong>，菜一道接一道地来。</p>

<Story title="故事：回转寿司">

你坐到回转寿司的传菜带前（`listen`）。

- 后厨不停往带子上放寿司（**数据事件**）。
- 偶尔有一盘“今天卖完了”的牌子（**错误事件**，`onError`）。
- 营业结束，带子停了（**完成事件**，`onDone`）。
- 你吃饱了起身离开（`cancel`）：带子继续转，但**不再有人为你服务**。

文件读取、下载进度、WebSocket 消息、用户输入，都是“一道接一道”，都适合用 Stream。

</Story>

## 三种事件

| 事件 | Dart | RxSwift | 餐厅 |
| --- | --- | --- | --- |
| 数据 | `onData` | `onNext` | 一盘寿司 |
| 错误 | `onError` | `onError` | 卖完的牌子 |
| 完成 | `onDone` | `onCompleted` | 打烊 |

## 仓库里的例子：testStream

`startup_woop/lib/main.dart`：

```dart
void testStream() {
  Stream.fromFutures([
    Future.delayed(const Duration(seconds: 1), () => "hello1"),
    Future.delayed(const Duration(seconds: 2), () {
      return AssertionError("error"); // will goto event（是 return，不是 throw）
    }),
    Future.error("error!!!"),         // will goto onError
    Future.delayed(const Duration(seconds: 3), () => "hello 3"),
  ]).listen((event) {
    print(event);
  }, onError: (err) {
    print("error:just .error can come in！---" + err);
  }, onDone: () {
    print("done");
  });
}
```

运行后你会看到（按**完成先后**，不是书写顺序）：

| 时间 | 输出 | 为什么 |
| --- | --- | --- |
| 约 0 秒 | `error:just .error can come in！---error!!!` | `Future.error` 立刻失败，走 `onError` |
| 1 秒 | `hello1` | 正常数据 |
| 2 秒 | `Assertion failed: "error"` | `AssertionError` 是被 **return** 的，所以是普通数据，只是个“错误对象” |
| 3 秒 | `hello 3` | 正常数据 |
| 3 秒之后 | `done` | 全部 Future 结束 |

::: tip 关键认知
“错误事件”只由 `throw` / `Future.error` / `addError` 产生；一个 Error 类型的**值**如果只是被 `return` 出来，仍然是普通数据。
:::

## 创建 Stream 的几种方式

```dart
// 1. 来自一组 Future / 一组值
Stream.fromFutures([f1, f2]);
Stream.fromIterable([1, 2, 3]);

// 2. 定时发射
Stream.periodic(const Duration(seconds: 1), (i) => i);

// 3. async* 生成器：想发就 yield
Stream<int> countdown(int from) async* {
  for (var i = from; i > 0; i--) {
    await Future.delayed(const Duration(seconds: 1));
    yield i;                   // 往传菜带上放一盘
  }
}

// 4. StreamController：自己掌管传菜带的入口
final controller = StreamController<String>();
controller.add('寿司');         // 放菜
controller.addError('卖完了');   // 放牌子
controller.close();             // 打烊
```

## 订阅与取消

```dart
final sub = countdown(3).listen(
  (n) => print('倒数 $n'),
  onError: (e) => print('出错 $e'),
  onDone: () => print('完成'),
);

// 离席时取消
await sub.cancel();

// 或者用 await for，像循环一样消费传菜带
await for (final n in countdown(3)) {
  print(n);
}
```

## SwiftUI / Swift：AsyncSequence 与 Combine

```swift
func countdown(from: Int) -> AsyncStream<Int> {
    AsyncStream { continuation in
        Task {
            for i in stride(from: from, to: 0, by: -1) {
                try? await Task.sleep(nanoseconds: 1_000_000_000)
                continuation.yield(i)
            }
            continuation.finish()
        }
    }
}

for await n in countdown(from: 3) { print(n) }
```

## RxSwift：Observable

```swift
let countdown = Observable<Int>
    .interval(.seconds(1), scheduler: MainScheduler.instance)
    .map { 3 - $0 }
    .take(3)

countdown
    .subscribe(onNext: { print("倒数 \($0)") },
               onError: { print("出错 \($0)") },
               onCompleted: { print("完成") })
    .disposed(by: bag)

let subject = PublishSubject<String>()
subject.onNext("寿司")
subject.onError(MyError.soldOut)
subject.onCompleted()
```

<Compare :rows='[
  ["传菜带", "`Stream<T>`", "`AsyncSequence` / `AsyncStream<T>` / Combine `Publisher`", "`Observable<T>`"],
  ["坐到带子前", "`stream.listen(...)`", "`for await x in seq` / `.sink`", "`.subscribe(...)`"],
  ["起身离开", "`subscription.cancel()`", "取消 `Task` / `AnyCancellable`", "`Disposable.dispose()` / `DisposeBag`"],
  ["带子入口（自己放菜）", "`StreamController<T>`", "`AsyncStream.Continuation` / `PassthroughSubject`", "`PublishSubject` / `PublishRelay`"],
  ["放一盘", "`controller.add(x)`", "`continuation.yield(x)` / `send(x)`", "`onNext(x)` / `accept(x)`"],
  ["打烊", "`controller.close()`", "`continuation.finish()`", "`onCompleted()`"],
  ["生成器写法", "`async*` + `yield`", "`AsyncStream { }`", "`Observable.create { observer in }`"],
  ["循环消费", "`await for (x in s)`", "`for await x in s`", "—"],
  ["定时器", "`Stream.periodic`", "`Timer.publish`", "`Observable.interval`"]
]' />

## Future 与 Stream 的关系

| | Future | Stream |
| --- | --- | --- |
| 结果个数 | 0 或 1 个 | 0 到无穷多个 |
| 餐厅 | 取餐小票 | 传菜带 |
| 转换 | `stream.first` 得到 Future | `future.asStream()` 得到 Stream |
| 对应 Rx | `Single` | `Observable` |

::: danger 仓库里值得改进的地方
示例把 `testStream()` 写在了 `MyApp.build` 里。`build` 随时可能被再次调用（热重载、父级重建），会重复创建订阅，导致重复打印。更合理的做法是放进 `initState` 或 `main()`，并在 `dispose` 里 `cancel`。
:::
