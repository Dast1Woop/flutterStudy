# Notifier：有主厨的料理台

<p class="lead">需要“修改状态”时，就请一位<strong>主厨</strong>来：<code>Notifier</code> 持有状态，并提供一组公开方法，UI 只能通过这些方法改状态。</p>

<Story title="故事：购物车归主厨管">

购物车不能让每个服务员随手改。我们请一位**购物车主厨**：

- 他手里有一本**账本**（`state`）：每道菜点了几份。
- 他会几个**技能**（公开方法）：`add`（加一份）、`remove`（减一份）、`clear`（清空）。
- 服务员想改购物车，只能**喊主厨**：“加一份炒饭！”（`ref.read(cartProvider.notifier).add(dish)`）。
- 账本一变，**所有盯着这本账的人**（`ref.watch(cartProvider)`）会自动收到通知。

这样“谁改了账本”只会出现在主厨的代码里，出问题一查就知道。

</Story>

## 一个完整的 Notifier

```dart
class Dish {
  const Dish({required this.id, required this.name, required this.price});
  final String id;
  final String name;
  final double price;
}

class CartNotifier extends Notifier<Map<String, int>> {
  // 1. build 返回初始状态（账本的第一页）
  @override
  Map<String, int> build() => const {};

  // 2. 公开方法 = 主厨的技能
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

// 3. 菜谱卡：告诉 Riverpod 怎么创建这位主厨
final cartProvider =
    NotifierProvider<CartNotifier, Map<String, int>>(CartNotifier.new);
```

三件套：**`build`（初始状态）+ 方法（修改状态）+ `NotifierProvider`（挂到全局）**。

在 UI 里：

```dart
// 读状态（订阅）
final cart = ref.watch(cartProvider);

// 调方法（命令）
ref.read(cartProvider.notifier).add(dish);
```

注意 `cartProvider`（状态）和 `cartProvider.notifier`（主厨本人）是两样东西：

| 写法 | 得到什么 | 是否订阅 |
| --- | --- | --- |
| `ref.watch(cartProvider)` | 当前状态 `Map<String,int>` | 是 |
| `ref.read(cartProvider)` | 当前状态 | 否 |
| `ref.read(cartProvider.notifier)` | `CartNotifier` 对象 | 否 |
| `ref.watch(cartProvider.notifier)` | 通常不需要，Notifier 对象不会变 | — |

## 铁律一：状态必须“不可变地更新”

Riverpod 判断“状态变没变”靠 **`==`**。如果你直接改原来的对象，它认为“还是同一个”，就不会通知任何人。

```dart
void add(Dish dish) {
  state[dish.id] = (state[dish.id] ?? 0) + 1;     // 错：原地修改，不会通知
}
```

```dart
void add(Dish dish) {
  state = {...state, dish.id: (state[dish.id] ?? 0) + 1};   // 对：创建新对象并赋值
}
```

餐厅比喻：**别在旧账本上涂改，写一本新账本换上去**，这样别人才能“对比新旧”。

常见的“不可变更新”写法：

```dart
// List
state = [...state, newItem];                           // 添加
state = state.where((e) => e.id != id).toList();       // 删除
state = [for (final e in state) e.id == id ? e.copyWith(done: true) : e];  // 修改

// Map
state = {...state, key: value};

// 自定义类：用 copyWith（可配合 freezed 自动生成）
state = state.copyWith(loading: true);
```

::: tip 3.0 的变化
Riverpod 3.0 里**所有** Provider 都统一用 `==` 过滤更新（以前有的用 `identical`）。所以让你的状态类实现 `==` / `hashCode`（或用 `freezed` / `equatable`），能避免无意义的重建。
:::

## 铁律二：Notifier 不要写构造函数逻辑

```dart
class CartNotifier extends Notifier<Map<String, int>> {
  CartNotifier() {
    state = {};          // 错：此时 ref 与 state 都还不可用
  }
}
```

初始化一律放 `build`。

## 在 build 里使用 ref：Notifier 也能“依赖别的 Provider”

```dart
class MenuFilterNotifier extends Notifier<String?> {
  @override
  String? build() {
    // 依赖别的 Provider：它变了，build 会重新执行，状态会被重置
    final categories = ref.watch(categoriesProvider);
    return categories.isEmpty ? null : categories.first;
  }

  void select(String? category) => state = category;
}
```

关键点：

- **`build` 里 `ref.watch`**：上游变了，`build` 重跑，状态**重置**。
- **方法里 `ref.read`**：只是临时读取一下，不订阅。

