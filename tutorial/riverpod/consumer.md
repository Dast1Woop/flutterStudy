# Consumer 与 ref：watch、read、listen

<p class="lead">Provider 在“厨房”里，Widget 在“大堂”里。Consumer 是大堂和厨房之间的<strong>传菜窗口</strong>，<code>ref</code> 是窗口上的<strong>对讲机</strong>。</p>

<Story title="故事：对讲机的三种用法">

服务员阿花通过窗口的对讲机和厨房沟通，只有三种用法：

1. **盯着电子屏（`ref.watch`）**：“3 号桌的账单，变了就告诉我。”变了她就重新写菜单（重新 `build`）。**写菜单的时候**用。
2. **喊一嗓子（`ref.read`）**：“给我加一份炒饭！”只发一次命令，不关心后续。**顾客点按钮的时候**用。
3. **听到铃响才行动（`ref.listen`）**：“如果这桌下单失败了，**我去弹个提示**。”不重写菜单，只做**副作用**（弹窗、跳转、打日志）。

三种用法记错了，就会出现“界面不刷新”或“疯狂刷新”。

</Story>

## 三种 Consumer 组件

### 1. ConsumerWidget：最常用

```dart
class CartBadge extends ConsumerWidget {
  const CartBadge({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {      // 多了一个 ref
    final count = ref.watch(cartCountProvider);
    return Badge(label: Text('$count'), child: const Icon(Icons.shopping_cart));
  }
}
```

对照：`StatelessWidget` 的 `build(BuildContext)` 多了一个 `WidgetRef ref` 参数。

### 2. ConsumerStatefulWidget：需要 initState / dispose 时用

```dart
class SearchBox extends ConsumerStatefulWidget {
  const SearchBox({super.key});

  @override
  ConsumerState<SearchBox> createState() => _SearchBoxState();
}

class _SearchBoxState extends ConsumerState<SearchBox> {
  late final TextEditingController _controller;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController();
    // 在 State 里，ref 是一个属性，直接用
    ref.listenManual(searchQueryProvider, (prev, next) {
      if (_controller.text != next) _controller.text = next;
    });
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: _controller,
      onChanged: (v) => ref.read(searchQueryProvider.notifier).set(v),
    );
  }
}
```

注意：在 `ConsumerState` 里 **`ref` 是属性**，不是 `build` 的参数。`initState` 中想监听，要用 `ref.listenManual`，不能用 `ref.listen`。

### 3. Consumer：只让局部重绘

```dart
Scaffold(
  appBar: AppBar(title: const Text('菜单')),       // 这一块不会因为购物车变化而重建
  body: const MenuList(),
  floatingActionButton: Consumer(                  // 只有按钮自己会重建
    builder: (context, ref, child) {
      final count = ref.watch(cartCountProvider);
      return FloatingActionButton.extended(
        onPressed: () {},
        label: Text('购物车 $count'),
        icon: child,                               // 不变的部分用 child 复用
      );
    },
    child: const Icon(Icons.shopping_cart),
  ),
)
```

这就像 SwiftUI 把一个大 `View` 拆成多个小 `View`，只让依赖了变化数据的那个小 View 重算 `body`。

## ref.watch：订阅，变了就重建

```dart
@override
Widget build(BuildContext context, WidgetRef ref) {
  final cart = ref.watch(cartProvider);            // cart 变了，build 会重新执行
  ...
}
```

规则：**只在 `build` 方法里（或 Provider 的构建函数里）用 `ref.watch`**。

```dart
onPressed: () {
  final cart = ref.watch(cartProvider);   // 错：回调里不要 watch
}
```

## ref.read：一次性读取，常用于事件回调

```dart
ElevatedButton(
  onPressed: () {
    ref.read(cartProvider.notifier).add(dish);     // 调用 Notifier 的方法
  },
  child: const Text('加入购物车'),
)
```

- `ref.read(xxxProvider)`：读取**当前值**，不订阅。
- `ref.read(xxxProvider.notifier)`：拿到 **Notifier 对象**去调方法。

::: danger 不要把 read 当成“省性能”的手段
```dart
final cart = ref.read(cartProvider);   // 错：build 里用 read，数据变了界面不更新
```
`build` 里需要显示的数据，永远用 `watch`。想少重建，用下面的 `select`。
:::

## ref.listen：副作用

```dart
@override
Widget build(BuildContext context, WidgetRef ref) {
  ref.listen<AsyncValue<void>>(submitOrderProvider, (previous, next) {
    if (next.hasError) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('下单失败：${next.error}')),
      );
    } else if (previous?.isLoading == true && next.hasValue) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('下单成功')),
      );
    }
  });
  ...
}
```

- 在 `build` 里使用 `ref.listen` 是安全的，这是它的设计用法。
- 回调带 `previous` 和 `next`，方便比较。
- 它**不会**让 Widget 重建，只会执行你的回调。

适用场景：弹 SnackBar / Dialog、跳转页面、打日志、同步到文本框。

## select：只关心状态的一部分

```dart
// 整个 Map 变了就重建，哪怕与我无关
final cart = ref.watch(cartProvider);

// 只关心“这道菜的数量”：别的菜变了，我不重建
final qty = ref.watch(cartProvider.select((cart) => cart[dish.id] ?? 0));
```

`select` 的返回值用 `==` 比较，**值没变就不重建**。这相当于 RxSwift 的 `map` + `distinctUntilChanged()`。

## 对照表

<Compare :rows='[
  ["盯着电子屏", "`ref.watch(p)`", "`body` 中读取 `@Published` / `@Observable` 属性", "`bind(to:)` / `subscribe`"],
  ["喊一嗓子（命令）", "`ref.read(p.notifier).method()`", "`viewModel.method()`", "`relay.accept(x)`"],
  ["听铃响做副作用", "`ref.listen(p, (prev, next) {...})`", "`.onChange(of:)` / `.onReceive`", "`do(onNext:)` / `subscribe(onNext:)`"],
  ["只关心一部分", "`ref.watch(p.select((s) => s.x))`", "拆成子 View / `@Observable` 精确追踪", "`map` + `distinctUntilChanged`"],
  ["局部重绘", "`Consumer(builder: ...)`", "拆出一个小 `View`", "只绑定那一个控件"],
  ["有生命周期的 Widget", "`ConsumerStatefulWidget` + `ConsumerState`", "`View` + `@State` + `.onAppear`", "`UIViewController`"],
  ["在 State 里监听", "`ref.listenManual`", "`.onReceive` / `.task`", "`subscribe` 放在 `viewDidLoad`"]
]' />

## 速查：什么时候用哪个

| 位置 | 用什么 |
| --- | --- |
| `build` 里要显示数据 | `ref.watch` |
| `build` 里要做副作用（弹窗/跳转） | `ref.listen` |
| 按钮、手势等事件回调里 | `ref.read` |
| `initState` 里想监听 | `ref.listenManual` |
| 想少重建 | `ref.watch(p.select(...))` 或拆 `Consumer` |
| 想刷新 / 重置 | `ref.invalidate(p)` / `ref.refresh(p)` |

## 常见错误

| 报错 / 现象 | 原因 | 修复 |
| --- | --- | --- |
| 界面不更新 | `build` 里用了 `read` | 改 `watch` |
| `ref.watch` 在回调里被禁止 / 行为异常 | 在 `onPressed` 里 `watch` | 改 `read` |
| `No ProviderScope found` | `runApp` 外面没包 `ProviderScope` | 在 `main` 里包上 |
| 不必要的整页重建 | 整个页面 `watch` 了大状态 | `select` 或拆分成 `Consumer` |
