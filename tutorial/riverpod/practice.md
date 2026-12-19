# 实战：点餐 App

<p class="lead">把前面学的全部串起来：菜单（异步）、分类与搜索（简单状态）、购物车（可修改状态）、总价（派生状态）、菜品详情（family）、下单（副作用）。代码都可直接运行。</p>

<Story title="故事：开一家会自动算账的小餐厅">

我们要做的店有这些功能：

1. 开门先从后厨**取菜单**（慢，要转圈）。
2. 顾客可以按**分类**、**关键词**筛选。
3. 每道菜可以**加减份数**，右下角永远显示**总数和总价**。
4. 点进购物车，**下单**；成功弹出订单号并清空购物车，失败保留购物车并提示。

最关键的设计：**所有“算出来的东西”（分类列表、筛选结果、总价）都不单独存**，只存最原始的三样——菜单、选中的分类/搜索词、购物车，其余用 `ref.watch` 公式推导。

</Story>

## 项目结构

```text
lib/
  main.dart                 // ProviderScope + MaterialApp
  models.dart               // Dish、CartLine
  data/
    dish_repository.dart    // 抽象仓库 + 假实现
  providers/
    providers.dart          // 所有 Provider
  ui/
    menu_page.dart          // 菜单页
    cart_page.dart          // 购物车页
test/
  providers_test.dart       // 不需要 Widget 的单元测试
  widget_test.dart          // Widget 测试
```

```bash
flutter create restaurant_app
cd restaurant_app
flutter pub add flutter_riverpod
```

## 依赖图

```text
dishRepositoryProvider (服务，可被替换)
        │
        ▼
   menuProvider (FutureProvider，异步菜单)
        │
        ├────────────► categoriesProvider (派生：分类列表)
        │
        ├──┐
selectedCategoryProvider (Notifier) ─┤
searchQueryProvider      (Notifier) ─┼─► visibleDishesProvider (派生：筛选结果)
        │                            │
        └────────────────────────────┘

cartProvider (Notifier：Map<菜id, 份数>)
        │
        ├─► cartCountProvider (派生：总份数)
        └─► cartLinesProvider (派生：明细，另需要 menuProvider)
                  │
                  └─► cartTotalProvider (派生：总价)

orderProvider (AsyncNotifier：下单动作)  ── 读取 cartProvider，成功后清空
dishDetailProvider (family：按 id 查详情)
```

## 第 1 步：模型

```dart
class Dish {
  const Dish({
    required this.id,
    required this.name,
    required this.price,
    required this.category,
  });

  final String id;
  final String name;
  final double price;
  final String category;
}

class CartLine {
  const CartLine({required this.dish, required this.quantity});

  final Dish dish;
  final int quantity;

  double get subtotal => dish.price * quantity;
}
```

## 第 2 步：仓库（后厨的接口）

UI 与 Provider 只依赖抽象类 `DishRepository`，**数据从哪来是它的事**。这里用延迟模拟网络。

```dart
import '../models.dart';

abstract class DishRepository {
  Future<List<Dish>> fetchMenu();
  Future<Dish> fetchDish(String id);

  /// 提交订单，返回订单号。
  Future<String> submitOrder(Map<String, int> items);
}

/// 用延迟模拟“后厨很慢”，方便观察 loading 状态。
class FakeDishRepository implements DishRepository {
  static const _menu = [
    Dish(id: 'd1', name: '宫保鸡丁', price: 28, category: '热菜'),
    Dish(id: 'd2', name: '麻婆豆腐', price: 18, category: '热菜'),
    Dish(id: 'd3', name: '扬州炒饭', price: 16, category: '主食'),
    Dish(id: 'd4', name: '担担面', price: 15, category: '主食'),
    Dish(id: 'd5', name: '凉拌黄瓜', price: 8, category: '凉菜'),
    Dish(id: 'd6', name: '酸梅汤', price: 6, category: '饮品'),
  ];

  @override
  Future<List<Dish>> fetchMenu() async {
    await Future<void>.delayed(const Duration(seconds: 1));
    return _menu;
  }

  @override
  Future<Dish> fetchDish(String id) async {
    await Future<void>.delayed(const Duration(milliseconds: 500));
    return _menu.firstWhere((d) => d.id == id);
  }

  @override
  Future<String> submitOrder(Map<String, int> items) async {
    await Future<void>.delayed(const Duration(seconds: 1));
    if (items.isEmpty) throw StateError('购物车是空的');
    return 'A${DateTime.now().millisecondsSinceEpoch % 10000}';
  }
}
```

## 第 3 步：所有 Provider

