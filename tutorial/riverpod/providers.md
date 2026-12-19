# 六种 Provider：该选哪一种

<p class="lead">别问“我该选哪个 Provider”，问“我想返回什么”：一个值、一个 Future，还是一个 Stream？这个值要不要被外部修改？</p>

<Story title="故事：六种菜谱卡">

中央厨房有两个维度来分类菜谱卡：

- **做出来是什么**：一份现成的菜（同步值）、一张取餐小票（`Future`）、还是一条传菜带（`Stream`）。
- **做好之后能不能改**：
  - **固定菜谱**：做好就不动了，客人只能看，如“今日菜单”。
  - **有主厨的料理台**：主厨（`Notifier`）可以随时加料、翻炒、换口味，如“购物车”。

2 × 3 = 6 种菜谱卡。

</Story>

## 六种 Provider 一览

| | 同步值 | Future | Stream |
| --- | --- | --- | --- |
| **不可修改**（只读） | `Provider` | `FutureProvider` | `StreamProvider` |
| **可修改**（有 Notifier） | `NotifierProvider` | `AsyncNotifierProvider` | `StreamNotifierProvider` |

口诀：

- 只是“算出一个值”（含派生值）：不带 Notifier 的三个。
- 需要“提供修改方法”（增删改、提交）：带 Notifier 的三个。
- **最常用的两个**：`FutureProvider`（读取数据）与 `AsyncNotifierProvider`（读取数据并能修改）。

::: info 与 StatelessWidget / StatefulWidget 的类比
官方文档把“只读 / 可修改”比作 `StatelessWidget` / `StatefulWidget`：只读 Provider 是“一个对象、不可变”，Notifier Provider 是“两个对象、可变”（Provider + Notifier，对应 Widget + State）。
:::

## 1. Provider：同步只读值

```dart
// 一个常量、一个配置、一个依赖（比如仓库）
final taxRateProvider = Provider<double>((ref) => 0.06);

// 依赖注入：对外只暴露抽象类型
final dishRepositoryProvider = Provider<DishRepository>((ref) {
  return FakeDishRepository();
});
```

最常见的用途：

1. **提供常量 / 配置**。
2. **依赖注入**：Repository、ApiClient、Dio、SharedPreferences（测试时可以用 `overrides` 换掉）。
3. **派生值**：从别的 Provider 算出来（下一篇详细讲）。

```dart
final cartCountProvider = Provider<int>((ref) {
  final cart = ref.watch(cartProvider);          // 订阅另一个 Provider
  return cart.values.fold(0, (a, b) => a + b);
});
```

## 2. FutureProvider：异步只读值

```dart
final menuProvider = FutureProvider<List<Dish>>((ref) async {
  final repo = ref.watch(dishRepositoryProvider);
  return repo.fetchMenu();                       // 返回 Future 即可
});
```

在 Widget 里它给你的是 `AsyncValue<List<Dish>>`（加载中 / 有数据 / 出错），**不再需要 `FutureBuilder`**：

```dart
final menu = ref.watch(menuProvider);            // AsyncValue<List<Dish>>
return switch (menu) {
  AsyncData(:final value) => DishList(dishes: value),
  AsyncError(:final error) => Text('抱歉：$error'),
  AsyncLoading() => const CircularProgressIndicator(),
};
```

## 3. StreamProvider：流

```dart
final ordersProvider = StreamProvider<List<Order>>((ref) {
  final repo = ref.watch(orderRepositoryProvider);
  return repo.watchOrders();                     // 返回 Stream 即可
});
```

同样得到 `AsyncValue`，**不用 `StreamBuilder`**。订阅与取消都由 Riverpod 自动处理，等于自动 `DisposeBag`。

## 4. NotifierProvider：可修改的同步状态

```dart
class CartNotifier extends Notifier<Map<String, int>> {
  @override
  Map<String, int> build() => {};                // 初始状态

  void add(Dish dish) {
    state = {...state, dish.id: (state[dish.id] ?? 0) + 1};   // 不可变更新
  }
}

final cartProvider =
    NotifierProvider<CartNotifier, Map<String, int>>(CartNotifier.new);
```

详细见下下篇“Notifier”。

## 5. AsyncNotifierProvider：可修改的异步状态

```dart
class MenuNotifier extends AsyncNotifier<List<Dish>> {
  @override
  Future<List<Dish>> build() => ref.watch(dishRepositoryProvider).fetchMenu();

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

## 6. StreamNotifierProvider：可修改的流状态

```dart
class TickNotifier extends StreamNotifier<int> {
  @override
  Stream<int> build() => Stream.periodic(const Duration(seconds: 1), (i) => i);

  void reset() => ref.invalidateSelf();          // 重新订阅
}

final tickProvider = StreamNotifierProvider<TickNotifier, int>(TickNotifier.new);
```

## 决策树

<Compare title="想要什么 → 用什么" :headers='["我想", "选择", "SwiftUI 近似", "RxSwift 近似"]' :rows='[
  ["暴露一个常量或依赖", "`Provider`", "`@Environment` 里的服务对象", "单例 / 依赖注入"],
  ["从别的 Provider 算出一个值", "`Provider` + `ref.watch`", "计算属性", "`combineLatest` + `map`"],
  ["读取一次网络数据并展示", "`FutureProvider`", "`.task { await ... }` + `@State`", "`Single`"],
  ["订阅 WebSocket / 数据库变更", "`StreamProvider`", "`.task { for await ... }`", "`Observable`"],
  ["开关、计数、选中项等简单状态", "`NotifierProvider`", "`@State` / `@Observable`", "`BehaviorRelay`"],
  ["列表数据：加载 + 增删改", "`AsyncNotifierProvider`", "`@Observable` + `async` 方法", "ViewModel + `BehaviorRelay`"],
  ["聊天等需要加工的流状态", "`StreamNotifierProvider`", "`AsyncStream` + `@Observable`", "ViewModel + `Observable`"]
]' />

## Provider 的名字规范

- 变量名以 `Provider` 结尾：`cartProvider`、`menuProvider`。
- Notifier 类名不带 `Provider`：`CartNotifier`。
- 全局 `final`，放在 `providers/` 目录或各 feature 目录的 `*_providers.dart`。

## StateProvider 去哪了？

老教程里常见的 `StateProvider`、`StateNotifierProvider`、`ChangeNotifierProvider` 在 3.0 中被标记为**遗留（legacy）**，不再从主入口导出。要继续使用必须 `import 'package:flutter_riverpod/legacy.dart';`。新代码请直接用 `NotifierProvider`，一个只有 `int` 的计数器也一样：

```dart
class Counter extends Notifier<int> {
  @override
  int build() => 0;
  void increment() => state++;
}
final counterProvider = NotifierProvider<Counter, int>(Counter.new);
```

## 本章小结

- 先想“返回什么”（值 / Future / Stream），再想“要不要提供修改方法”。
- 读取型用 `FutureProvider`，读写型用 `AsyncNotifierProvider`。
- 新代码不要再用 `StateProvider` 等遗留 API。
