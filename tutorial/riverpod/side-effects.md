# 副作用：弹窗、下单与 Mutation

<p class="lead">读数据靠 <code>watch</code>，那“下单”“提交表单”这类<strong>会改变世界</strong>的操作怎么表达？转圈、失败提示、成功跳转，各放在哪里？</p>

<Story title="故事：下单之后发生什么">

顾客点了“下单”。接下来是一串**动作**，而不是一份数据：

1. 按钮变灰、转圈（**进行中**）。
2. 后厨接单成功 → 弹出“下单成功，订单号 A1234”，并清空购物车（**成功**）。
3. 后厨说“今天打烊了” → 弹出“下单失败”，保留购物车（**失败**）。

服务员要做的不是重新写菜单，而是**根据结果做几件事**：弹提示、跳页面。这些就叫**副作用**。

</Story>

## 方式一：AsyncNotifier + ref.listen（稳定、常用）

我们在实战里这样写：

```dart
class OrderNotifier extends AsyncNotifier<String?> {
  @override
  String? build() => null;                      // 空闲：还没有下过单

  Future<void> submit() async {
    final items = ref.read(cartProvider);
    state = const AsyncLoading();               // 进行中

    final result = await AsyncValue.guard(
      () => ref.read(dishRepositoryProvider).submitOrder(items),
    );
    if (!ref.mounted) return;                   // 离席检查

    state = result;                             // 成功 / 失败
    if (result.hasValue) {
      ref.read(cartProvider.notifier).clear();
    }
  }
}

final orderProvider =
    AsyncNotifierProvider<OrderNotifier, String?>(OrderNotifier.new);
```

UI 一边 `watch`（控制按钮转圈），一边 `listen`（弹提示）：

```dart
class CartPage extends ConsumerWidget {
  const CartPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // 副作用：只执行回调，不重建 Widget
    ref.listen<AsyncValue<String?>>(orderProvider, (previous, next) {
      final messenger = ScaffoldMessenger.of(context);
      if (next.hasError) {
        messenger.showSnackBar(SnackBar(content: Text('下单失败：${next.error}')));
      } else if (previous?.isLoading == true && next.value != null) {
        messenger.showSnackBar(SnackBar(content: Text('下单成功，订单号 ${next.value}')));
      }
    });

    // 状态：决定按钮外观
    final order = ref.watch(orderProvider);

    return FilledButton(
      onPressed: order.isLoading
          ? null
          : () => ref.read(orderProvider.notifier).submit(),
      child: order.isLoading
          ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2))
          : const Text('下单'),
    );
  }
}
```

要点：

- `listen` 的回调里用 `previous?.isLoading == true && next.value != null` 判断“**刚刚**从加载变成成功”，避免页面重建后重复弹出。
- 回调中的 `context` 要在回调里取（`ScaffoldMessenger.of(context)`），不要提前缓存。
- 这种做法的缺点：用“一个 Notifier 的状态”同时代表“数据”和“动作进度”。对于“一个页面多个按钮各有进度”的场景，状态会很拥挤。这就是 Mutation 要解决的问题。

## 方式二：Mutation（3.0 实验性）

::: warning 实验性 API
Mutation 在 3.x 中仍标记为 **experimental**，API 可能在不升主版本号的情况下变化。引入路径也是单独的：`package:flutter_riverpod/experimental/mutation.dart`。生产项目请评估后再用。
:::

Mutation 是“**动作的进度条**”：它只描述一次“修改操作”的状态，**不污染**数据 Provider 的状态。

```dart
import 'package:flutter_riverpod/experimental/mutation.dart';

// 1. 声明：全局的 final 变量。泛型是动作的返回值
final submitOrderMutation = Mutation<String>();

class SubmitButton extends ConsumerWidget {
  const SubmitButton({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // 2. 监听动作的状态（本身不会触发动作）
    final submit = ref.watch(submitOrderMutation);

    return Column(
      children: [
        FilledButton(
          onPressed: submit is MutationPending
              ? null
              : () {
                  // 3. 触发动作：run 里 await 异步工作并返回结果
                  submitOrderMutation.run(ref, (tsx) async {
                    final repo = tsx.get(dishRepositoryProvider);
                    final items = tsx.get(cartProvider);
                    final id = await repo.submitOrder(items);
                    tsx.get(cartProvider.notifier).clear();
                    return id;
                  });
                },
          child: const Text('下单'),
        ),
        // 4. 用 switch 展开四种状态
        switch (submit) {
          MutationIdle() => const SizedBox.shrink(),
          MutationPending() => const CircularProgressIndicator(),
          MutationError(:final error) => Text('失败：$error'),
          MutationSuccess(:final value) => Text('订单号 $value'),
        },
      ],
    );
  }
}
```