```dart
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/dish_repository.dart';
import '../models.dart';

// ---------- 1. 依赖：仓库（后厨的接口） ----------
final dishRepositoryProvider = Provider<DishRepository>(
  (ref) => FakeDishRepository(),
);

// ---------- 2. 异步只读数据：菜单 ----------
final menuProvider = FutureProvider<List<Dish>>((ref) {
  return ref.watch(dishRepositoryProvider).fetchMenu();
});

// ---------- 3. 简单状态：当前分类、搜索词 ----------
class SelectedCategory extends Notifier<String?> {
  @override
  String? build() => null;

  void select(String? category) => state = category;
}

final selectedCategoryProvider =
    NotifierProvider<SelectedCategory, String?>(SelectedCategory.new);

class SearchQuery extends Notifier<String> {
  @override
  String build() => '';

  void set(String value) => state = value;
}

final searchQueryProvider =
    NotifierProvider<SearchQuery, String>(SearchQuery.new);

// ---------- 4. 派生状态：分类列表、筛选后的菜单 ----------
final categoriesProvider = Provider<List<String>>((ref) {
  final dishes = ref.watch(menuProvider).value ?? const <Dish>[];
  return {for (final d in dishes) d.category}.toList();
});

final visibleDishesProvider = Provider<AsyncValue<List<Dish>>>((ref) {
  final menu = ref.watch(menuProvider);
  final category = ref.watch(selectedCategoryProvider);
  final query = ref.watch(searchQueryProvider).trim();

  return menu.whenData((dishes) {
    return dishes.where((d) {
      final matchCategory = category == null || d.category == category;
      final matchQuery = query.isEmpty || d.name.contains(query);
      return matchCategory && matchQuery;
    }).toList();
  });
});

// ---------- 5. 可修改状态：购物车 ----------
class CartNotifier extends Notifier<Map<String, int>> {
  @override
  Map<String, int> build() => const {};

  void add(Dish dish) {
    state = {...state, dish.id: (state[dish.id] ?? 0) + 1};
  }

  void remove(Dish dish) {
    final current = state[dish.id] ?? 0;
    if (current <= 1) {
      state = {...state}..remove(dish.id);
    } else {
      state = {...state, dish.id: current - 1};
    }
  }

  void clear() => state = const {};
}

final cartProvider =
    NotifierProvider<CartNotifier, Map<String, int>>(CartNotifier.new);

// ---------- 6. 派生状态：购物车明细、总价、总数 ----------
final cartLinesProvider = Provider<List<CartLine>>((ref) {
  final dishes = ref.watch(menuProvider).value ?? const <Dish>[];
  final cart = ref.watch(cartProvider);
  return [
    for (final dish in dishes)
      if (cart.containsKey(dish.id))
        CartLine(dish: dish, quantity: cart[dish.id]!),
  ];
});

final cartTotalProvider = Provider<double>((ref) {
  return ref
      .watch(cartLinesProvider)
      .fold(0.0, (sum, line) => sum + line.subtotal);
});

final cartCountProvider = Provider<int>((ref) {
  return ref.watch(cartProvider).values.fold(0, (a, b) => a + b);
});

// ---------- 7. family：按 id 查询单个菜品 ----------
final dishDetailProvider =
    FutureProvider.autoDispose.family<Dish, String>((ref, id) {
  return ref.watch(dishRepositoryProvider).fetchDish(id);
});

// ---------- 8. AsyncNotifier：提交订单（副作用） ----------
class OrderNotifier extends AsyncNotifier<String?> {
  @override
  String? build() => null; // 空闲：还没有下过单

  Future<void> submit() async {
    final items = ref.read(cartProvider);
    state = const AsyncLoading();

    final result = await AsyncValue.guard(
      () => ref.read(dishRepositoryProvider).submitOrder(items),
    );
    if (!ref.mounted) return;

    state = result;
    if (result.hasValue) {
      ref.read(cartProvider.notifier).clear();
    }
  }
}

final orderProvider =
    AsyncNotifierProvider<OrderNotifier, String?>(OrderNotifier.new);
```

看几个关键点：

- **`menuProvider` 是 `FutureProvider`**，菜单只请求一次并缓存，多个 Widget 共享。
- **`categoriesProvider`、`visibleDishesProvider`、`cartLinesProvider`、`cartTotalProvider`、`cartCountProvider`** 都只是 `Provider`：它们没有自己的存储，全是 `ref.watch` 推导出来的。
- **`visibleDishesProvider` 的类型是 `AsyncValue<List<Dish>>`**：菜单还在加载时，它也是 `AsyncLoading`，用 `whenData` 只在有数据时筛选。
- **`CartNotifier` 里每次都创建新 Map**（不可变更新），Riverpod 才会发现变化。
- **`OrderNotifier.submit`** 里 `ref.read` 取购物车，`AsyncValue.guard` 捕获异常，`await` 之后检查 `ref.mounted`。

