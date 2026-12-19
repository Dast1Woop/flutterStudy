# 组合与依赖注入：Provider 之间的联动

<p class="lead">Riverpod 最强的地方：Provider 可以 <code>ref.watch</code> 别的 Provider，形成一张<strong>自动联动的依赖图</strong>，就像 Excel 里的公式。</p>

<Story title="故事：套餐价是“公式”，不是“数字”">

餐厅里有三层价格：

1. **单品价**（菜单上的数字）。
2. **购物车明细**：每道菜 × 份数。
3. **应付总价**：所有明细加起来，再减去会员折扣。

服务员**不会**每次都拿计算器算，而是在账单上写了**公式**：`总价 = 明细之和 × 折扣`。任何一个格子变了（加了一道菜、折扣变了），**总价自动更新**。

在 Riverpod 里：每一个格子是一个 Provider，公式就是 `ref.watch`。

</Story>

## 派生状态（Derived State）

```dart
// 基础状态
final cartProvider = NotifierProvider<CartNotifier, Map<String, int>>(CartNotifier.new);
final discountProvider = Provider<double>((ref) => 0.9);        // 会员 9 折

// 派生：明细
final cartLinesProvider = Provider<List<CartLine>>((ref) {
  final dishes = ref.watch(menuProvider).value ?? const <Dish>[];
  final cart = ref.watch(cartProvider);                          // 订阅
  return [
    for (final d in dishes)
      if (cart.containsKey(d.id)) CartLine(dish: d, quantity: cart[d.id]!),
  ];
});

// 派生的派生：总价
final cartTotalProvider = Provider<double>((ref) {
  final lines = ref.watch(cartLinesProvider);
  final discount = ref.watch(discountProvider);
  final sum = lines.fold(0.0, (s, l) => s + l.subtotal);
  return sum * discount;
});
```

依赖图：

```text
menuProvider ─┐
              ├─> cartLinesProvider ─┐
cartProvider ─┘                      ├─> cartTotalProvider
                  discountProvider ──┘
```

任何一个上游变了，下游**自动重算**，并且**只通知真正依赖它的人**。UI 只需 `ref.watch(cartTotalProvider)`。

### 好处

- **没有重复计算**：总价只算一次、缓存起来，多个 Widget 共享。
- **不会忘记更新**：不用手写“购物车变了 → 记得更新总价”。
- **可单独测试**：见“测试”一章。

::: tip 派生值放在 Provider 里，不要放在 Widget 里
在 `build` 里每次重新计算总价，会让多个 Widget 重复计算，也难以测试。把它抽成 Provider。
:::

## 对照 SwiftUI / RxSwift

```swift
// SwiftUI：计算属性
@Observable final class Cart {
    var items: [String: Int] = [:]
    var discount = 0.9
    var total: Double { lines.reduce(0) { $0 + $1.subtotal } * discount }   // 自动追踪依赖
}
```

```swift
// RxSwift：combineLatest + map
let total = Observable
    .combineLatest(cart, menu, discount) { cart, menu, discount in
        lines(cart, menu).reduce(0) { $0 + $1.subtotal } * discount
    }
    .distinctUntilChanged()
    .share(replay: 1)
```

<Compare :rows='[
  ["总价公式", "`Provider` 里 `ref.watch(...)`", "计算属性", "`combineLatest` + `map`"],
  ["自动联动", "`ref.watch` 建立依赖", "`@Observable` 自动追踪读取过的属性", "`combineLatest` 的各个输入"],
  ["多人共享一次计算", "Provider 缓存", "对象上的属性（天然共享）", "`share(replay: 1)`"],
  ["值没变不通知", "`==` 相同则不通知下游", "`@Observable` 按属性变化触发", "`distinctUntilChanged()`"],
  ["依赖关系可见", "代码里的 `ref.watch` 一目了然", "隐式（读取了谁就依赖谁）", "显式在 `combineLatest` 参数里"],
  ["上游异步", "`ref.watch(p.future)` / `AsyncValue`", "`await` 之后再算", "`flatMapLatest`"]
]' />

## ref.watch 与 ref.read 在 Provider 里的区别

```dart
class OrderNotifier extends AsyncNotifier<String?> {
  @override
  String? build() {
    // build 中：用 watch。上游变了，build 重跑，状态重置
    ref.watch(currentUserProvider);
    return null;
  }

  Future<void> submit() async {
    // 方法中：用 read。只取当前值，不订阅
    final items = ref.read(cartProvider);
    ...
  }
}
```

| 位置 | 用什么 | 原因 |
| --- | --- | --- |
| Provider 函数 / `Notifier.build` | `ref.watch` | 建立依赖，上游变了要重算 |
| Notifier 的方法（事件处理） | `ref.read` | 只是用一下当前值 |
| 想在上游变化时做副作用而不重建 | `ref.listen` | 不重建，只执行回调 |