四种状态：

| 状态 | 含义 |
| --- | --- |
| `MutationIdle` | 还没触发，或已被重置 |
| `MutationPending` | 正在执行 |
| `MutationSuccess` | 成功，带返回值 `value` |
| `MutationError` | 失败，带 `error` |

要点：

- `run(ref, (tsx) async {...})` 里用 **`tsx.get(provider)`** 读取依赖，在 mutation 执行期间这些 Provider 会被保活。
- 动作完成（成功或失败）后，或者所有监听者都离开后，状态**自动回到 Idle**；也可以手动 `submitOrderMutation.reset(ref)`。
- 同一个 Mutation 的多个实例（如“删除第 N 项”）用 key 区分：

```dart
final removeDish = Mutation<void>();

// 每一行用自己的 key
final state = ref.watch(removeDish(dish.id));
removeDish(dish.id).run(ref, (tsx) async { ... });
```

## 两种方式怎么选

| | `AsyncNotifier` + `listen` | `Mutation` |
| --- | --- | --- |
| 稳定性 | 稳定 | 实验性 |
| 状态放在哪 | Provider 的 `state`（可被别的 Provider 依赖） | 独立于数据，仅 UI 观察 |
| 一个页面多个动作 | 每个动作一个 Notifier，较重 | 每个动作一个全局 `Mutation`，较轻 |
| 适合 | 动作结果需要被其它地方使用（如订单号） | 纯 UI 进度（按钮转圈、表单错误） |
| 副作用（弹窗） | `ref.listen` | `ref.listen(mutation, ...)` 同样可用 |

## 对照 SwiftUI

```swift
@Observable final class OrderModel {
    enum Phase { case idle, submitting, success(String), failure(Error) }
    var phase: Phase = .idle
    var isSubmitting: Bool { if case .submitting = phase { true } else { false } }

    func submit() async {
        phase = .submitting
        do { phase = .success(try await repo.submitOrder(items)) }
        catch { phase = .failure(error) }
    }
}

// 视图
Button("下单") { Task { await model.submit() } }
    .disabled(model.isSubmitting)
    .onChange(of: model.isSubmitting) { _, _ in ... }  // ≈ ref.listen
```

## 对照 RxSwift

```swift
let submitTapped = button.rx.tap
let phase = submitTapped
    .withLatestFrom(cart)
    .flatMapFirst { items in                  // 进行中忽略重复点击
        repo.submitOrder(items)
            .map { Phase.success($0) }
            .catch { .just(.failure($0)) }
            .asObservable()
            .startWith(.submitting)
    }
    .startWith(.idle)

phase.map { $0 == .submitting }.bind(to: button.rx.isHidden)
phase.compactMap(\.errorMessage).bind(onNext: showToast)       // ≈ ref.listen
```

<Compare :rows='[
  ["下单按钮转圈", "`order.isLoading` / `MutationPending`", "`isSubmitting`", "`startWith(.submitting)` 的状态流"],
  ["弹提示、跳页面", "`ref.listen(...)`", "`.onChange(of:)`", "`subscribe(onNext:)` / `do(onNext:)`"],
  ["防止重复点击", "按钮 `onPressed: isLoading ? null : ...`", "`.disabled(...)`", "`flatMapFirst`"],
  ["失败转成状态", "`AsyncValue.guard`", "`do-catch`", "`.catch { .just(.failure($0)) }`"],
  ["成功后联动别的状态", "`ref.read(cartProvider.notifier).clear()`", "`cart.clear()`", "`do(onNext:)`"],
  ["await 之后的保护", "`if (!ref.mounted) return;`", "`Task` 取消", "`DisposeBag` 释放后不再回调"]
]' />

## 常见错误

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 每次重建都弹出 SnackBar | 在 `build` 里直接 `showSnackBar`，没用 `ref.listen` | 副作用放进 `ref.listen` 回调 |
| 页面重建后重复弹出成功提示 | `listen` 里没比较 `previous` | 判断 `previous?.isLoading == true` |
| `await` 之后修改 `state` 抛异常 | Provider 已被销毁 | 先检查 `ref.mounted` |
| 提交成功后购物车没清空 | 清空代码放在了 UI 里，被 `context` 销毁打断 | 放进 Notifier 方法里 |

## 本章小结

- 数据用 `watch`，**副作用用 `listen`**。
- 动作进度可以用 `AsyncNotifier<void/结果>` 表示，也可以用实验性的 `Mutation`。
- `await` 之后一律 `ref.mounted`；异常交给 `AsyncValue.guard`。