```dart
void checkout() {
  final repo = ref.read(orderRepositoryProvider);   // 方法里用 read
  ...
}
```

## 简单状态：只暴露 set 方法

一个小开关也值得用 Notifier：

```dart
class SearchQuery extends Notifier<String> {
  @override
  String build() => '';
  void set(String value) => state = value;
}
final searchQueryProvider = NotifierProvider<SearchQuery, String>(SearchQuery.new);
```

虽然多写了几行，但好处是：状态的修改入口**唯一**、可测试、可被 `ProviderObserver` 记录日志。

## 对照 SwiftUI

```swift
@Observable
final class Cart {
    private(set) var items: [String: Int] = [:]    // 外部只读

    func add(_ dish: Dish) { items[dish.id, default: 0] += 1 }
    func remove(_ dish: Dish) { ... }
    func clear() { items = [:] }
}

struct MenuPage: View {
    @State private var cart = Cart()               // 或注入 Environment
    var body: some View {
        Button("加入") { cart.add(dish) }
        Text("\(cart.items.count)")
    }
}
```

| 方面 | Riverpod `Notifier` | SwiftUI `@Observable` / `ObservableObject` |
| --- | --- | --- |
| 状态存储 | `state`（单一对象，通常不可变） | 若干 `var` 属性 |
| 触发刷新 | **赋值 `state = 新值`** | 赋值任意被追踪的属性 |
| 变化检测 | `==` 比较新旧 `state` | 属性写入即触发（`@Observable` 按属性精确追踪） |
| 对象怎么共享 | `Provider` 全局声明，`ref.watch` 取用 | `@State` 创建 + `.environment` 注入 |
| 防止外部乱改 | 只能通过 `notifier` 的方法（`state` setter 是 `protected` 风格） | `private(set)` |
| 生命周期 | `autoDispose` 自动管理 | 随 `@State` 所属视图 |

## 对照 RxSwift

```swift
final class CartViewModel {
    private let _items = BehaviorRelay<[String: Int]>(value: [:])
    var items: Observable<[String: Int]> { _items.asObservable() }

    func add(_ dish: Dish) {
        var current = _items.value
        current[dish.id, default: 0] += 1
        _items.accept(current)           // ≈ state = 新值
    }
}
```

<Compare :rows='[
  ["账本", "`state`", "`@Published var items`", "`BehaviorRelay.value`"],
  ["写新账本换上去", "`state = newValue`", "`items = newValue`", "`relay.accept(newValue)`"],
  ["主厨的技能", "Notifier 的公开方法", "`ObservableObject` 的方法", "ViewModel 的方法"],
  ["只对外暴露只读", "只暴露 Provider，不暴露 `state` 的写入", "`private(set)`", "`asObservable()`"],
  ["初始状态", "`build()` 的返回值", "属性默认值", "`BehaviorRelay(value:)`"],
  ["新旧一样不通知", "`==` 相同则不通知", "`@Published` 总是通知；`@Observable` 精确追踪", "`distinctUntilChanged`"]
]' />

## 实战：待办列表

```dart
class Todo {
  const Todo({required this.id, required this.title, this.done = false});
  final String id;
  final String title;
  final bool done;

  Todo copyWith({String? title, bool? done}) =>
      Todo(id: id, title: title ?? this.title, done: done ?? this.done);
}

class TodoList extends Notifier<List<Todo>> {
  @override
  List<Todo> build() => const [];

  void add(String title) {
    state = [...state, Todo(id: DateTime.now().microsecondsSinceEpoch.toString(), title: title)];
  }

  void toggle(String id) {
    state = [
      for (final t in state) t.id == id ? t.copyWith(done: !t.done) : t,
    ];
  }

  void remove(String id) => state = state.where((t) => t.id != id).toList();
}

final todoListProvider = NotifierProvider<TodoList, List<Todo>>(TodoList.new);

// 派生状态：未完成数量
final remainingProvider = Provider<int>((ref) {
  return ref.watch(todoListProvider).where((t) => !t.done).length;
});
```

下一篇讲 `AsyncNotifier`：当状态来自网络，需要“加载 / 成功 / 失败”三态时怎么办。

## 本章小结

- `Notifier` = `build`（初始状态）+ 公开方法（修改状态）。
- 改状态靠**赋值新的不可变对象**，不要原地修改。
- 读状态用 `watch(provider)`，调方法用 `read(provider.notifier)`。
- `build` 里 `watch` 上游，方法里 `read` 临时依赖。
