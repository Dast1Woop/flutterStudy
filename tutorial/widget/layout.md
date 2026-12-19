# 布局：摆桌子

<p class="lead">Row / Column / Stack 是 Flutter 的 HStack / VStack / ZStack。</p>

<Story title="故事：大堂怎么摆">

大堂经理（父 Widget）告诉每张桌子：“你最宽能占 8 米，最窄 2 米。”桌子（子 Widget）在这个范围里**自己决定**大小，再告诉经理，经理把它摆在某个位置。

口诀：**约束向下传，尺寸向上报，位置由父决定**。SwiftUI 的布局协议也是类似的“父提议、子选择、父放置”。

</Story>

## Row、Column、Stack

```dart
Column(                       // 竖着排，VStack
  mainAxisAlignment: MainAxisAlignment.center,
  crossAxisAlignment: CrossAxisAlignment.start,
  children: [
    const Text('今日菜单', style: TextStyle(fontSize: 24)),
    const SizedBox(height: 8),               // 固定间距
    Row(                                     // 横着排，HStack
      children: const [
        Icon(Icons.restaurant),
        SizedBox(width: 8),
        Expanded(child: Text('宫保鸡丁，微辣')),   // 占满剩余宽度
      ],
    ),
    Stack(                                   // 叠放，ZStack
      alignment: Alignment.bottomRight,
      children: const [
        Icon(Icons.image, size: 80),
        Icon(Icons.favorite, color: Colors.red),
      ],
    ),
  ],
)
```

```swift
VStack(alignment: .leading, spacing: 8) {
    Text("今日菜单").font(.title)
    HStack {
        Image(systemName: "fork.knife")
        Text("宫保鸡丁，微辣")
            .frame(maxWidth: .infinity, alignment: .leading)
    }
    ZStack(alignment: .bottomTrailing) {
        Image(systemName: "photo").font(.system(size: 80))
        Image(systemName: "heart.fill").foregroundColor(.red)
    }
}
```

<Compare title="布局对照" :rows='[
  ["竖排桌子", "`Column`", "`VStack`", "—"],
  ["横排桌子", "`Row`", "`HStack`", "—"],
  ["叠放（餐盘上放配菜）", "`Stack` + `Positioned`", "`ZStack` + `.offset` / alignment", "—"],
  ["桌间距", "`SizedBox(height: 8)` / `Padding`", "`spacing:` / `.padding()`", "—"],
  ["撑满剩余空间", "`Expanded` / `Flexible`", "`.frame(maxWidth: .infinity)` / `Spacer()`", "—"],
  ["居中", "`Center`", "默认居中，或 `.frame(alignment:)`", "—"],
  ["固定大小", "`SizedBox(width:, height:)` / `Container`", "`.frame(width:height:)`", "—"],
  ["内边距", "`Padding(padding: EdgeInsets...)`", "`.padding(...)`", "—"],
  ["背景 / 圆角 / 阴影", "`Container(decoration: BoxDecoration(...))`", "`.background()` `.cornerRadius()` `.shadow()`", "—"],
  ["可点击", "`GestureDetector` / `InkWell` / `ElevatedButton`", "`.onTapGesture` / `Button`", "—"]
]' />

## Container 是“万能桌”

`Container` 是 Flutter 里最常见的 Widget，它其实是 `Padding + DecoratedBox + ConstrainedBox + Align` 的组合。在 SwiftUI 里则对应一串 modifier：

```dart
Container(
  width: 200,
  height: 200,
  decoration: BoxDecoration(color: Colors.red),
  child: const Center(child: Text('Not Active')),
)
```

```swift
Text("Not Active")
    .frame(width: 200, height: 200)
    .background(Color.red)
```

::: warning 经典报错：溢出
`Row` 里放了一个很长的 `Text`，会出现黄黑条纹的 “RIGHT OVERFLOWED BY xxx PIXELS”。原因：Row 给子 Widget 无限宽度。解决：用 `Expanded` / `Flexible` 包住它，告诉后厨“这道菜只能占剩下的位置”。
:::

## 仓库里的例子

`state_manager/lib/main.dart` 的 `Container(width: 200, height: 200, decoration: BoxDecoration(color: _active ? ... : Colors.red), child: Center(...))` 就是上面“万能桌”的用法：颜色随状态变化，下一章开始讲状态。
