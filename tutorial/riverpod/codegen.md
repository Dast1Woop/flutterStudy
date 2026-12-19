# 代码生成：@riverpod

<p class="lead">手写 Provider 要自己选类型（<code>FutureProvider.autoDispose.family&lt;...&gt;</code>）。代码生成让你只写一个<strong>函数或类</strong>，Provider 的类型由工具自动生成。</p>

<Story title="故事：自动出菜谱卡的打印机">

以前，每张菜谱卡都要手写：“这是一道**异步**、**带桌号参数**、**没人点就清掉**的菜……”，容易写错类型。

现在装一台**打印机**：你只要在便签上写“做法”（一个函数），打印机自动按你的写法**印出规范的菜谱卡**：

- 函数返回 `Future` → 它自动印成 `FutureProvider`。
- 函数有参数 → 自动变成 `family`。
- 默认就是“没人点就清掉”（`autoDispose`）。

你写便签，它印卡片。运行这台打印机的命令叫 `build_runner`。

</Story>

## 安装

```bash
flutter pub add riverpod_annotation
flutter pub add dev:riverpod_generator dev:build_runner
```

写好代码后生成：

```bash
dart run build_runner watch -d      # 监听文件变化，自动生成（开发时常开）
dart run build_runner build         # 只生成一次
```

每个使用 `@riverpod` 的文件要加一行 `part`：

```dart
import 'package:riverpod_annotation/riverpod_annotation.dart';

part 'providers.g.dart';        // 文件名.g.dart，生成的代码放在这里
```

::: tip 把 `*.g.dart` 提交还是忽略？
两种做法都有。团队常见做法是**提交**，这样 CI 和新同学拉下来就能直接运行；也可以忽略后在 CI 里先跑 `build_runner`。
:::

## 函数式 Provider

```dart
// 1) 同步值：生成 Provider
@riverpod
String greeting(Ref ref) => '你好，顾客';

// 2) Future：生成 FutureProvider
@riverpod
Future<List<Dish>> menu(Ref ref) {
  return ref.watch(dishRepositoryProvider).fetchMenu();
}

// 3) Stream：生成 StreamProvider
@riverpod
Stream<int> countdown(Ref ref, int from) async* {
  for (var i = from; i > 0; i--) {
    await Future<void>.delayed(const Duration(seconds: 1));
    yield i;
  }
}
```

函数名 `menu` → 生成的 Provider 叫 **`menuProvider`**。

规则：

- 第一个参数必须是 `Ref ref`。
- 返回类型决定 Provider 种类（值 / `Future` / `Stream`）。
- 默认**自动销毁**，常驻要写 `@Riverpod(keepAlive: true)`。

## 参数 = family，不用写泛型

```dart
@riverpod
Future<Dish> dishDetail(Ref ref, String id) {
  return ref.watch(dishRepositoryProvider).fetchDish(id);
}

// 使用
ref.watch(dishDetailProvider('d1'));
```

可以有**任意个**参数，位置参数、命名参数、可选参数都行：

```dart
@riverpod
String greeting(Ref ref, {String name = '顾客', bool formal = false}) =>
    formal ? '尊敬的$name' : '你好，$name';

ref.watch(greetingProvider(name: '小明', formal: true));
```

## 类式 Provider（Notifier）

```dart
@Riverpod(keepAlive: true)         // 购物车要常驻
class Cart extends _$Cart {        // 必须继承 _$类名（生成出来的基类）
  @override
  Map<String, int> build() => const {};          // 初始状态

  void add(Dish dish) {
    state = {...state, dish.id: (state[dish.id] ?? 0) + 1};
  }

  void clear() => state = const {};
}

// 使用：和手写完全一样
final cart = ref.watch(cartProvider);
ref.read(cartProvider.notifier).add(dish);
```

- `build` 返回同步值 → `Notifier`；返回 `Future` → `AsyncNotifier`；返回 `Stream` → `StreamNotifier`。
- 参数写在 `build` 上，就是 family：

