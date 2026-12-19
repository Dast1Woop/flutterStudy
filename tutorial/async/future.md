# Future：取餐小票

<p class="lead">后厨做菜需要时间。<code>Future</code> 是后厨递给你的一张<strong>取餐小票</strong>：现在还没有菜，但承诺“做好了会叫你，或者告诉你做砸了”。</p>

<Story title="故事：叫号取餐">

顾客点了一份要炖 2 小时的红烧肉。

- 笨办法：站在后厨门口等 2 小时，期间什么都不能干。这是**阻塞**，Flutter 里会让整个界面卡死。
- 聪明办法：拿一张**取餐小票**（`Future`），回座位刷手机、聊天。**叫号时**（`then` / `await` 之后）再去取。

小票只有三种结局：**还没好**（pending）、**做好了**（completed with value）、**做砸了**（completed with error）。而且**一张小票只会叫一次号**，这也是它和 `Stream` 的最大区别。

</Story>

## 1. 回调风格：then / catchError / whenComplete

这是仓库 `startup_woop/lib/main.dart` 里的 `testFutureDalay`：

```dart
void testFutureDalay() {
  Future.delayed(const Duration(seconds: 2), () {
    return "hi world!";
    // throw AssertionError("Error");
  }).then((data) {
    // 执行成功会走到这里
    print(data);
  }).catchError((e) {
    // 执行失败会走到这里
    print(e);
  }).whenComplete(() {
    // 无论成功或失败都会走到这里
    print("whenCom");
  });
}
```

三个回调正好对应 `try / catch / finally`：

| 回调 | 对应 | 餐厅 |
| --- | --- | --- |
| `.then` | `try` 成功分支 | 叫号了，菜好了 |
| `.catchError` | `catch` | 叫号了，告诉你“卖完了” |
| `.whenComplete` | `finally` | 不管怎样，都要把小票交还柜台 |

## 2. async / await：像同步一样写异步

```dart
Future<String> fetchDish() async {
  await Future.delayed(const Duration(seconds: 2));
  return 'hi world!';
}

Future<void> order() async {
  try {
    final dish = await fetchDish();     // 拿着小票等，但界面不卡
    print(dish);
  } catch (e) {
    print(e);
  } finally {
    print('whenCom');
  }
}
```

`await` 只会暂停**当前这个函数**，Flutter 的事件循环（Event Loop）仍然在处理点击、绘制，就像你在座位上刷手机，餐厅照常营业。

## 3. 同时等多张小票：Future.wait

仓库里的 `testFutureWait`：

```dart
Future.wait([
  Future.delayed(const Duration(seconds: 2), () => "delay 2s"),
  Future.delayed(const Duration(seconds: 4), () {
    throw AssertionError("err!!!");
  }),
]).then((value) {
  print(value[0] + "," + value[1]);   // 全部成功才会来到这里
}).catchError((err) {
  print(err);                          // 只要有一个失败，就进这里
}).whenComplete(() => print("whencom"));
```

<Story title="故事：一桌人一起开席" icon="🍲">

一桌人点了两道菜，规矩是：**两道都上齐才开席**。一道 2 秒，一道 4 秒，所以 4 秒后才开动。更糟的是，第二道如果“做砸了”，整桌的开席都被取消，所以会走到 `catchError`。

</Story>

## SwiftUI / Swift 对照

```swift
func fetchDish() async throws -> String {
    try await Task.sleep(nanoseconds: 2_000_000_000)
    return "hi world!"
}

func order() async {
    do {
        let dish = try await fetchDish()
        print(dish)
    } catch {
        print(error)
    }
}

// 同时等多张小票
async let a = fetchDish()
async let b = fetchDish()
let both = try await [a, b]      // 都成功才继续
```

在 SwiftUI 里通常用 `.task { await order() }` 触发。

## RxSwift 对照：Single

```swift
let dish: Single<String> = Single.create { single in
    // 后厨做菜……
    single(.success("hi world!"))     // 或 single(.failure(error))
    return Disposables.create()
}

dish
    .subscribe(onSuccess: { print($0) },
               onFailure: { print($0) })
    .disposed(by: bag)

// 等所有
Single.zip(dishA, dishB)
    .subscribe(onSuccess: { a, b in print(a, b) })
```

<Compare :rows='[
  ["取餐小票", "`Future<T>`", "`async throws -> T`", "`Single<T>`"],
  ["叫号成功", "`.then` / `await`", "`try await`", "`onSuccess`"],
  ["做砸了", "`.catchError` / `try-catch`", "`do-catch`", "`onFailure`"],
  ["无论如何收尾", "`.whenComplete` / `finally`", "`defer`", "`.do(onDispose:)` / `onDisposed`"],
  ["等一桌人齐了", "`Future.wait([...])`", "`async let` / `TaskGroup`", "`Single.zip`"],
  ["谁先好用谁", "`Future.any([...])`", "`TaskGroup` 取第一个", "`Observable.amb`"],
  ["设置超时", "`.timeout(Duration(seconds: 3))`", "`Task` + `withTimeout` 自建", "`.timeout(.seconds(3), scheduler:)`"],
  ["取消", "**Future 本身不能取消**（可用 `CancelableOperation`）", "`Task.cancel()`", "`dispose()`"],
  ["只叫一次号", "是", "是", "是（Single）"],
  ["立刻拿到现成结果", "`Future.value(x)`", "直接 `return x`", "`Single.just(x)`"]
]' />

::: warning 一个重要的区别：Future 是“热”的
`Future` 一创建，后厨就**已经开始做**了，不会等你 `await`。RxSwift 的 `Single` 则是“冷”的：只有 `subscribe` 才会开始做。后面“冷流与热流”一章会详细讲。
:::

::: tip 在 Widget 里使用 Future
不要在 `build` 里直接发起请求（`build` 会反复执行）。请在 `initState` 里创建 Future 并保存起来，用 `FutureBuilder` 展示，见“Builder 与 Notifier”一章。
:::

## 仓库里的例子

- `startup_woop/lib/main.dart` 的 `testFutureDalay()`、`testFutureWait()`：直接对应本章的 1、3 小节。
- 试试把 `// throw AssertionError("Error");` 的注释打开，观察 `then` 被跳过、`catchError` 和 `whenComplete` 依次执行。
