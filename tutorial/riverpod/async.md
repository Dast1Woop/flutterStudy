# 异步：AsyncValue 与 AsyncNotifier

<p class="lead">网络请求有三种结局：还没好、成功、失败。Riverpod 用一个对象 <code>AsyncValue</code> 把它们装起来，从此告别 <code>FutureBuilder</code>。</p>

<Story title="故事：桌边电子屏的三种画面">

每张桌子都有一块电子屏，显示这道菜的进度：

- **排队中**（`AsyncLoading`）：转圈圈。
- **已上菜**（`AsyncData`）：显示菜名。
- **卖完了**（`AsyncError`）：显示“抱歉”和原因。

这块电子屏就是 `AsyncValue<T>`。它是**密封类（sealed）**，只有这三种画面，编译器会提醒你每一种都要处理。

另外它还有个聪明的特性：**重新取餐时，屏幕可以一边转圈、一边继续显示旧菜**（`isRefreshing` / `isReloading`），不会一闪变白。

</Story>

## AsyncValue 的三种状态

```dart
AsyncValue<List<Dish>> menu = ref.watch(menuProvider);
```

| 子类 | 含义 | 常用属性 |
| --- | --- | --- |
| `AsyncLoading<T>` | 加载中 | `progress`（可选，0~1） |
| `AsyncData<T>` | 有数据 | `value` |
| `AsyncError<T>` | 出错了 | `error`、`stackTrace` |

通用属性（任何状态都可用）：

```dart
menu.isLoading       // 是否在加载（含刷新时）
menu.hasValue        // 是否有值（刷新时也可能是 true，保留着旧值）
menu.hasError        // 是否有错误
menu.value           // T?：有值就是值，否则 null（3.0 起取代了 valueOrNull）
menu.requireValue    // T：没有值就抛异常，确定有值时用
menu.error           // Object?
menu.isRefreshing    // 刷新中：保留旧值，同时重新加载
menu.isReloading     // 依赖变化导致的重载
```

## 在 UI 里展示：三种写法

### 写法 1：switch 模式匹配（推荐，Dart 3）

```dart
return switch (ref.watch(menuProvider)) {
  AsyncData(:final value) => DishList(dishes: value),
  AsyncError(:final error) => ErrorView(message: '$error'),
  AsyncLoading() => const Center(child: CircularProgressIndicator()),
};
```

少写一种会**编译报错**，这是“密封类”的好处。

### 写法 2：`when`

```dart
final menu = ref.watch(menuProvider);
return menu.when(
  data: (dishes) => DishList(dishes: dishes),
  error: (e, st) => ErrorView(message: '$e'),
  loading: () => const Center(child: CircularProgressIndicator()),
);
```

### 写法 3：先取值，其余情况兜底

```dart
final dishes = ref.watch(menuProvider).value;
if (dishes == null) return const CircularProgressIndicator();
return DishList(dishes: dishes);
```

## 刷新时保留旧数据

默认情况下，`ref.refresh` / `ref.invalidate` 触发重新加载时，`when` **仍然会**把“带旧数据的加载中”当作 `loading` 分支（可以通过参数改）：

```dart
menu.when(
  skipLoadingOnRefresh: true,   // 刷新时：跳过 loading 分支，继续显示旧 data（默认 true）
  skipLoadingOnReload: false,   // 依赖变化引起的重载：默认显示 loading
  data: ..., error: ..., loading: ...,
);
```

下拉刷新示例：

```dart
RefreshIndicator(
  onRefresh: () => ref.refresh(menuProvider.future),     // 等待新的结果
  child: ...,
)
```

`provider.future` 是一个 `Future`，可以 `await`，用于需要“等它加载完”的场景（包括下拉刷新的转圈结束时机）。

## FutureProvider：只读

```dart
final menuProvider = FutureProvider<List<Dish>>((ref) async {
  final repo = ref.watch(dishRepositoryProvider);
  return repo.fetchMenu();
});
```

特点：

