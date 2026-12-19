# 动画

<p class="lead">界面是状态的函数。动画就是：状态变了，别“啪”地切换，而是平滑过渡。</p>

<Story title="故事：自动调光的灯">

普通的灯：开关一按，**瞬间**亮或暗。

调光灯（**隐式动画**）：你只说“我要 80% 亮度”，灯**自己**在 300 毫秒里慢慢调过去，不需要你去管每一帧。

如果你要的是“舞台灯光秀”（**显式动画**），你就得自己掌握节拍：什么时候开始、什么时候重复、什么时候反向。

</Story>

## 隐式动画：只改状态，框架补帧

```dart
class _BoxState extends State<Box> {
  bool _active = false;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () => setState(() => _active = !_active),
      child: AnimatedContainer(                   // Animated 开头的都是隐式动画
        duration: const Duration(milliseconds: 300),
        curve: Curves.easeInOut,
        width: _active ? 200 : 100,
        height: 100,
        color: _active ? Colors.green : Colors.red,
      ),
    );
  }
}
```

这正是 `state_manager` 里 `Container` 的升级版：把 `Container` 换成 `AnimatedContainer`，颜色变化就有了过渡。

```swift
Rectangle()
    .fill(active ? Color.green : Color.red)
    .frame(width: active ? 200 : 100, height: 100)
    .onTapGesture { active.toggle() }
    .animation(.easeInOut(duration: 0.3), value: active)

// 或者
withAnimation(.easeInOut) { active.toggle() }
```

## 显式动画：自己掌控节奏

```dart
class _PulseState extends State<Pulse> with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: const Duration(seconds: 1),
  )..repeat(reverse: true);

  @override
  Widget build(BuildContext context) {
    return FadeTransition(opacity: _controller, child: const FlutterLogo(size: 80));
  }

  @override
  void dispose() {
    _controller.dispose();               // 别忘了收桌子
    super.dispose();
  }
}
```

```swift
Circle()
    .scaleEffect(pulse ? 1.2 : 1)
    .animation(.easeInOut(duration: 1).repeatForever(autoreverses: true), value: pulse)
    .onAppear { pulse = true }
```

<Compare :rows='[
  ["调光灯（自动过渡）", "`AnimatedContainer` / `AnimatedOpacity` / `TweenAnimationBuilder`", "`.animation(_:value:)` / `withAnimation`", "—"],
  ["舞台灯光秀（自己控制）", "`AnimationController` + `Tween` + `AnimatedBuilder`", "`TimelineView` / `PhaseAnimator` / `KeyframeAnimator`", "`Observable.interval` 驱动属性"],
  ["节奏曲线", "`Curves.easeInOut`", "`.easeInOut` / `.spring`", "—"],
  ["页面转场", "`PageRouteBuilder` / `Hero`", "`.matchedGeometryEffect` / `.transition`", "自定义转场动画"],
  ["列表项出现/消失", "`AnimatedList` / `AnimatedSwitcher`", "`.transition` + `withAnimation`", "—"],
  ["要释放的资源", "`AnimationController.dispose()`", "无", "`DisposeBag`"]
]' />

## 总结

| 需求 | 优先选 |
| --- | --- |
| 某个属性从 A 平滑变到 B | 隐式动画（`Animated*`） |
| 动画要循环、暂停、联动 | 显式动画（`AnimationController`） |
| 页面之间共享元素 | `Hero` |
