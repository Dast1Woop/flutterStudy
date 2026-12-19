# 有状态与无状态

<p class="lead">先问一个问题：这个 Widget “会不会自己变”？不会变，用 StatelessWidget；会变，用 StatefulWidget。</p>

<Story title="故事：固定套餐与自助火锅">

**固定套餐**（`StatelessWidget`）：菜单上写着“A 套餐：炒饭 + 汤”。顾客点完，餐厅按单上菜，上桌后不会自己变。想换菜？重新点一张单。

**自助火锅**（`StatefulWidget`）：桌上有一口锅，锅里的汤会越煮越少、顾客会往里加菜。这张桌子需要**一个人专门记着状态**：现在煮了什么、汤剩多少。这位记账的人就是 **`State` 对象**，他住在餐厅里，客人没走他就一直在。

菜单（Widget）每次都会重写，**但记账的人（State）不换**。这正是“状态”能活过多次 `build` 的原因。

</Story>

## Flutter

```dart
// 固定套餐：没有会变的东西
class SetMeal extends StatelessWidget {
  const SetMeal({super.key});

  @override
  Widget build(BuildContext context) => const Text('A 套餐：炒饭 + 汤');
}

// 自助火锅：Widget 本身不可变，可变的东西放进 State
class HotPot extends StatefulWidget {
  const HotPot({super.key});

  @override
  State<HotPot> createState() => _HotPotState();
}

class _HotPotState extends State<HotPot> {
  int _items = 0;                         // 账本：锅里有几样菜

  @override
  Widget build(BuildContext context) {
    return Text('锅里有 $_items 样菜');
  }
}
```

注意 `StatefulWidget` 要写**两个类**：一个不可变的 Widget（菜单）+ 一个可变的 State（账本）。

## SwiftUI：一个 struct 搞定

```swift
// 固定套餐
struct SetMeal: View {
    var body: some View { Text("A 套餐：炒饭 + 汤") }
}

// 自助火锅：状态用 @State 声明
struct HotPot: View {
    @State private var items = 0

    var body: some View {
        Text("锅里有 \(items) 样菜")
    }
}
```

SwiftUI 的 `View` 是值类型，框架在别处帮你保存 `@State` 的存储；Flutter 则**显式**让你多写一个 `State` 类。两种做法本质一样：**状态不放在会被反复重建的“菜单”里**。

<Compare :rows='[
  ["固定套餐", "`StatelessWidget`", "没有 `@State` 的 `View`", "—"],
  ["自助火锅", "`StatefulWidget` + `State`", "带 `@State` 的 `View`", "—"],
  ["记账的人", "`State<T>` 对象", "框架托管的 `@State` 存储", "`BehaviorRelay` 持有值"],
  ["账本里的数据", "`State` 里的成员变量，如 `_items`", "`@State private var items`", "`relay.value`"],
  ["私有约定", "下划线 `_` 开头即库私有", "`private`", "—"]
]' />

## 如何选择？

| 问自己 | 答案 | 用什么 |
| --- | --- | --- |
| 显示的内容只取决于构造参数？ | 是 | `StatelessWidget` |
| 要自己保存会变的数据（开关、计数、输入）？ | 是 | `StatefulWidget` |
| 数据由父级掌管，我只负责展示和上报？ | 是 | `StatelessWidget` + 回调（见“父组件管状态”一章） |

## 仓库里的例子

`state_manager/lib/main.dart`：

- `MyHomePage extends StatefulWidget` 是菜单。
- `_MyHomePageState` 里的 `bool _active = false;` 是账本。
- `build` 里根据 `_active` 决定显示 "Active" 还是 "Not Active"。

下一章看账本被修改时，怎么通知后厨重做。
