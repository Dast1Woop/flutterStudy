# Widget 与 build：点菜单

<p class="lead">Widget 不是屏幕上那个真实的按钮，而是“我想要一个什么样的按钮”的<strong>描述</strong>。</p>

<Story title="故事：点菜单不是菜">

顾客写下的**点菜单**只是一张纸：“一份微辣炒饭，加蛋”。纸很轻，写错了可以**撕掉重写**，也不心疼。

真正端上桌的**那盘炒饭**，是后厨用锅和火做出来的，贵得多。

Flutter 的 Widget 就是点菜单：创建它几乎不花钱，所以每次界面变化，框架都**重新写一整张新菜单**（重新调用 `build`），再和上一张对比：

- 菜一样？桌上的菜**原样保留**。
- 少放了葱？只做**最小改动**，不会整盘倒掉重做。

这就是为什么 Flutter 敢让你放心地反复 `build`。

</Story>

## 三棵树（可选了解）

| 树 | 餐厅里 | 特点 |
| --- | --- | --- |
| Widget 树 | 点菜单 | 不可变、轻量、频繁重建 |
| Element 树 | 服务员手里的订单进度本 | 记录“哪张单对应哪盘菜”，复用已有的 |
| RenderObject 树 | 真正端上桌的菜 | 负责布局和绘制，重，尽量复用 |

## Flutter：build 返回一张菜单

```dart
class Greeting extends StatelessWidget {
  const Greeting({super.key, required this.name});

  final String name;           // 字段必须是 final：点菜单写完不能改

  @override
  Widget build(BuildContext context) {
    return Text(
      'Hello, $name',
      style: const TextStyle(fontSize: 24, color: Colors.green),
    );
  }
}
```

## SwiftUI：body 返回一张菜单

```swift
struct Greeting: View {
    let name: String

    var body: some View {
        Text("Hello, \(name)")
            .font(.system(size: 24))
            .foregroundColor(.green)
    }
}
```

两者的心智模型相同：<strong>界面 = 状态的函数</strong>。不要“找到按钮再改它”，而是改变状态、重新描述界面。

## modifier vs 嵌套 Widget

SwiftUI 用**链式 modifier**包装：`Text("hi").padding().background(.red)`。
Flutter 用**嵌套 Widget**包装：

```dart
Container(
  color: Colors.red,
  child: Padding(
    padding: const EdgeInsets.all(8),
    child: Text('hi'),
  ),
)
```

::: tip 小心顺序
SwiftUI 里 modifier 的顺序有意义（先 `padding` 再 `background` 与反过来效果不同）。Flutter 里“谁包着谁”同样决定结果：外层 Widget 看到的是内层的尺寸。
:::

## 对照表

<Compare :rows='[
  ["点菜单", "`Widget`", "`View`", "—"],
  ["写菜单的函数", "`Widget build(BuildContext)`", "`var body: some View`", "—"],
  ["菜单不可改", "字段 `final`，构造函数 `const`", "`struct` 值类型，`let` 属性", "—"],
  ["给菜加工（加边距、背景）", "外层包 `Padding` / `DecoratedBox`", "链式 modifier `.padding()` `.background()`", "—"],
  ["同一份菜单不重写", "`const Text(\"hi\")` 编译期常量，可复用", "`Equatable` / `EquatableView`", "—"],
  ["给菜编号（复用依据）", "`Key`", "`.id()`", "—"]
]' />

## 常见疑问

**每次 build 都新建对象，不会很慢吗？** 不会。Widget 只是几个字段的小对象；真正昂贵的 RenderObject 会被复用。尽量把不变的子树写成 `const`，框架会直接跳过它。

**`BuildContext` 是什么？** 餐桌号。它表示“当前 Widget 在树的哪个位置”，用来向上查找主题、导航、共享数据（后面 `.of(context)` 一章专门讲）。

## 仓库里的例子

`state_manager/lib/main.dart` 里的 `Container(... decoration: BoxDecoration(color: ...), child: Center(child: Text(...)))`，就是一张“嵌套”的点菜单：最外层容器，里面居中，再里面是文字。
