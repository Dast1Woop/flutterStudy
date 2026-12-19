# 父组件管状态：领班与对讲机

<p class="lead">状态应该放在谁那里？很多时候答案是：放在<strong>父组件</strong>里，子组件只负责展示和“上报”。</p>

<Story title="故事：服务员不记账，领班统一记">

3 号桌的服务员阿花负责**把菜端上桌**，也负责**听顾客说话**。但“这桌现在点了什么”这本账，由**领班**统一保管，因为：

- 领班还要知道账单总价、后厨进度；
- 如果每个服务员各记各的，就会对不上。

于是流程是这样的：

1. 领班把**当前状态**递给服务员（构造参数：`active`）。
2. 顾客点了一下，服务员**用对讲机**喊领班：“3 号桌点了一下！”（回调：`onTapHandle`）。
3. 领班改账本、喊“换菜了”（`setState`），重新写一张菜单交给服务员。

**数据向下流，事件向上报。** 这是 Flutter 和 SwiftUI 共同遵守的原则。

</Story>

## Flutter：参数向下，回调向上

```dart
// 领班：持有状态
class ParentWidget extends StatefulWidget {
  const ParentWidget({super.key});

  @override
  State<ParentWidget> createState() => _ParentWidgetState();
}

class _ParentWidgetState extends State<ParentWidget> {
  bool _active = false;

  void _tapHandle(bool newValue) {
    setState(() {
      _active = newValue;
    });
  }

  @override
  Widget build(BuildContext context) {
    return TapboxB(active: _active, onTapHandle: _tapHandle);
  }
}

// 服务员：没有自己的账本
class TapboxB extends StatelessWidget {
  const TapboxB({super.key, this.active = false, required this.onTapHandle});

  final bool active;                           // 向下流的数据
  final ValueChanged<bool> onTapHandle;        // 向上报的事件（对讲机）

  void _tapEventHandle() => onTapHandle(!active);

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: _tapEventHandle,
      child: Center(
        child: Text(
          active ? 'Active' : 'Inactive',
          style: const TextStyle(fontSize: 32, color: Colors.red),
        ),
      ),
    );
  }
}
```

`ValueChanged<bool>` 就是 `void Function(bool)` 的别名，一个带参数的回调。

## SwiftUI：用 @Binding 共用一本账

```swift
struct ParentView: View {
    @State private var active = false

    var body: some View {
        TapboxB(active: $active)         // $ 取出绑定，传给子 View
    }
}

struct TapboxB: View {
    @Binding var active: Bool            // 不拥有，只是“借用”这本账

    var body: some View {
        Text(active ? "Active" : "Inactive")
            .font(.system(size: 32))
            .foregroundColor(.red)
            .onTapGesture { active.toggle() }   // 直接写回父级
    }
}
```

## 两种做法的差别

| | Flutter 回调 | SwiftUI `@Binding` |
| --- | --- | --- |
| 比喻 | 服务员**用对讲机**喊领班，由领班改账本 | 服务员和领班**共用同一本账**，服务员自己能写 |
| 子级能否直接改 | 不能，必须调用回调 | 能，赋值会写回父级 |
| 好处 | 数据流向显式，易追踪、易测试 | 写法短，少样板代码 |
| 代价 | 要多传一个函数参数 | 子级可以“偷偷”改父级的状态 |

SwiftUI 也可以完全按 Flutter 的风格写：给子 View 传一个 `let active: Bool` 和一个 `var onTap: (Bool) -> Void`。

## RxSwift 里的对应

```swift
// 子级暴露“事件流”，父级订阅并改状态
final class TapboxB {
    let tapped = PublishRelay<Void>()          // 对讲机
    let active = BehaviorRelay<Bool>(value: false)
}

// 父级
tapbox.tapped
    .withLatestFrom(tapbox.active)
    .map { !$0 }
    .bind(to: tapbox.active)
    .disposed(by: bag)
```

<Compare :rows='[
  ["领班（持有账本）", "`StatefulWidget` 的 `State`", "`@State`", "持有 `BehaviorRelay` 的 ViewModel"],
  ["服务员（只展示）", "`StatelessWidget`", "接收 `@Binding` 或 `let` 的 `View`", "`ViewController`，只绑定、不存数据"],
  ["把账本递下去", "构造参数 `active: _active`", "`active: $active`（Binding）", "`bind(to:)`"],
  ["对讲机（子→父）", "`ValueChanged<T>` / `VoidCallback`", "`@Binding` 写回，或闭包", "`PublishRelay` / `.rx.tap`"],
  ["谁决定改不改", "父级的回调函数", "父或子", "订阅者的 `map` 逻辑"]
]' />

## 谁来管状态？

1. **只有自己用** → 放自己的 `State`（如一个按钮的“按下中”状态）。
2. **自己和父级都关心** → 提升到父级（本章）。
3. **很多层级都要用** → 放到更高处，并通过 `.of(context)` / Provider 共享（后面两章）。

::: tip 官方三种管理方式
Flutter 官方文档把状态管理分成：Widget 自己管理、父 Widget 管理、混合管理。本章讲的是第二种，也是最常用的。
:::

## 仓库里的例子

`parent_manage_state/lib/main.dart`：

- `_ParentWidgetState._tapHandle(bool newValue)` 在 `setState` 里写 `_active`。
- `TapboxB` 通过 `onTapHandle(!active)` 回调通知父级，自己不存任何状态。
- 对比 `state_manager`：同样的点击效果，一个状态在自己手里，一个在父亲手里。
