# 测试与调试

<p class="lead">开业前要试菜、试流程。Flutter 内置了三层测试，本仓库每个工程也都自带一个 Widget 测试。</p>

<Story title="故事：试营业">

- **试菜员（单元测试）**：只尝一道菜的味道，如“折扣算法对不对”。不用开店。
- **模拟顾客（Widget 测试）**：在“虚拟餐厅”里坐下、点菜、看有没有上对菜。速度快，不需要手机。
- **彩排（集成测试）**：真机或模拟器上，完整走一遍从进门到结账。

</Story>

## 仓库里的 Widget 测试

每个子工程的 `test/widget_test.dart` 都是计数器模板：

```dart
void main() {
  testWidgets('Counter increments smoke test', (WidgetTester tester) async {
    await tester.pumpWidget(const MyApp());          // 开店

    expect(find.text('0'), findsOneWidget);          // 开局是 0
    expect(find.text('1'), findsNothing);

    await tester.tap(find.byIcon(Icons.add));        // 顾客点 “+”
    await tester.pump();                             // 让服务员重写菜单（触发一帧）

    expect(find.text('0'), findsNothing);
    expect(find.text('1'), findsOneWidget);
  });
}
```

`tester.pump()` 相当于“喊一声让界面刷新一帧”，如果状态是通过 `setState` 改的，需要 `pump` 才能看到新界面。涉及动画和 Future 时用 `pumpAndSettle()` 等它们结束。

```bash
flutter test                         # 跑全部测试
flutter test test/widget_test.dart   # 只跑一个文件
```

::: info 提示
有些子工程（如 `state_manager`）把首页改了之后，模板里的计数器测试就不再适用，需要自己改写成：点击后寻找 "Active" 文本。
:::

## SwiftUI / RxSwift 对照

```swift
// XCTest + ViewInspector / XCUITest
func testToggle() throws {
    let sut = TapBox()
    let text = try sut.inspect().text().string()
    XCTAssertEqual(text, "Not Active")
}

// RxTest：用 TestScheduler 精确控制“时间”
let scheduler = TestScheduler(initialClock: 0)
let observer = scheduler.createObserver(Int.self)
viewModel.count.bind(to: observer).disposed(by: bag)
scheduler.start()
XCTAssertEqual(observer.events, [.next(0, 0)])
```

<Compare :rows='[
  ["试菜员", "`test()` + `package:test`", "`XCTestCase`", "`RxTest` + `TestScheduler`"],
  ["模拟顾客", "`testWidgets` + `WidgetTester`", "ViewInspector（第三方）/ Snapshot 测试", "`RxBlocking`"],
  ["彩排", "`integration_test`", "`XCUITest`", "XCUITest"],
  ["找菜", "`find.text` / `find.byType` / `find.byIcon`", "`accessibilityIdentifier`", "—"],
  ["模拟点击", "`tester.tap(...)`", "`XCUIElement.tap()`", "`.rx.tap` 发射事件"],
  ["让界面刷一帧", "`pump()` / `pumpAndSettle()`", "—", "`scheduler.advanceTo`"],
  ["测 Stream", "`expectLater(stream, emitsInOrder([...]))`", "`for await` 收集后断言", "`TestScheduler.createObserver`"]
]' />

## 调试与开发体验

| 想要 | Flutter | iOS 开发中 |
| --- | --- | --- |
| 不关店换菜单 | **Hot Reload**（保留状态）/ Hot Restart（重置状态） | Xcode Previews |
| 看界面树 | **Flutter Inspector** / DevTools | View Debugger |
| 看每一层边框 | `debugPaintSizeEnabled = true` | View Hierarchy 的 Show Clipped Content |
| 打印日志 | `print` / `debugPrint` / `dart:developer` `log` | `print` / `os_log` |
| 性能分析 | DevTools Performance、`--profile` 模式 | Instruments |
| 状态不刷新？ | 先检查有没有调用 `setState` | 检查属性是否被 `@State` 包装 |

::: tip 热重载小贴士
改了 `build` 里的代码，热重载后 State 里的变量保持不变，所以仓库示例里的 `_active` 不会被重置；而改了 `initState` 里的代码，需要 Hot Restart 才会重新执行。
:::
