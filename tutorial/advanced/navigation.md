# 导航：领位员

<p class="lead">从“大堂”换到“包间”，要有人带路，还要记得怎么回来。</p>

<Story title="故事：领位员">

餐厅有大堂、包间、露台。**领位员**（`Navigator`）手里有一叠“页面卡片”（路由栈）：

- 带你去包间 = **push**：新卡片压在最上面，你看到的是最上面那张。
- 说“回去” = **pop**：撕掉最上面一张，露出下面的卡片。
- 离开时还能**捎回一句话**给原来的服务员：`pop(result)`。

找领位员的方法就是上一章学的 `Navigator.of(context)`。

</Story>

## Flutter

```dart
// 去包间
final result = await Navigator.of(context).push<String>(
  MaterialPageRoute(builder: (_) => const RoomPage()),
);
print('包间带回：$result');

// 回来，带一句话
Navigator.of(context).pop('菜很好吃');

// 命名路由
MaterialApp(
  routes: {
    '/': (_) => const LobbyPage(),
    '/room': (_) => const RoomPage(),
  },
);
Navigator.of(context).pushNamed('/room');
```

更复杂的 URL 式导航（深链接、Web）通常用官方的 `go_router` 包。

## SwiftUI

```swift
struct Lobby: View {
    @State private var path: [String] = []

    var body: some View {
        NavigationStack(path: $path) {
            Button("去包间") { path.append("room") }
                .navigationDestination(for: String.self) { name in
                    RoomPage(name: name)
                }
        }
    }
}

// 回来
@Environment(\.dismiss) var dismiss
dismiss()

// 模态弹出
.sheet(isPresented: $showSheet) { SheetView() }
```

## UIKit + RxSwift 常见写法

```swift
button.rx.tap
    .subscribe(onNext: { [weak self] in
        self?.navigationController?.pushViewController(RoomVC(), animated: true)
    })
    .disposed(by: bag)
```

<Compare :rows='[
  ["领位员", "`Navigator`", "`NavigationStack` / `dismiss`", "`UINavigationController`"],
  ["带去包间", "`Navigator.push` / `pushNamed`", "`path.append` / `NavigationLink`", "`pushViewController`"],
  ["回来", "`Navigator.pop`", "`dismiss()` / `path.removeLast()`", "`popViewController`"],
  ["捎话回来", "`await push(...)` 返回值 / `pop(result)`", "闭包回调 / `@Binding`", "`PublishRelay` / delegate"],
  ["弹出小包厢（半屏）", "`showModalBottomSheet`", "`.sheet`", "`present(_:animated:)`"],
  ["弹出对话框", "`showDialog` + `AlertDialog`", "`.alert` / `.confirmationDialog`", "`UIAlertController`"],
  ["路由表", "`routes:` / `go_router`", "`navigationDestination(for:)`", "Coordinator 模式"],
  ["Tab 页", "`BottomNavigationBar` + `IndexedStack`", "`TabView`", "`UITabBarController`"]
]' />

::: tip 记住
`Navigator.of(context)` 需要 `context` 处在 `MaterialApp` **之下**。如果你把 `MaterialApp` 和调用 `Navigator` 的按钮写在同一个 `build` 里，会遇到 “Navigator operation requested with a context that does not include a Navigator”，与上一章的 `Scaffold.of` 是同一类问题。
:::
