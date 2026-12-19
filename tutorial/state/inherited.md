# .of(context)：店内公告栏

<p class="lead">状态要跨很多层共享时，一层层往下传参数会很累。Flutter 的做法是：把它挂在“公告栏”上，谁需要谁抬头看。</p>

<Story title="故事：一层一层传话太累了">

餐厅有三层楼。店长要通知“今天全场八折”。如果让一楼服务员告诉二楼服务员，二楼再告诉三楼……传到最后可能就走样了，而且中间那些**根本不关心折扣**的人也被迫转述。

聪明的做法：在大堂墙上挂一块**公告栏**。谁需要，抬头看一眼就行；店长改了公告，**所有看过它的人都会被通知重新看**。

- 挂公告栏 = 在树上放一个 `InheritedWidget`。
- 抬头看 = `XXX.of(context)`。
- 抬头看的人被登记（“订阅”），公告变了，他们会自动重新 `build`。

</Story>

## 你早就在用了

```dart
Theme.of(context).primaryColor        // 看主题公告栏
MediaQuery.of(context).size           // 看屏幕尺寸公告栏
Navigator.of(context).push(...)       // 找导航员
Scaffold.of(context).openDrawer()
```

这些 `.of(context)` 都是沿着 Widget 树**向上查找最近的祖先**。

## 自己写一个公告栏

```dart
class DiscountScope extends InheritedWidget {
  const DiscountScope({
    super.key,
    required this.discount,
    required super.child,
  });

  final double discount;        // 公告内容：折扣

  static DiscountScope of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<DiscountScope>();
    assert(scope != null, 'DiscountScope not found');
    return scope!;
  }

  @override
  bool updateShouldNotify(DiscountScope old) => discount != old.discount;
}

// 挂在树上
DiscountScope(discount: 0.8, child: const MenuPage());

// 任意深层子孙使用
final d = DiscountScope.of(context).discount;
```

`updateShouldNotify` 回答的是：“公告变了，要不要通知看过它的人？”

::: tip
`InheritedWidget` 本身是不可变的。要让公告内容**能变**，通常把它放在某个 `StatefulWidget` 的 `build` 里，用 `setState` 改数据，重建时挂出新的公告（Provider 等库就是帮你封装了这件事）。
:::

## SwiftUI 的对应：@Environment / @EnvironmentObject

```swift
// 值类型的环境
struct DiscountKey: EnvironmentKey { static let defaultValue = 1.0 }
extension EnvironmentValues {
    var discount: Double {
        get { self[DiscountKey.self] }
        set { self[DiscountKey.self] = newValue }
    }
}

// 挂公告栏
MenuPage().environment(\.discount, 0.8)

// 任意子孙读取
struct PriceView: View {
    @Environment(\.discount) var discount
    var body: some View { Text("折扣 \(discount)") }
}
```

对象型共享用 `@EnvironmentObject`：

```swift
final class Shop: ObservableObject { @Published var discount = 1.0 }

ContentView().environmentObject(Shop())

struct PriceView: View {
    @EnvironmentObject var shop: Shop
    ...
}
```

<Compare :rows='[
  ["挂公告栏", "放一个 `InheritedWidget`（或 Provider）", "`.environment(...)` / `.environmentObject(...)`", "无：靠依赖注入或全局单例"],
  ["抬头看公告", "`X.of(context)`", "`@Environment` / `@EnvironmentObject`", "构造注入 `viewModel`"],
  ["公告变了自动通知", "`updateShouldNotify` + 依赖登记", "值变化自动重算 `body`", "订阅 `Observable`"],
  ["只看不订阅", "`getInheritedWidgetOfExactType`（不登记依赖）", "—", "—"],
  ["内置公告栏", "`Theme` `MediaQuery` `Navigator` `Directionality`", "`colorScheme` `dismiss` `locale` `dynamicTypeSize`", "—"],
  ["找不到公告栏", "运行时断言 / null 错误", "`@EnvironmentObject` 崩溃：No ObservableObject found", "—"]
]' />

## 为什么 .of 要 context？

`BuildContext` 就是“你坐在哪张桌子”，只有知道座位，才知道**沿着哪条路向上找最近的公告栏**。同一份数据在不同分支可以被“就近覆盖”，就像二楼可以贴一张自己的公告（`Theme` 嵌套）。

## 仓库里的例子

`first_flutter_app/lib/main.dart` 的 `GetStateObjectRoute`（提交 “get state from .of”）正是在练习“向上找祖先”，用了两种方式打开抽屉菜单：

```dart
Builder(builder: (context) {
  return ElevatedButton(
    onPressed: () {
      // 方式一：沿着树向上找最近的 ScaffoldState
      ScaffoldState state = context.findAncestorStateOfType<ScaffoldState>()!;
      state.openDrawer();
    },
    child: Text('打开抽屉菜单1'),
  );
}),
Builder(builder: (context) {
  return ElevatedButton(
    onPressed: () {
      // 方式二：Flutter 约定的静态 of 方法，内部就是方式一
      ScaffoldState state = Scaffold.of(context);
      state.openDrawer();
    },
    child: Text('打开抽屉菜单2'),
  );
}),
```

同一页里还有第三个按钮，用的是另一个 `.of`：`ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text("I am SnackBar")))`，原理完全相同，只是向上找的是“消息员”而不是“脚手架”。

为什么每个按钮外面都要包一层 `Builder`？因为这里的 `context` 来自 `build` 方法，它位于 `Scaffold` **外面**。`Builder` 会产生一个新的、位于 `Scaffold` 里面的 `context`，才能“向上”找到它。

::: warning 经典报错
`Scaffold.of() called with a context that does not contain a Scaffold.` 意思是：你站的桌子在公告栏**外面**，看不到它。用 `Builder` 让自己“坐”到里面去。
:::

<Compare title="两种“向上找”" :rows='[
  ["按类型找祖先的账本", "`context.findAncestorStateOfType<T>()`", "—", "—"],
  ["约定的快捷入口", "`Scaffold.of(context)`", "—", "—"],
  ["抽屉由谁管", "`ScaffoldState.openDrawer()`", "`NavigationSplitView` / `.sheet(isPresented:)`", "—"]
]' />
