# setState：喊一声“换菜了”

<p class="lead">在 Flutter 里，改了状态变量还不够，必须调用 <code>setState</code>，界面才会刷新。</p>

<Story title="故事：偷偷改账本没人知道">

领班在账本上把“3 号桌：炒饭”划掉，改成“3 号桌：面条”。但他**没有喊一声**。后厨没听到，仍然在做炒饭；服务员也不知道，端出的还是旧菜。

正确做法：改账本的同时**大喊一声“3 号桌换菜了！”**（`setState`）。服务员听到，立刻**重写 3 号桌的点菜单**（重新调用 `build`），把新旧菜单对比，只换需要换的菜。

SwiftUI 里没有这句“喊话”：给 `@State` 变量赋值，**账本本身就会按下呼叫铃**（属性包装器自动通知）。Flutter 把“呼叫铃”留给你亲手按。

</Story>

## Flutter：改变量 + setState

```dart
class _MyHomePageState extends State<MyHomePage> {
  bool _active = false;

  void _handleTap() {
    // 必须在 setState 内改变状态，才会自动触发 UI 更新
    setState(() {
      _active = !_active;
    });
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: _handleTap,
      child: Container(
        width: 200,
        height: 200,
        decoration: BoxDecoration(
          color: _active ? Colors.lightGreen[700] : Colors.red,
        ),
        child: Center(
          child: Text(
            _active ? 'Active' : 'Not Active',
            style: const TextStyle(fontSize: 32, color: Colors.cyanAccent),
          ),
        ),
      ),
    );
  }
}
```

<Try label="把这段代码贴到 DartPad 里试一试" />

## SwiftUI：赋值即刷新

```swift
struct TapBox: View {
    @State private var active = false

    var body: some View {
        Text(active ? "Active" : "Not Active")
            .font(.system(size: 32))
            .foregroundColor(.cyan)
            .frame(width: 200, height: 200)
            .background(active ? Color.green : Color.red)
            .onTapGesture {
                active.toggle()      // 直接改，不用“喊话”
            }
    }
}
```

## RxSwift：用 BehaviorRelay 持有状态

```swift
let active = BehaviorRelay<Bool>(value: false)

active
    .map { $0 ? "Active" : "Not Active" }
    .bind(to: label.rx.text)          // 订阅：值变就更新 label
    .disposed(by: bag)

button.rx.tap
    .subscribe(onNext: { active.accept(!active.value) })   // 改值 = 自动通知
    .disposed(by: bag)
```

RxSwift 是“命令式 UI + 响应式数据”：<strong>数据一变，订阅者自动收到</strong>。和 `setState` 的“手动喊话”不同，`accept` 会**自动通知所有订阅者**。

<Compare :rows='[
  ["改账本并喊一声", "`setState(() { _x = v; })`", "`x = v`（`@State` 自动通知）", "`relay.accept(v)`"],
  ["只改账本不喊", "UI 不刷新（经典 bug）", "不可能：属性包装器已拦截赋值", "不存在：`accept` 一定通知"],
  ["谁会重新 build", "调用 `setState` 的那个 `State` 及其子树", "依赖该 `@State` 的 `View.body`", "只有被订阅的那条绑定"],
  ["重绘粒度", "整个 `build` 重跑，靠 diff 减少真实改动", "`body` 重算，SwiftUI diff", "只更新绑定的具体控件属性"]
]' />

## 常见坑

::: warning 1. 忘记 setState
```dart
void _handleTap() {
  _active = !_active;        // 变量变了，但屏幕不会变
}
```
:::

::: warning 2. 在 setState 里做耗时工作
`setState` 的回调应该**只做同步的、快速的赋值**。耗时操作（网络请求）放到外面做完，再把结果交给 `setState`：

```dart
Future<void> _load() async {
  final data = await fetchMenu();   // 后厨慢慢做
  setState(() => _menu = data);     // 做好了再喊一声
}
```
:::

::: warning 3. 在 dispose 之后调用 setState
客人已经离席（Widget 已被移除），再喊“换菜了”会报错。异步回调里用 `if (!mounted) return;` 保护。
:::

## 仓库里的例子

`state_manager/lib/main.dart` 的 `_handleTap`：

- 点击容器 → `setState` 里翻转 `_active` → `build` 重跑 → 颜色与文字一起变。
- 代码里的 `print(_active)` 能在 Debug Console 看到每次点击后的值。