## ref.listen：上游变了，我做点事但不重置自己

```dart
class CartNotifier extends Notifier<Map<String, int>> {
  @override
  Map<String, int> build() {
    // 用户退出登录时，清空购物车；但不要因为 user 变化而重建整个 build
    ref.listen(currentUserProvider, (previous, next) {
      if (next == null) state = const {};
    });
    return const {};
  }
}
```

## 依赖注入：用 Provider 提供“服务”

Provider 最常见的用途之一就是暴露**服务对象**（仓库、API 客户端、数据库、定时器），并让它们**可被替换**。

```dart
// 抽象：后厨的接口
abstract class DishRepository {
  Future<List<Dish>> fetchMenu();
}

// 具体：真实实现与假实现
class HttpDishRepository implements DishRepository { ... }
class FakeDishRepository implements DishRepository { ... }

// 菜谱卡：默认使用真实的
final dishRepositoryProvider = Provider<DishRepository>((ref) {
  final client = ref.watch(httpClientProvider);      // 仓库依赖 httpClient，也是 Provider
  return HttpDishRepository(client);
});

// 上层只依赖抽象
final menuProvider = FutureProvider<List<Dish>>((ref) {
  return ref.watch(dishRepositoryProvider).fetchMenu();
});
```

好处：

- 业务 Provider 完全不知道数据从哪来（网络 / 本地 / 假数据）。
- 测试和演示时，**一行 override 就能换掉**。

## overrides：换成“试吃版”

```dart
void main() {
  runApp(
    ProviderScope(
      overrides: [
        // 开发环境用假数据
        dishRepositoryProvider.overrideWith((ref) => FakeDishRepository()),
        // 或者直接给定一个现成的值
        dishRepositoryProvider.overrideWithValue(FakeDishRepository()),
      ],
      child: const MyApp(),
    ),
  );
}
```

常见的 override 方法：

| 方法 | 适用 | 说明 |
| --- | --- | --- |
| `overrideWith((ref) => ...)` | 所有 Provider | 换一个构建函数 |
| `overrideWithValue(value)` | `Provider`、`FutureProvider`、`StreamProvider` | 直接给值（异步的给 `AsyncValue`） |
| `overrideWithBuild((ref, notifier) => ...)` | Notifier 类 | 只替换 `build`，保留其方法 |
| `p('arg').overrideWith(...)` | family 的某一个参数 | 只换一个参数 |
| `p.overrideWith((ref, arg) => ...)` | family 全部参数 | 全部换掉 |

### 启动时需要异步初始化的依赖

像 `SharedPreferences` 这类必须 `await` 才能得到的对象，常见做法是**启动前初始化，再 override**：

```dart
final sharedPrefsProvider = Provider<SharedPreferences>((ref) {
  throw UnimplementedError('必须在 ProviderScope 中 override');
});

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final prefs = await SharedPreferences.getInstance();

  runApp(
    ProviderScope(
      overrides: [sharedPrefsProvider.overrideWithValue(prefs)],
      child: const MyApp(),
    ),
  );
}
```

`ref.watch(sharedPrefsProvider)` 之后就像普通同步依赖一样使用。

## 局部作用域（Scoping）：列表项里的“当前菜品”

有时同一个 Provider 在**不同子树里要有不同的值**，比如一个列表，每一行都读取“当前这一行的菜品”，而不是一层层往下传参数：

```dart
// 声明：默认抛异常，强制每个使用处必须提供
final currentDishProvider = Provider<Dish>(
  (ref) => throw UnimplementedError(),
  dependencies: const [],              // 声明：这个 Provider 会在子树中被 override
);

ListView.builder(
  itemCount: dishes.length,
  itemBuilder: (context, i) => ProviderScope(
    overrides: [currentDishProvider.overrideWithValue(dishes[i])],   // 每一行一个小作用域
    child: const DishRow(),
  ),
);

class DishRow extends ConsumerWidget {
  const DishRow({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final dish = ref.watch(currentDishProvider);        // 取到“这一行”的菜
    return ListTile(title: Text(dish.name));
  }
}
```

这类似于 SwiftUI 的 `ForEach` 里给每个子视图注入各自的 `.environment`。多数情况下，**直接给 `DishRow(dish: d)` 传参更简单**，只有当参数需要穿过很多层 Widget 时才用 scoping。

## 本章小结

- Provider 里 `ref.watch` 别的 Provider = “公式”，上游变下游自动重算。
- Provider 的构建函数 / `build` 里用 `watch`，事件方法里用 `read`，副作用用 `listen`。
- 服务对象（仓库、客户端）也放进 Provider，业务只依赖抽象，测试时 `overrides` 一换。
- 需要启动前异步初始化的依赖：`throw UnimplementedError()` + `overrideWithValue`。