## 第 4 步：入口

```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'ui/menu_page.dart';

void main() {
  runApp(const ProviderScope(child: RestaurantApp()));
}

class RestaurantApp extends StatelessWidget {
  const RestaurantApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: '点餐',
      theme: ThemeData(colorSchemeSeed: Colors.deepOrange, useMaterial3: true),
      home: const MenuPage(),
    );
  }
}
```

## 第 5 步：菜单页

```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../models.dart';
import '../providers/providers.dart';
import 'cart_page.dart';

class MenuPage extends ConsumerWidget {
  const MenuPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // 副作用：下单结果 -> SnackBar
    ref.listen<AsyncValue<String?>>(orderProvider, (previous, next) {
      final messenger = ScaffoldMessenger.of(context);
      if (next.hasError) {
        messenger.showSnackBar(SnackBar(content: Text('下单失败：${next.error}')));
      } else if (previous?.isLoading == true && next.value != null) {
        messenger.showSnackBar(SnackBar(content: Text('下单成功，订单号 ${next.value}')));
      }
    });

    return Scaffold(
      appBar: AppBar(
        title: const Text('今日菜单'),
        actions: [
          IconButton(
            tooltip: '刷新菜单',
            icon: const Icon(Icons.refresh),
            onPressed: () => ref.invalidate(menuProvider),
          ),
        ],
      ),
      body: const Column(
        children: [
          _SearchField(),
          _CategoryBar(),
          Expanded(child: _DishList()),
        ],
      ),
      floatingActionButton: const _CartButton(),
    );
  }
}

class _SearchField extends ConsumerWidget {
  const _SearchField();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Padding(
      padding: const EdgeInsets.all(12),
      child: TextField(
        decoration: const InputDecoration(
          prefixIcon: Icon(Icons.search),
          hintText: '搜索菜名',
          border: OutlineInputBorder(),
        ),
        onChanged: (v) => ref.read(searchQueryProvider.notifier).set(v),
      ),
    );
  }
}

class _CategoryBar extends ConsumerWidget {
  const _CategoryBar();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final categories = ref.watch(categoriesProvider);
    final selected = ref.watch(selectedCategoryProvider);

    return SizedBox(
      height: 48,
      child: ListView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        children: [
          Padding(
            padding: const EdgeInsets.only(right: 8),
            child: ChoiceChip(
              label: const Text('全部'),
              selected: selected == null,
              onSelected: (_) =>
                  ref.read(selectedCategoryProvider.notifier).select(null),
            ),
          ),
          for (final c in categories)
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: ChoiceChip(
                label: Text(c),
                selected: selected == c,
                onSelected: (_) =>
                    ref.read(selectedCategoryProvider.notifier).select(c),
              ),
            ),
        ],
      ),
    );
  }
}

class _DishList extends ConsumerWidget {
  const _DishList();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return switch (ref.watch(visibleDishesProvider)) {
      AsyncData(:final value) when value.isEmpty =>
        const Center(child: Text('没有符合条件的菜')),
      AsyncData(:final value) => ListView.builder(
          itemCount: value.length,
          itemBuilder: (context, i) => DishTile(dish: value[i]),
        ),
      AsyncError(:final error) => Center(child: Text('抱歉：$error')),
      AsyncLoading() => const Center(child: CircularProgressIndicator()),
    };
  }
}

class DishTile extends ConsumerWidget {
  const DishTile({super.key, required this.dish});

  final Dish dish;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // select：只关心“这道菜的数量”，别的菜变化不会重建这一行
    final quantity = ref.watch(
      cartProvider.select((cart) => cart[dish.id] ?? 0),
    );
    final cart = ref.read(cartProvider.notifier);

    return ListTile(
      title: Text(dish.name),
      subtitle: Text('${dish.category} · ¥${dish.price.toStringAsFixed(0)}'),
      trailing: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (quantity > 0) ...[
            IconButton(
              icon: const Icon(Icons.remove_circle_outline),
              onPressed: () => cart.remove(dish),
            ),
            Text('$quantity'),
          ],
          IconButton(
            icon: const Icon(Icons.add_circle),
            onPressed: () => cart.add(dish),
          ),
        ],
      ),
    );
  }
}

class _CartButton extends ConsumerWidget {
  const _CartButton();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final count = ref.watch(cartCountProvider);
    final total = ref.watch(cartTotalProvider);

    return FloatingActionButton.extended(
      onPressed: () => Navigator.of(context).push(
        MaterialPageRoute<void>(builder: (_) => const CartPage()),
      ),
      icon: Badge(label: Text('$count'), child: const Icon(Icons.shopping_cart)),
      label: Text('¥${total.toStringAsFixed(0)}'),
    );
  }
}
```

