# 测试 Riverpod

<p class="lead">Riverpod 最被称赞的地方之一：<strong>不用搭任何 Widget 树，就能测试业务逻辑</strong>。只需要一个 <code>ProviderContainer</code>。</p>

<Story title="故事：不开店也能试菜">

想试“购物车算价”的流程，没必要真的开一家店、请顾客、点菜。在**试吃间**里（`ProviderContainer`）：

- 放一个**假后厨**（override 仓库），菜单瞬间就好、不会失败（或故意让它失败）。
- 直接**喊主厨**加几份菜，看看账单对不对。
- 每次试菜用**新的试吃间**，上一次剩的菜不会影响这一次。

</Story>

## 三种测试

<Compare title="测试分层" :headers='["层", "Riverpod 里怎么做", "SwiftUI", "RxSwift"]' :rows='[
  ["试菜员（单元测试）", "`test()` + `ProviderContainer.test()`，无 Flutter 依赖", "`XCTest` 测试 `@Observable` 类", "`RxTest` + `TestScheduler`"],
  ["模拟顾客（Widget 测试）", "`testWidgets` + `ProviderScope(overrides: ...)`", "ViewInspector / Snapshot 测试", "`RxBlocking`"],
  ["整店彩排（集成测试）", "`integration_test`", "`XCUITest`", "XCUITest"]
]' />

## 单元测试：ProviderContainer.test()

```dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('购物车：加、减、清空', () {
    // 每个测试创建自己的 container，测试结束自动销毁（3.0 的 ProviderContainer.test）
    final container = ProviderContainer.test();
    final cart = container.read(cartProvider.notifier);

    cart.add(dish);
    cart.add(dish);
    expect(container.read(cartProvider), {'a': 2});

    cart.remove(dish);
    expect(container.read(cartProvider), {'a': 1});

    cart.clear();
    expect(container.read(cartProvider), isEmpty);
  });
}
```

::: warning 不要在测试之间共享 container
共享会让上一个测试遗留的状态影响下一个测试，出现“单独跑能过、一起跑失败”。每个 `test` 一个新 container。
:::

### Override：换成假后厨

```dart
class InstantRepository implements DishRepository {
  static const dishes = [
    Dish(id: 'a', name: '炒饭', price: 10, category: '主食'),
    Dish(id: 'b', name: '汤', price: 5, category: '饮品'),
  ];

  @override
  Future<List<Dish>> fetchMenu() async => dishes;      // 不延迟
  @override
  Future<Dish> fetchDish(String id) async => dishes.firstWhere((d) => d.id == id);
  @override
  Future<String> submitOrder(Map<String, int> items) async => 'T1';
}

ProviderContainer makeContainer([DishRepository? repo]) {
  return ProviderContainer.test(
    overrides: [
      dishRepositoryProvider.overrideWithValue(repo ?? InstantRepository()),
    ],
  );
}
```

### 测试派生状态

```dart
test('派生状态：总价与数量随购物车自动更新', () async {
  final container = makeContainer();
  await container.read(menuProvider.future);              // 等菜单加载完
  final cart = container.read(cartProvider.notifier);

  expect(container.read(cartTotalProvider), 0);

  cart.add(InstantRepository.dishes[0]);   // 10
  cart.add(InstantRepository.dishes[1]);   // 5
  cart.add(InstantRepository.dishes[1]);   // 5

  expect(container.read(cartTotalProvider), 20);
  expect(container.read(cartCountProvider), 3);
});
```

### 测试异步：读 `.future`，或用 `listen` 保活

```dart
// 方式 1：await provider.future
final dish = await container.read(dishDetailProvider('a').future);
expect(dish.name, '炒饭');

// 方式 2：autoDispose 的 Provider 要用 listen 保活，否则 read 完可能被销毁
final subscription = container.listen(orderProvider, (_, _) {});
await container.read(orderProvider.notifier).submit();
expect(subscription.read().value, 'T1');
```

### 测试失败路径