```dart
@riverpod
class DishNote extends _$DishNote {
  @override
  Future<String> build(String dishId) async {   // 参数在 build 上
    return repo.loadNote(dishId);
  }

  Future<void> save(String note) async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(() => repo.saveNote(dishId, note));  // 直接用 dishId
  }
}

ref.watch(dishNoteProvider('d1'));
ref.read(dishNoteProvider('d1').notifier).save('少放辣');
```

生成的基类会把 `build` 的参数暴露成字段，所以方法里可以直接用 `dishId`。

## 手写 vs 代码生成对照

<Compare title="同一个 Provider 的两种写法" :headers='["需求", "手写", "代码生成", "说明"]' :rows='[
  ["常量", "`Provider<String>((ref) => \"hi\")`", "`@riverpod String hi(Ref ref) => \"hi\";`", "—"],
  ["异步只读", "`FutureProvider<T>((ref) async {...})`", "`@riverpod Future<T> x(Ref ref) async {...}`", "—"],
  ["带参数", "`FutureProvider.autoDispose.family<T, A>((ref, a) {...})`", "`@riverpod Future<T> x(Ref ref, A a)`", "生成版无需写泛型"],
  ["常驻不销毁", "默认就是常驻", "`@Riverpod(keepAlive: true)`", "默认值相反！"],
  ["自动销毁", "`.autoDispose`", "默认", "默认值相反！"],
  ["可修改状态", "`NotifierProvider<N, S>(N.new)` + `class N extends Notifier<S>`", "`@riverpod class N extends _$N`", "不用再写 Provider 声明那一行"],
  ["Notifier 带参数", "构造函数 + 字段 + `.family`", "`build(A a)` 直接写参数", "生成版更简洁"],
  ["命名风格", "自己起名 `xxxProvider`", "函数名 + `Provider`，类名 + `Provider`", "—"]
]' />

## 什么时候用代码生成？

| | 手写 | 代码生成 |
| --- | --- | --- |
| 学习成本 | 要记住各种 Provider 类型与 `.autoDispose.family` | 只需写函数或类 |
| 额外工具 | 无 | `build_runner`、`part` 文件 |
| 参数 | 只能一个（需用 record 打包） | 任意多个，含命名参数 |
| 泛型 Provider | 不能 | 支持（3.0） |
| 调试 | 直接 | 偶尔要跳转生成文件 |
| 官方态度 | 完全支持 | 官方推荐，文档默认展示 |

**建议**：学习阶段先手写，理解 6 种 Provider 与 family / autoDispose 的含义；真实项目再切换到 `@riverpod`，减少样板代码。两种方式**可以混用**，生成的 Provider 与手写 Provider 互相可以 `ref.watch`。

## riverpod_lint

官方提供了 `riverpod_lint`，能提示常见错误并提供一键重构（比如“把 `Provider` 转成 `@riverpod`”、“给 `build` 里 `ref.read` 报警”、“family 参数没有稳定相等性”）。

在 `analysis_options.yaml` 里启用（新版本通过 analyzer plugin 方式）：

```yaml
plugins:
  riverpod_lint: ^3.2.0     # 版本以 pub.dev 上最新为准
```

## 对照 SwiftUI / RxSwift

代码生成在 Swift 世界里的类比是**宏**：

```swift
@Observable final class Cart { var items: [String: Int] = [:] }
```

`@Observable` 宏帮你生成属性追踪代码，你只写类。同样，`@riverpod` 帮你生成 Provider 声明。RxSwift 没有这样的代码生成，它靠“运算符组合”，所以样板代码更少但不够类型化。

## 本章小结

- 写函数或类 + `@riverpod`，运行 `build_runner`，得到 `xxxProvider`。
- 函数参数就是 family 参数，不必写泛型；类的参数写在 `build` 上。
- **默认值与手写相反**：生成版默认 `autoDispose`，常驻用 `keepAlive: true`。
