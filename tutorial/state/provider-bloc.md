# Provider / Bloc：中央厨房

<p class="lead">当状态变得复杂（购物车、登录态、订单进度），就把它从各个桌子里拿出来，交给一个<strong>独立的中央厨房</strong>统一管理。</p>

<Story title="故事：中央厨房">

小店时，每张桌子一个领班就够了。连锁餐厅开了 50 家分店后，大家发现：

- 点单规则、折扣算法、库存，**不该散落在每个服务员脑子里**。
- 于是建一个**中央厨房**：集中管理“购物车”“订单进度”，各分店只负责**订阅**：“中央厨房里订单变了，通知我。”

中央厨房 =
**Provider 的 `ChangeNotifier`**、**Bloc / Cubit**、**Riverpod 的 Notifier**；
SwiftUI 里是 **`ObservableObject` / `@Observable`**；
RxSwift 里是 **ViewModel + Relay/Subject**。

</Story>

## 1. ChangeNotifier + Provider（官方推荐的入门方案）

```dart
class Cart extends ChangeNotifier {
  final List<String> _dishes = [];
  List<String> get dishes => List.unmodifiable(_dishes);

  void add(String dish) {
    _dishes.add(dish);
    notifyListeners();          // 通知所有订阅者
  }
}

void main() => runApp(
  ChangeNotifierProvider(create: (_) => Cart(), child: const MyApp()),
);

// 读取并订阅（数据变就重建）
final dishes = context.watch<Cart>().dishes;

// 只调用方法、不订阅
context.read<Cart>().add('宫保鸡丁');
```

> 需要在 `pubspec.yaml` 里添加依赖 `provider`。Provider 的底层就是上一章的 `InheritedWidget`。

## 2. Bloc / Cubit（事件进、状态出）

```dart
class CartCubit extends Cubit<List<String>> {
  CartCubit() : super(const []);
  void add(String dish) => emit([...state, dish]);   // 发出新状态
}

BlocBuilder<CartCubit, List<String>>(
  builder: (context, dishes) => Text('${dishes.length} 道菜'),
);
```

Bloc 的内部就是 **`Stream`**：它把“事件流”变成“状态流”，和 RxSwift 的 MVVM 思路一脉相承。

## 3. SwiftUI：ObservableObject

```swift
final class Cart: ObservableObject {
    @Published private(set) var dishes: [String] = []
    func add(_ dish: String) { dishes.append(dish) }
}

struct MenuPage: View {
    @StateObject private var cart = Cart()          // 创建并持有
    var body: some View {
        CartView().environmentObject(cart)          // 挂公告栏
    }
}

struct CartView: View {
    @EnvironmentObject var cart: Cart               // 订阅
    var body: some View { Text("\(cart.dishes.count) 道菜") }
}
```

iOS 17 之后的 `@Observable` 宏更简洁：类上标注 `@Observable`，属性变化自动被追踪。

## 4. RxSwift：ViewModel + Relay

```swift
final class CartViewModel {
    private let _dishes = BehaviorRelay<[String]>(value: [])
    var dishes: Observable<[String]> { _dishes.asObservable() }
    var count: Observable<String> { _dishes.map { "\($0.count) 道菜" } }

    func add(_ dish: String) { _dishes.accept(_dishes.value + [dish]) }
}

viewModel.count
    .bind(to: countLabel.rx.text)
    .disposed(by: bag)
```

<Compare title="中央厨房对照" :rows='[
  ["中央厨房（状态容器）", "`ChangeNotifier` / `Cubit` / Riverpod `Notifier`", "`ObservableObject` / `@Observable`", "ViewModel（含 `BehaviorRelay`）"],
  ["通知“有变化”", "`notifyListeners()` / `emit(newState)`", "`@Published` 自动通知", "`accept(newValue)`"],
  ["在大堂安装入口", "`ChangeNotifierProvider` / `BlocProvider`", "`.environmentObject()` / `@StateObject`", "构造注入"],
  ["订阅并随变化刷新", "`context.watch<T>()` / `BlocBuilder` / `Consumer`", "`@EnvironmentObject` / `@ObservedObject`", "`bind(to:)` / `subscribe`"],
  ["只下命令不订阅", "`context.read<T>()`", "直接调方法", "直接调方法"],
  ["局部订阅部分字段", "`context.select((Cart c) => c.count)`", "按属性拆成小对象 / `@Observable` 精确追踪", "`distinctUntilChanged()`"],
  ["内部本质", "`InheritedWidget` + `Listenable` / `Stream`", "Combine `ObservableObjectPublisher`", "`Observable`"]
]' />

::: tip 想深入 Riverpod？
Riverpod 是 Provider 包作者重新设计的下一代方案，已经有一个独立的 12 章详解：[Riverpod 简介与安装](/riverpod/intro)，从 Provider 种类一路讲到测试与点餐实战。
:::

## 怎么选？

| 场景 | 推荐 |
| --- | --- |
| 只有一个页面用 | `setState` |
| 父子两三层 | 回调 + 父组件状态 |
| 跨页面共享、逻辑稍多 | Provider / Riverpod |
| 严格的“事件 → 状态”、团队协作、要测试 | Bloc / Cubit |
| 你本来就爱 Rx 风格 | `rxdart` + `StreamBuilder`（见异步章节） |

::: tip 与 SwiftUI 的迁移直觉
`ChangeNotifier` ≈ `ObservableObject`，`notifyListeners()` ≈ `@Published` 的自动通知，`context.watch` ≈ `@EnvironmentObject`。
:::

## 仓库里的例子

仓库目前还是 `setState` 阶段（`state_manager`、`parent_manage_state`）。当你把 `parent_manage_state` 里的 `_active` 抽成 `class TapState extends ChangeNotifier`，再用 Provider 提供，就完成了从“领班记账”到“中央厨房”的升级。