```dart
class FailingRepository extends InstantRepository {
  @override
  Future<String> submitOrder(Map<String, int> items) async =>
      throw StateError('后厨着火了');
}

test('下单失败：进入 AsyncError，购物车保留', () async {
  final container = makeContainer(FailingRepository());
  final subscription = container.listen(orderProvider, (_, _) {});
  container.read(cartProvider.notifier).add(InstantRepository.dishes[0]);

  await container.read(orderProvider.notifier).submit();

  expect(subscription.read().hasError, isTrue);
  expect(container.read(cartProvider), isNotEmpty);   // 购物车没有被清空
});
```

### 记录状态变化

```dart
test('状态变化序列', () {
  final container = ProviderContainer.test();
  final states = <Map<String, int>>[];
  container.listen(cartProvider, (previous, next) => states.add(next));

  container.read(cartProvider.notifier).add(dish);
  container.read(cartProvider.notifier).clear();

  expect(states, [{'a': 1}, <String, int>{}]);
});
```

## Widget 测试：ProviderScope + overrides

```dart
testWidgets('点菜后，购物车按钮的总价会变化', (tester) async {
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        dishRepositoryProvider.overrideWithValue(InstantRepository()),
      ],
      child: const RestaurantApp(),
    ),
  );

  expect(find.byType(CircularProgressIndicator), findsOneWidget);   // 菜单加载中
  await tester.pumpAndSettle();
  expect(find.text('炒饭'), findsOneWidget);
  expect(find.text('¥0'), findsOneWidget);

  await tester.tap(find.byIcon(Icons.add_circle).first);
  await tester.pump();

  expect(find.text('¥10'), findsOneWidget);
});
```

和普通 Widget 测试相比，只多了两点：**`pumpWidget` 里包一层 `ProviderScope`**，以及**用 `overrides` 注入假依赖**。

需要在 Widget 测试里直接操作 Provider 时，用 3.0 新增的 `tester.container()`：

```dart
final container = tester.container();
container.read(cartProvider.notifier).add(dish);
await tester.pump();
```

## 其它常用的 override

```dart
ProviderContainer.test(
  overrides: [
    // 只替换 Notifier 的 build（初始状态），保留其方法
    counterProvider.overrideWithBuild((ref, notifier) => 42),

    // 直接给异步 Provider 一个状态
    menuProvider.overrideWithValue(const AsyncValue.data([])),
    menuProvider.overrideWithValue(const AsyncValue.loading()),
    menuProvider.overrideWithValue(AsyncValue.error('boom', StackTrace.empty)),

    // family：只覆盖某个参数 / 覆盖全部参数
    dishDetailProvider('a').overrideWith((ref) async => dish),
    dishDetailProvider.overrideWith((ref, id) async => dish),
  ],
);
```

`overrideWithValue(AsyncValue.loading())` 非常适合给“加载态”“错误态”做 Widget 测试，不用真的等待。

## 不建议 mock Notifier

官方的建议是：**不要 mock Notifier 本身**，因为 Notifier 脱离 Provider 无法单独创建。更好的做法是像本章这样 **mock 它依赖的仓库（Repository）**，让真正的 Notifier 跑起来。

如果非要 mock Notifier，Mock 类必须**继承**对应的基类（不能只是 `implements`）：

```dart
class MyNotifierMock extends Notifier<int> with Mock implements MyNotifier {}
```

## 对照

<Compare :rows='[
  ["试吃间", "`ProviderContainer.test()`", "直接 `let model = Cart()`", "`TestScheduler`"],
  ["假后厨", "`overrides: [repo.overrideWithValue(Fake())]`", "构造注入 `Cart(repo: Fake())`", "注入测试用 `Observable`"],
  ["读当前值", "`container.read(p)`", "`model.total`", "`observer.events.last`"],
  ["记录变化序列", "`container.listen(p, (prev, next) => list.add(next))`", "`withObservationTracking` / 手动记录", "`scheduler.createObserver`"],
  ["等待异步", "`await container.read(p.future)`", "`await model.load()`", "`toBlocking().first()`"],
  ["测试之间隔离", "每个测试一个新 container", "每个测试新建对象", "新建 `DisposeBag`"]
]' />

## 本章小结

- 逻辑测试：`ProviderContainer.test()` + `read` / `listen` + `overrides`。
- Widget 测试：`ProviderScope(overrides: ...)`，需要时用 `tester.container()`。
- 每个测试一个新容器；autoDispose 的 Provider 用 `listen` 保活。
- mock 仓库，不要 mock Notifier。
