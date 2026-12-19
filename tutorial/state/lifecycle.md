# 生命周期：入座到离席

<p class="lead">一个 StatefulWidget 的 State 会经历“创建 → 初始化 → 反复构建 → 销毁”。在对的时机做对的事。</p>

<Story title="故事：一位顾客的一餐">

1. 顾客**入座**，服务员铺好餐具（`initState`：只做一次的准备）。
2. 顾客**更换了点单**（`didUpdateWidget`：父级给了新参数）。
3. 每次点菜、加菜，服务员重新**写菜单**（`build`：会被调用很多次）。
4. 隔壁装修施工，位置被换了（`didChangeDependencies`：依赖的公告栏变了）。
5. 顾客**结账离席**，服务员**收桌子、洗碗、关掉传菜带**（`dispose`：释放资源）。

收桌子是最容易忘的一步。订了传菜带的服务就要取消订阅，否则传菜带还在给空座位上菜，这就是**内存泄漏**。

</Story>

## Flutter

```dart
class _ClockState extends State<Clock> {
  late final StreamSubscription<int> _sub;
  int _seconds = 0;

  @override
  void initState() {
    super.initState();                      // 只执行一次：订阅、创建控制器
    _sub = Stream.periodic(const Duration(seconds: 1), (i) => i).listen((i) {
      setState(() => _seconds = i);
    });
  }

  @override
  void didUpdateWidget(covariant Clock oldWidget) {
    super.didUpdateWidget(oldWidget);       // 父级传了新参数
  }

  @override
  Widget build(BuildContext context) => Text('$_seconds 秒');

  @override
  void dispose() {
    _sub.cancel();                          // 离席：取消订阅
    super.dispose();
  }
}
```

## SwiftUI

```swift
struct Clock: View {
    @State private var seconds = 0
    let timer = Timer.publish(every: 1, on: .main, in: .common).autoconnect()

    var body: some View {
        Text("\(seconds) 秒")
            .onAppear { print("入座") }
            .onDisappear { print("离席") }
            .onReceive(timer) { _ in seconds += 1 }       // 框架帮你管订阅
            .task { await load() }                         // 随视图出现开始，消失自动取消
            .onChange(of: seconds) { old, new in print(new) }
    }
}
```

## RxSwift

```swift
override func viewDidLoad() {
    super.viewDidLoad()
    Observable<Int>.interval(.seconds(1), scheduler: MainScheduler.instance)
        .subscribe(onNext: { [weak self] in self?.label.text = "\($0) 秒" })
        .disposed(by: bag)               // bag 随 VC 销毁而释放，自动取消订阅
}
```

<Compare :rows='[
  ["入座铺餐具", "`initState()`", "`.onAppear` / `init`", "`viewDidLoad`"],
  ["顾客改单", "`didUpdateWidget(old)`", "`.onChange(of:)`", "`distinctUntilChanged().subscribe`"],
  ["公告栏变了", "`didChangeDependencies()`", "`@Environment` 变化触发 `body`", "—"],
  ["写菜单", "`build()`", "`body`", "—"],
  ["离席收桌", "`dispose()`", "`.onDisappear` / `deinit`", "`DisposeBag` 释放"],
  ["异步任务随视图", "手动取消 / `mounted` 检查", "`.task { }` 自动取消", "`disposed(by:)` / `takeUntil`"],
  ["还在店里吗", "`mounted`", "—", "—"]
]' />

## 记住这几条

- **`super.initState()` 先于你的代码，`super.dispose()` 后于你的代码。**
- 不要在 `build` 里创建控制器、发请求、订阅流：`build` 会被反复调用。
- `dispose` 里清理：`StreamSubscription.cancel()`、`AnimationController.dispose()`、`TextEditingController.dispose()`、`Timer.cancel()`。
- 异步回调里先判断 `if (!mounted) return;` 再调用 `setState`。

::: danger 内存泄漏的典型写法
`initState` 里 `stream.listen(...)` 却没在 `dispose` 里取消。页面关了，订阅还活着，回调里还调用 `setState`，轻则日志报错，重则占用内存、重复触发。RxSwift 里忘记 `disposed(by:)` 是完全同样的问题。
:::
