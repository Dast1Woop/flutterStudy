# 运算符：传菜带上的加工站

<p class="lead">传菜带上可以装“加工站”：切配、挑拣、合并、限速。Stream 和 RxSwift 都有一整套这样的运算符。</p>

<Story title="故事：传菜带上的加工站">

寿司从后厨出来，不一定原样送到顾客面前：

- **挑拣站**（`where` / `filter`）：把不新鲜的剔掉。
- **加工站**（`map`）：给每盘寿司贴上价格标签。
- **拆分站**（`expand` / `flatMap`）：一整只龙虾拆成三份。
- **限流站**（`debounce` / `throttle`）：顾客连续敲桌子催菜，服务员**等他停下来**再去后厨，别每敲一下就跑一趟。
- **合并站**（`merge` / `combineLatest`）：两条传菜带汇成一条，或把“主食”和“汤”配成套餐。
- **只要前几盘**（`take`）：每人限量三盘。

</Story>

## 一条处理链

```dart
// Dart 内置
Stream<int>.periodic(const Duration(milliseconds: 300), (i) => i)
    .where((n) => n.isEven)          // 挑拣
    .map((n) => n * 10)              // 加工
    .take(5)                         // 限量
    .listen(print);
```

```swift
// RxSwift
Observable<Int>.interval(.milliseconds(300), scheduler: MainScheduler.instance)
    .filter { $0 % 2 == 0 }
    .map { $0 * 10 }
    .take(5)
    .subscribe(onNext: { print($0) })
    .disposed(by: bag)
```

## 运算符对照

<Compare title="Dart Stream / rxdart ↔ RxSwift" :headers='["加工站", "Dart（内置）", "rxdart（扩展）", "RxSwift"]' :rows='[
  ["加工每盘", "`map`", "—", "`map`"],
  ["挑拣", "`where`", "—", "`filter`"],
  ["限量", "`take(n)` / `takeWhile`", "—", "`take(n)` / `take(while:)`"],
  ["跳过前几盘", "`skip(n)` / `skipWhile`", "—", "`skip(n)` / `skip(while:)`"],
  ["去重", "`distinct()`", "—", "`distinctUntilChanged()`"],
  ["拆分成多盘", "`expand`", "—", "`flatMap { Observable.from($0) }`"],
  ["每盘再异步加工", "`asyncMap`", "—", "`flatMap { Observable }`"],
  ["每盘换成一条新带，依次接上", "`asyncExpand`", "`concatMap`", "`concatMap`"],
  ["改口了：丢弃旧带，只看最新", "—", "`switchMap`", "`flatMapLatest`"],
  ["累积（求和）", "`fold` / `reduce`（Future）", "`scan`", "`scan` / `reduce`"],
  ["顾客停下才下单", "—", "`debounceTime`", "`debounce`"],
  ["限速：每秒最多一次", "—", "`throttleTime`", "`throttle`"],
  ["两条带配成套餐", "—", "`Rx.combineLatest2`", "`combineLatest`"],
  ["按序配对", "—", "`Rx.zip2`", "`zip`"],
  ["汇成一条", "`StreamGroup.merge`（package:async）", "`Rx.merge`", "`merge`"],
  ["先上开胃菜", "—", "`startWith`", "`startWith`"],
  ["失败后重试", "—", "`retry`", "`retry`"],
  ["超时", "`timeout`", "—", "`timeout`"],
  ["失败改上替代菜", "`handleError` / `transform`", "`onErrorReturn`", "`catchAndReturn` / `catch`"],
  ["每盘做点别的（观察不改）", "—", "`doOnData`", "`do(onNext:)`"],
  ["换到主线程出菜", "不需要：默认在主 isolate", "—", "`observe(on: MainScheduler.instance)`"]
]' />

::: info 关于 rxdart
Dart 内置的 Stream 只提供基础运算符。更丰富的（`debounceTime`、`switchMap`、`combineLatest`）在 **`rxdart`** 包里，名称和语义很接近 RxSwift / RxJS，使用方式是 `import 'package:rxdart/rxdart.dart';`。
:::

## 实战：搜索框防抖

顾客在搜索框打字，每个字都发请求太浪费。等他停顿 300 毫秒再搜：

```dart
final _query = BehaviorSubject<String>();            // rxdart

@override
void initState() {
  super.initState();
  _sub = _query
      .debounceTime(const Duration(milliseconds: 300))
      .distinct()
      .switchMap((q) => Stream.fromFuture(searchApi(q)))   // 只要最新一次的结果
      .listen((results) => setState(() => _results = results));
}

TextField(onChanged: _query.add);
```

```swift
searchBar.rx.text.orEmpty
    .debounce(.milliseconds(300), scheduler: MainScheduler.instance)
    .distinctUntilChanged()
    .flatMapLatest { api.search($0) }
    .bind(to: tableView.rx.items) { ... }
    .disposed(by: bag)
```

```swift
// SwiftUI
.searchable(text: $query)
.task(id: query) {
    do {
        try await Task.sleep(nanoseconds: 300_000_000)   // query 变了，旧任务被取消并抛错
        results = await api.search(query)
    } catch { /* 被新输入取消，什么都不做 */ }
}
```

`switchMap` / `flatMapLatest` 的意义：顾客改口了，**先前那张点单作废**，只关心最新的那张。SwiftUI 的 `.task(id:)` 用“取消旧任务”达成了同样的效果。

## 如何选择

| 你想 | 用 |
| --- | --- |
| 简单转换，不想引依赖 | Dart 内置：`map` `where` `take` `asyncMap` |
| 防抖、合并、切换、重试 | `rxdart`，或手写 `Timer` |
| 本来就是 Rx 老手 | 直接用 `rxdart`，API 几乎一一对应 |
