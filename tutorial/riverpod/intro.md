# Riverpod 简介与安装

<p class="lead">前面的 <code>setState</code> 是“每张桌子一个领班”，Provider 包是“中央厨房”。Riverpod 是中央厨房的<strong>升级版管理系统</strong>：同一个作者（Remi Rousselet）重新设计，修掉了 Provider 包的先天缺陷。</p>

<Story title="故事：连锁餐厅的中央厨房管理系统">

餐厅开成了连锁。老板发现几个麻烦：

1. **菜谱散落各处**：折扣规则写在这个服务员脑子里，库存写在那个领班的本子上。
2. **传话链太长**：一楼想把“今日特价”告诉三楼，要经过二楼所有人。
3. **试菜不方便**：想用“假鸡肉”试一下流程，却要拆掉整个厨房。
4. **漏了收桌子**：客人走了，传菜带还在转（忘记取消订阅）。

于是请来一套**中央厨房管理系统**：

- 每一道菜都有一张**菜谱卡**（`Provider`），只写“怎么做”，不是菜本身。
- 做好的菜放进**中央冷柜**（`ProviderScope` / `ProviderContainer`），同一道菜只做一次，大家共用。
- 谁需要菜，就用**对讲机**（`Ref`）向厨房要；菜变了，系统**自动通知**所有要过这道菜的人重新来取（`ref.watch`）。
- 没人要的菜，**打烊前自动清掉**（`autoDispose`）。
- 想试流程？把某道菜的菜谱卡**换成试吃版**（`overrides`），其余照常。

</Story>

## Riverpod 的核心想法：Provider 是“带缓存的函数”

官方对 Provider 的定义很朴素：**Provider 就是带缓存的函数**。

```dart
// 普通函数：每次调用都重新请求
Future<User> fetchUser() async { /* 请求网络 */ }

// Provider：把这个函数包起来。结果会被缓存，所有 Widget 共享同一份
final userProvider = FutureProvider<User>((ref) async {
  /* 请求网络 */
});
```

在这之上，Riverpod 帮你加了：

| 能力 | 餐厅里 | 没有它时你要自己做 |
| --- | --- | --- |
| 缓存 | 做好的菜放冷柜，大家共用 | 自己存变量、自己同步 |
| `ref.watch` 自动联动 | 上游食材变了，下游套餐价自动重算 | 手写订阅、手写 `setState` |
| 自动销毁 | 没人点的菜打烊前清掉 | 手写 `dispose`，忘了就泄漏 |
| 数据绑定 | 桌边电子屏自己更新 | `FutureBuilder` / `StreamBuilder` |
| 错误处理 | 电子屏显示“卖完了” | 到处 `try/catch` |
| 可替换（override） | 试菜用假食材 | 依赖注入框架 |
| 自动重试（3.0） | 后厨失败了自动再做几次 | 自己写重试 |

## 和 Provider 包的区别

| | `provider` 包 | `riverpod` |
| --- | --- | --- |
| 依赖 `BuildContext` | 是，`context.watch` | 否，`ref` 到处可用 |
| 编译期安全 | 找不到会运行时报 `ProviderNotFoundException` | Provider 是全局变量，**编译期就能找到** |
| 同类型多个 | 同一类型只能有一个（靠类型区分） | 随便多少个（靠变量名区分） |
| 异步支持 | 弱，常配合 `FutureBuilder` | 一等公民：`AsyncValue`、`FutureProvider` |
| 组合 | 比较麻烦（ProxyProvider） | `ref.watch` 一行搞定 |
| 测试 | 要搭 Widget 树 | `ProviderContainer`，无需 Widget |

::: tip 名字的由来
Riverpod 是 Provider 的字母重排（anagram）。你可以把它读作“重新设计的 Provider”。
:::

## 对照 SwiftUI / RxSwift