重点解读：

| 代码 | 解读 |
| --- | --- |
| `ref.listen<AsyncValue<String?>>(orderProvider, ...)` | 副作用：下单结果 → SnackBar，放在 `build` 顶部 |
| `ref.invalidate(menuProvider)` | “刷新”按钮：让菜单缓存作废并重新请求，菜单区域会重新转圈 |
| `_SearchField` 里 `ref.read(...notifier).set(v)` | 事件回调里用 `read` |
| `_CategoryBar` 里 `watch(categoriesProvider)` 与 `watch(selectedCategoryProvider)` | 只有分类变化才重建，菜单变化不影响它 |
| `_DishList` 里 `switch (ref.watch(visibleDishesProvider))` | 三态展开，且多了一个“空列表”的分支 |
| `DishTile` 里 `cartProvider.select((cart) => cart[dish.id] ?? 0)` | **只订阅这道菜的数量**，加别的菜时这一行不重建 |
| `_CartButton` 里 `watch(cartCountProvider)` / `watch(cartTotalProvider)` | 总数、总价自动更新 |

## 第 6 步：购物车页

```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../providers/providers.dart';

class CartPage extends ConsumerWidget {
  const CartPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final lines = ref.watch(cartLinesProvider);
    final total = ref.watch(cartTotalProvider);
    final order = ref.watch(orderProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('购物车')),
      body: lines.isEmpty
          ? const Center(child: Text('还没有点菜'))
          : ListView(
              children: [
                for (final line in lines)
                  ListTile(
                    title: Text(line.dish.name),
                    subtitle: Text('x${line.quantity}'),
                    trailing: Text('¥${line.subtotal.toStringAsFixed(0)}'),
                  ),
              ],
            ),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: FilledButton(
            onPressed: lines.isEmpty || order.isLoading
                ? null
                : () => ref.read(orderProvider.notifier).submit(),
            child: order.isLoading
                ? const SizedBox(
                    height: 20,
                    width: 20,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : Text('下单 ¥${total.toStringAsFixed(0)}'),
          ),
        ),
      ),
    );
  }
}
```

按钮在 `order.isLoading` 时禁用并转圈，防止重复提交。

## 运行效果

- 打开 App：转圈约 1 秒后出现 6 道菜，顶部有搜索框与分类 Chip。
- 点“+”：右下角的数量与总价立即变化，这一行出现“-”和份数。
- 切换分类、输入“面”：列表实时筛选。
- 点购物车 → 下单：按钮转圈 1 秒，回到上一页会看到“下单成功，订单号 Axxxx”，购物车被清空。

## 扩展练习

1. **菜品详情页**：用 `ref.watch(dishDetailProvider(id))` 做一个详情页，观察离开页面后状态被 `autoDispose` 清理。
2. **搜索防抖**：仿照“family 与生命周期”一章，用 `Future.delayed` + `ref.mounted` 给搜索加 300ms 防抖。
3. **持久化购物车**：把 `SharedPreferences` 放进 Provider（启动时 override），在 `CartNotifier` 里读写。
4. **改成代码生成**：把所有 Provider 改写为 `@riverpod`，对照“代码生成”一章。
5. **错误重试**：让 `fetchMenu` 前两次失败，观察 3.0 的自动重试；再用 `retry: (_, _) => null` 关掉它。

## 对照 SwiftUI 版本的结构

| Riverpod | SwiftUI（`@Observable`） |
| --- | --- |
| `dishRepositoryProvider` | `@Environment(\.dishRepository)` |
| `menuProvider` | `@Observable class MenuModel { var state: Load<[Dish]> }` + `.task { await load() }` |
| `selectedCategoryProvider` / `searchQueryProvider` | `@State var category`、`.searchable(text:)` |
| `visibleDishesProvider` | `var visibleDishes: [Dish]`（计算属性） |
| `CartNotifier` | `@Observable class Cart` |
| `cartTotalProvider` | `var total: Double`（计算属性） |
| `ref.listen(orderProvider, ...)` | `.onChange(of: order.phase)` |
| `provider.select(...)` | `@Observable` 的属性级追踪（天然精确） |