- **第一次被 `watch` 才开始执行**（懒加载）。
- 结果被**缓存**，多个 Widget `watch` 同一个 Provider，只发一次请求。
- 依赖的 Provider 变了会**自动重新请求**（因为用了 `ref.watch`）。

## AsyncNotifier：读取 + 修改

当列表需要“增、删、改、重载”时，用 `AsyncNotifier`：

```dart
class MenuNotifier extends AsyncNotifier<List<Dish>> {
  @override
  Future<List<Dish>> build() {
    // 初始加载。依赖了 repo，repo 变了会重新执行
    return ref.watch(dishRepositoryProvider).fetchMenu();
  }

  /// 下架一道菜：乐观更新 + 失败回滚
  Future<void> removeDish(String id) async {
    final previous = state;                       // 备份电子屏当前画面
    final current = state.value;
    if (current == null) return;

    state = AsyncData(current.where((d) => d.id != id).toList());   // 先改界面（乐观）
    try {
      await ref.read(dishRepositoryProvider).delete(id);
    } catch (e, st) {
      state = previous;                           // 失败：恢复旧画面
      Error.throwWithStackTrace(e, st);           // 继续向上抛，让 UI 提示
    }
  }

  /// 重新加载：先转圈，再用结果替换
  Future<void> reload() async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(
      () => ref.read(dishRepositoryProvider).fetchMenu(),
    );
  }
}

final menuNotifierProvider =
    AsyncNotifierProvider<MenuNotifier, List<Dish>>(MenuNotifier.new);
```

要点：

- `build` 返回 `Future<T>`，期间状态自动是 `AsyncLoading`。
- `state` 的类型是 `AsyncValue<T>`，赋值用 `AsyncData(...)`、`AsyncLoading()`、`AsyncError(e, st)`。
- **`AsyncValue.guard(() => future)`**：执行并把异常自动变成 `AsyncError`，省掉 `try/catch`。

### 用 `ref.mounted` 防止“离席后还在改账本”

```dart
Future<void> submit() async {
  state = const AsyncLoading();
  final result = await AsyncValue.guard(() => repo.submit());
  if (!ref.mounted) return;           // await 期间 Provider 可能已被销毁
  state = result;
}
```

3.0 起，Provider 销毁后再使用 `ref` 会**抛异常**（`UnmountedRefException`）。凡是在 `await` 之后要用 `ref` 或 `state`，先检查 `ref.mounted`。这和 Flutter 的 `if (!mounted) return;` 是同一个习惯。

## StreamProvider / StreamNotifier

```dart
final ordersProvider = StreamProvider<List<Order>>((ref) {
  final repo = ref.watch(orderRepositoryProvider);
  return repo.watchOrders();
});

// 在 UI 中
final orders = ref.watch(ordersProvider);        // 仍然是 AsyncValue
```

- 每来一个新值，`AsyncValue` 变成新的 `AsyncData`。
- 取消订阅由 Riverpod 负责，Provider 销毁时流自动被取消。
- 手动创建的 `StreamController` 要自己 `ref.onDispose(controller.close)`。

```dart
final countdownProvider = StreamProvider.autoDispose<int>((ref) {
  final controller = StreamController<int>();
  var n = 10;
  final timer = Timer.periodic(const Duration(seconds: 1), (t) {
    controller.add(n--);
    if (n < 0) { t.cancel(); controller.close(); }
  });
  ref.onDispose(() {            // 收桌子
    timer.cancel();
    controller.close();
  });
  return controller.stream;
});
```

## 把异步 Provider 当作同步依赖来用

一个 Provider 依赖另一个异步 Provider 时，有两种取法：

```dart
// 方式 1：取 AsyncValue（不等待，自己处理 loading / error）
final filteredMenuProvider = Provider<AsyncValue<List<Dish>>>((ref) {
  final menu = ref.watch(menuProvider);                   // AsyncValue<List<Dish>>
  final category = ref.watch(selectedCategoryProvider);
  return menu.whenData(                                   // 只在有数据时加工
    (dishes) => category == null
        ? dishes
        : dishes.where((d) => d.category == category).toList(),
  );
});

// 方式 2：取 .future（在异步 Provider 里 await 它）
final menuCountProvider = FutureProvider<int>((ref) async {
  final dishes = await ref.watch(menuProvider.future);    // 等到有数据
  return dishes.length;
});
```

