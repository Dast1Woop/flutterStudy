# Material 与 Cupertino

<p class="lead">同样的菜，可以用中餐厅的装修，也可以用日料店的装修。Flutter 同时内置两套视觉风格：Material（Android）与 Cupertino（iOS）。</p>

<Story title="故事：同一份菜单，两种装修">

一家连锁店有两种分店：

- **中餐厅（Material）**：圆桌、红灯笼、涟漪般的点击效果。
- **日料店（Cupertino）**：吧台、原木色、弹性滚动。

厨房（业务逻辑和状态）完全一样，**只是餐具和装修不同**。顾客从 iPhone 进店，希望看到日料店的样子。

</Story>

## 仓库里的 cupertino_Test

```dart
class CupertinoTestRoute extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return CupertinoPageScaffold(
      navigationBar: CupertinoNavigationBar(
        middle: Text("Cupertino Demo"),
      ),
      child: Center(
        child: CupertinoButton(
          color: CupertinoColors.activeBlue,
          child: Text("Press"),
          onPressed: () {},
        ),
      ),
    );
  }
}
```

`MyApp.build` 直接返回 `CupertinoTestRoute()`。因为没有 `MaterialApp` / `CupertinoApp`，一些依赖祖先的功能（主题、导航、文字样式）会缺失；真实项目建议用 `CupertinoApp` 包起来。

```dart
CupertinoApp(
  theme: const CupertinoThemeData(primaryColor: CupertinoColors.activeBlue),
  home: const CupertinoTestRoute(),
)
```

## 对照 SwiftUI

SwiftUI 的控件天生就是 Apple 平台风格，你不需要选择，而 Flutter 自己画每一个像素，所以要**主动选**风格：

```swift
NavigationStack {
    Button("Press") {}
        .buttonStyle(.borderedProminent)
        .navigationTitle("Cupertino Demo")
        .navigationBarTitleDisplayMode(.inline)
}
```

<Compare :rows='[
  ["整店装修（App 外壳）", "`MaterialApp` / `CupertinoApp`", "系统默认（`WindowGroup`）", "UIKit 默认外观"],
  ["页面骨架", "`Scaffold` / `CupertinoPageScaffold`", "`NavigationStack` + `.navigationTitle`", "`UIViewController`"],
  ["顶栏", "`AppBar` / `CupertinoNavigationBar`", "`.toolbar` / `.navigationTitle`", "`UINavigationBar`"],
  ["按钮", "`ElevatedButton` / `CupertinoButton`", "`Button`", "`UIButton`"],
  ["开关", "`Switch` / `CupertinoSwitch` / `Switch.adaptive`", "`Toggle`", "`UISwitch`"],
  ["对话框", "`AlertDialog` / `CupertinoAlertDialog`", "`.alert`", "`UIAlertController`"],
  ["选择器", "`DropdownButton` / `CupertinoPicker`", "`Picker`", "`UIPickerView`"],
  ["下拉刷新", "`RefreshIndicator` / `CupertinoSliverRefreshControl`", "`.refreshable`", "`UIRefreshControl`"],
  ["图标库", "`Icons.*` / `CupertinoIcons.*`", "SF Symbols：`Image(systemName:)`", "SF Symbols"],
  ["自动适配平台", "`.adaptive` 构造函数 / `Platform.isIOS`", "自动", "自动"]
]' />

## 怎么选？

- **只发 Android 或要统一品牌风格**：Material 一套通吃。
- **想让 iOS 用户觉得“原生”**：用 Cupertino，或带 `.adaptive` 的控件按平台自动切换。
- 两套混用是允许的（仓库的 `cupertino_Test` 同时 import 了两个库），但同一屏最好保持一致。

::: tip
SwiftUI 使用者的直觉：Cupertino 组件就是“Flutter 手绘版的 UIKit / SwiftUI 控件”，外观相近，但不是系统控件本身，所以系统更新后外观可能略有差异。
:::
