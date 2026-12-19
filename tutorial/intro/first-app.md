# 第一个应用：开张营业

<p class="lead">一个 Flutter 应用的最小形态只有三样东西：入口、根 Widget、首页。</p>

<Story title="故事：开张当天">

老板（`main`）只做一件事：**打开店门**（`runApp`），并把**店面的整体风格**（`MaterialApp`）和**第一位迎宾的位置**（`home`）告诉大家。之后的所有事情，都由店里的人各司其职。

</Story>

## Flutter

```dart
import 'package:flutter/material.dart';

void main() {
  runApp(const MyApp());          // 开门营业
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(           // 整店装修风格 + 路由
      title: 'Flutter Demo',
      theme: ThemeData(primarySwatch: Colors.blue),
      home: const Scaffold(       // 第一个页面骨架
        body: Center(child: Text('Hello, 餐厅')),
      ),
    );
  }
}
```

<Try label="在 DartPad 里试一试" />

::: info 关于仓库里的写法
仓库里的示例是 2022 年生成的模板，构造函数写成 `const MyApp({Key? key}) : super(key: key);`。新版 Dart 可以简写成 `const MyApp({super.key});`，两者完全等价。
:::

## SwiftUI

```swift
import SwiftUI

@main
struct MyApp: App {
    var body: some Scene {
        WindowGroup {
            Text("Hello, 餐厅")
        }
    }
}
```

## 对照表

<Compare :rows='[
  ["开门营业", "`void main() => runApp(...)`", "`@main struct MyApp: App`", "—"],
  ["整店风格与路由", "`MaterialApp` / `CupertinoApp`", "`WindowGroup` + `.preferredColorScheme` 等", "—"],
  ["页面骨架", "`Scaffold`（AppBar + body）", "`NavigationStack` + `.navigationTitle`", "—"],
  ["迎宾页", "`home: ...`", "`WindowGroup { ContentView() }`", "—"],
  ["不关店换菜单", "Hot Reload（按 `r` 或保存）", "Xcode Previews", "—"]
]' />

## 运行它

```bash
flutter create my_restaurant
cd my_restaurant
flutter run          # 连接模拟器或设备
flutter run -d chrome
```

## 要点

- Flutter 里**一切皆 Widget**：入口、页面、按钮、间距、主题，都是 Widget。
- SwiftUI 里也类似：一切皆 `View`，但“间距、背景”等是 **modifier**；Flutter 则把它们包成外层 Widget（如 `Padding`）。这是下一章的重点。

## 仓库里的例子

仓库里所有子工程的入口都是这个模板，例如 `state_manager/lib/main.dart` 的 `MyApp` 把 `home` 指向 `MyHomePage`。后面我们会逐个拆开它们。