`whenData` 就像 RxSwift 里的 `map`，只在 `data` 状态下变换，`loading` / `error` 原样传下去。

## 对照 SwiftUI

```swift
enum Load<T> { case loading, data(T), error(Error) }   // 你自己定义的“电子屏三态”

@Observable final class MenuModel {
    var state: Load<[Dish]> = .loading
    func load() async {
        state = .loading
        do { state = .data(try await repo.fetchMenu()) }
        catch { state = .error(error) }
    }
}

// 视图
switch model.state {
case .loading:      ProgressView()
case .data(let d):  DishList(dishes: d)
case .error(let e): Text("抱歉：\(e.localizedDescription)")
}
```

## 对照 RxSwift

```swift
let menu: Observable<[Dish]> = refresh
    .startWith(())
    .flatMapLatest { repo.fetchMenu().asObservable().materialize() }   // 把 next/error 变成事件值
    .share(replay: 1)

menu.map { event -> UIState in
    switch event {
    case .next(let d): return .data(d)
    case .error(let e): return .error(e)
    case .completed: return .loading
    }
}
```

<Compare :rows='[
  ["电子屏三态", "`AsyncValue`（`AsyncLoading` / `AsyncData` / `AsyncError`）", "自定义 `enum Load<T>`", "`materialize()` 得到 `Event`"],
  ["只在有数据时加工", "`value.whenData(...)`", "`if case .data(let d) = state`", "`map`"],
  ["把异常变成状态", "`AsyncValue.guard(() => ...)`", "`do-catch` 里赋值", "`catch` / `materialize()`"],
  ["手动刷新", "`ref.invalidate(p)` / `ref.refresh(p)`", "再次调用 `await load()`", "`refresh.onNext(())`（配合 `flatMapLatest`）"],
  ["刷新时保留旧画面", "`isRefreshing` + `skipLoadingOnRefresh`", "不清空 `state` 直接请求", "`scan` 保留上一个值"],
  ["依赖变了重新请求", "`ref.watch` 自动重跑", "`.task(id:)`", "`flatMapLatest`"],
  ["取消上一次请求", "自动（依赖变化时旧结果被丢弃）", "`.task(id:)` 自动取消", "`flatMapLatest`"],
  ["多处共享同一次请求", "Provider 缓存", "放在共享的 `@Observable`", "`share(replay: 1)`"]
]' />

## 3.0 新特性：自动重试

Riverpod 3.0 起，**Provider 初始化失败时默认会自动重试**（指数退避，最多 10 次），像后厨“做砸了自动重做几次”。

- `Error`（程序 bug）和 `ProviderException` 默认**不重试**。
- 想关掉重试：

```dart
// 全局关闭
ProviderScope(retry: (retryCount, error) => null, child: const MyApp());

// 针对某个 Provider
final menuProvider = FutureProvider<List<Dish>>(
  (ref) async { ... },
  retry: (retryCount, error) => null,
);

// 自定义：最多重试 3 次，每次间隔 1 秒
Duration? limited(int retryCount, Object error) =>
    retryCount < 3 ? const Duration(seconds: 1) : null;
```

::: warning 错误类型变了
3.0 起，读取失败的 Provider 抛出的是 `ProviderException`，原始错误在 `.exception` 里。如果你是通过 `AsyncValue.error` 检查错误，不受影响；只有 `try { await ref.read(p.future) } on SomeError` 这种写法需要改。
:::

## 本章小结

- `AsyncValue` = 电子屏三态，密封类，用 `switch` 或 `when` 展开。
- 只读用 `FutureProvider` / `StreamProvider`；读写用 `AsyncNotifier` / `StreamNotifier`。
- `AsyncValue.guard` 把异常变成 `AsyncError`；`await` 之后先检查 `ref.mounted`。
- 刷新用 `ref.invalidate` / `ref.refresh`，并留意 `skipLoadingOnRefresh`。
