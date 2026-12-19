# 列表与主题

<p class="lead">长菜单要“看到哪翻到哪”，统一装修要“一次定风格”。</p>

## 列表：ListView

<Story title="故事：很长的菜单">

菜单有 1000 道菜。聪明的服务员**不会一次把 1000 盘菜全摆上桌**，而是只摆出顾客眼前这一屏，翻页时再临时上菜、收走看不到的。

`ListView.builder` 和 SwiftUI 的 `List` / `LazyVStack` 都是这种“**按需上菜**”。

</Story>

```dart
ListView.builder(
  itemCount: dishes.length,
  itemBuilder: (context, index) {
    final dish = dishes[index];
    return ListTile(
      leading: const Icon(Icons.ramen_dining),
      title: Text(dish.name),
      subtitle: Text('¥${dish.price}'),
      onTap: () => print('点了 ${dish.name}'),
    );
  },
)
```

```swift
List(dishes) { dish in
    HStack {
        Image(systemName: "fork.knife")
        VStack(alignment: .leading) {
            Text(dish.name)
            Text("¥\(dish.price)").font(.caption)
        }
    }
    .onTapGesture { print("点了 \(dish.name)") }
}
```

<Compare title="列表对照" :rows='[
  ["按需上菜的长菜单", "`ListView.builder`", "`List` / `LazyVStack` + `ForEach`", "—"],
  ["固定的几项", "`ListView(children: [...])`", "`List { ... }`", "—"],
  ["每一项的唯一编号", "`key: ValueKey(id)`", "`Identifiable` / `id:`", "—"],
  ["网格", "`GridView.builder`", "`LazyVGrid`", "—"],
  ["下拉刷新", "`RefreshIndicator`", "`.refreshable { }`", "—"],
  ["左滑删除", "`Dismissible`", "`.swipeActions` / `.onDelete`", "—"]
]' />

::: tip 数据变了，列表怎么更新
和所有声明式框架一样：**改数据，列表自动刷新**。Flutter 里改数据要放在 `setState` 里（见状态管理章节）；SwiftUI 里改 `@State` 数组即可。
:::

## 主题：ThemeData

<Story title="故事：统一装修">

不用对每张桌子说“桌布用红色”。店长在开店时统一定：**主色调红、字体圆体**。任何桌子需要颜色，抬头看看店里的装修方案就行了。

这就是 `ThemeData`：整店配色、字体、按钮样式的一份“装修手册”。

</Story>

```dart
MaterialApp(
  theme: ThemeData(
    colorSchemeSeed: Colors.deepOrange,
    useMaterial3: true,
  ),
  home: const MyHomePage(),
)

// 在任意子孙 Widget 中取用
final color = Theme.of(context).colorScheme.primary;
Text('招牌菜', style: Theme.of(context).textTheme.headlineMedium);
```

```swift
ContentView()
    .tint(.orange)                      // 整体强调色
    .font(.title)

// 取用环境里的值
@Environment(\.colorScheme) var scheme
```

<Compare :rows='[
  ["整店装修手册", "`ThemeData`", "`.tint` / `.environment` / Asset Catalog", "—"],
  ["取用装修", "`Theme.of(context)`", "`@Environment(\\.colorScheme)` 等", "—"],
  ["深色模式", "`darkTheme:` + `themeMode:`", "自动适配 / `.preferredColorScheme`", "—"],
  ["局部换风格", "`Theme(data: ..., child: ...)`", "在子树上调用 `.tint()`、`.environment()`", "—"]
]' />

`Theme.of(context)` 其实用的就是“向上查找”的机制，下面的 **`.of(context)`** 一章会解释它的原理。