<Compare title="Riverpod 概念速览" :rows='[
  ["菜谱卡", "`Provider` / `FutureProvider` / `NotifierProvider` …", "`ObservableObject` 的类型定义 / 计算属性", "返回 `Observable` 的函数"],
  ["中央冷柜（存放所有做好的菜）", "`ProviderScope` / `ProviderContainer`", "`.environmentObject(...)` 注入的那棵树", "`DisposeBag` + 单例 / 依赖注入容器"],
  ["对讲机", "`Ref` / `WidgetRef`", "`@Environment` / `@EnvironmentObject`", "—"],
  ["盯着电子屏（变了就重绘）", "`ref.watch`", "`body` 里读 `@Published` 属性", "`bind(to:)`"],
  ["一次性取一下", "`ref.read`", "直接调用 `viewModel.method()`", "`relay.value`"],
  ["听到铃响才行动（副作用）", "`ref.listen`", "`.onChange(of:)` / `.onReceive`", "`subscribe(onNext:)` / `do(onNext:)`"],
  ["有主厨的料理台", "`Notifier` / `AsyncNotifier`", "`ObservableObject` / `@Observable` 类", "ViewModel"],
  ["套餐价自动重算", "在 Provider 里 `ref.watch` 别的 Provider", "计算属性 `var total: Double`", "`Observable.combineLatest(...).map`"],
  ["电子屏三态", "`AsyncValue`（loading / data / error）", "自定义 `enum Load<T>`", "`Event`（next / error / completed）"],
  ["没人点就清掉", "`autoDispose`", "视图销毁后 `@StateObject` 释放", "`DisposeBag` 释放"]
]' />

## 安装

::: info 版本提示
本教程基于 **Riverpod 3.x**（写作时 `flutter_riverpod` 最新为 3.5.0，`riverpod_generator` 为 4.0.10）。Riverpod 3 需要较新的 Dart / Flutter SDK（`pubspec.yaml` 里 `sdk: ^3.12.0` 左右）。

本仓库的示例工程是 2022 年生成的，Dart 版本较老。如果要在这些工程里试，请先升级 Flutter，或者新建一个工程，或者使用 `flutter_riverpod: ^2.x`（API 大同小异，差异见最后的“版本与迁移”一章）。
:::

```bash
flutter create restaurant_app
cd restaurant_app
flutter pub add flutter_riverpod
```

::: info 关于 Material 的导入
最近的 Flutter 版本里，`package:flutter/material.dart` 被标记为 deprecated，官方建议迁移到 `package:material_ui/material_ui.dart`（Riverpod 官方文档的示例已经使用它）。本教程的代码仍使用 `package:flutter/material.dart`，只会出现一条弃用提示（info 级别），不影响运行；你可以按自己 Flutter 版本的提示替换导入。
:::

只用手写方式（不需要代码生成）就够了。以后想用 `@riverpod` 注解再加：

```bash
flutter pub add riverpod_annotation
flutter pub add dev:riverpod_generator dev:build_runner
```

`pubspec.yaml` 里大致是：

```yaml
dependencies:
  flutter:
    sdk: flutter
  flutter_riverpod: ^3.5.0
```

## Hello World

```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

// 1. 菜谱卡：全局、不可变。作用是“描述如何得到这个值”
final helloProvider = Provider<String>((ref) => 'Hello, 餐厅');

void main() {
  runApp(
    // 2. 中央冷柜：整个 App 外面包一层 ProviderScope
    const ProviderScope(child: MyApp()),
  );
}

// 3. 用 ConsumerWidget 代替 StatelessWidget，多了一个 ref
class MyApp extends ConsumerWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final text = ref.watch(helloProvider);   // 4. 向厨房要这道菜，并订阅它
    return MaterialApp(
      home: Scaffold(body: Center(child: Text(text))),
    );
  }
}
```

<Try label="在 DartPad 里试一试（选 Flutter 并添加 flutter_riverpod）" />

一共四步：**声明 Provider → 包 `ProviderScope` → 用 `ConsumerWidget` → `ref.watch`**。整套 Riverpod 都是这四步的变化与组合。

## 三个“全局变量”的疑惑

> “Provider 是全局变量？这不是坏味道吗？”

不是。要分清“**菜谱卡**”和“**做好的菜**”：

- 全局的只是菜谱卡，它**不可变**、**不持有状态**，就像一个 `const` 函数声明。
- 真正的状态保存在 `ProviderScope` 里。两个 `ProviderScope`（比如两个测试）互不影响，就像两家分店各有一个冷柜。

SwiftUI 对照：`@Observable class Cart` 是类型（菜谱），`@State var cart = Cart()` 才是实例（做好的菜）。

## 本章小结

- Riverpod = 带缓存、会自动联动、可替换、可销毁的“函数”。
- 入门四步：声明 Provider → `ProviderScope` → `ConsumerWidget` → `ref.watch`。
- 接下来：[六种 Provider](/riverpod/providers) 如何选。
