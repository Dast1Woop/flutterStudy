# family 与生命周期：autoDispose、keepAlive

<p class="lead">一个菜谱，可以按“几号桌”做出很多份；没人要的菜，打烊前要清掉。这一章讲 Provider 的“参数化”与“寿命”。</p>

## family：同一张菜谱，不同的参数

<Story title="故事：同一道菜，每桌一份">

“**今日例汤**”这张菜谱，是按“几号桌”点的：3 号桌要微辣，5 号桌要不辣。每桌的汤是**独立**的，互不影响。

- `ref.watch(soupProvider(3))`：3 号桌的汤。
- `ref.watch(soupProvider(5))`：5 号桌的汤。

可以把 `family` 想成一个 **Map**：参数是 key，状态是 value。普通 Provider 是一个变量，family 是一个 `Map<参数, 状态>`。

</Story>

### FutureProvider.family

```dart
final dishDetailProvider =
    FutureProvider.autoDispose.family<Dish, String>((ref, id) {
  return ref.watch(dishRepositoryProvider).fetchDish(id);
});

// 使用：把参数像函数参数一样传进去
final detail = ref.watch(dishDetailProvider('d1'));
final other  = ref.watch(dishDetailProvider('d2'));   // 与上面互相独立
```

### NotifierProvider.family（3.0 写法）

Notifier 接收参数的方式是：**构造函数 + 字段**。

```dart
class DishNoteNotifier extends Notifier<String> {
  DishNoteNotifier(this.dishId);       // 参数通过构造函数传入
  final String dishId;

  @override
  String build() => '';                // 可以使用 dishId

  void set(String note) => state = note;
}

final dishNoteProvider =
    NotifierProvider.autoDispose.family<DishNoteNotifier, String, String>(
  DishNoteNotifier.new,
);

// 使用
final note = ref.watch(dishNoteProvider('d1'));
ref.read(dishNoteProvider('d1').notifier).set('少放辣');
```

泛型的三个参数依次是：Notifier 类型、状态类型、family 参数类型。

::: tip 代码生成更简单
用 `@riverpod` 时，参数直接写在 `build` 里，不用手写构造函数，见“代码生成”一章。
:::

### family 参数的两条规则

1. **参数必须有稳定的 `==` / `hashCode`**。`String`、`int`、枚举、`record`、实现了 `==` 的类都可以。

```dart
ref.watch(searchProvider([1, 2, 3]));     // 错：[1,2,3] != [1,2,3]，每次都是新的 Provider
ref.watch(searchProvider((1, 2, 3)));     // 对：record 有值相等
```

2. **强烈建议配合 `autoDispose`**，否则每个参数都会在内存里留一份，参数很多时会泄漏。

### 对照

<Compare :rows='[
  ["每桌一份汤", "`provider.family`：`ref.watch(p(arg))`", "`@State` 在每个子 `View` 里各自一份 / `.task(id:)`", "`Observable` 工厂函数 `func soup(table:) -> Observable`"],
  ["各桌互相独立", "每个参数一份独立状态与缓存", "每个视图实例独立", "每次调用独立（冷）；需 `share` 才共享"],
  ["参数怎么比较", "`==` / `hashCode`", "`Hashable` / `Identifiable`", "—"],
  ["按桌号失效", "`ref.invalidate(p(3))`", "—", "—"],
  ["全部失效", "`ref.invalidate(p)`", "—", "—"]
]' />

## autoDispose：没人点的菜，打烊前清掉

<Story title="故事：没人点的菜别留着">

食材不能一直放着：

- 有人**正在盯着**这道菜（有 `ref.watch` / `ref.listen`）：保留。
- 所有人都**不再看**它之后，系统等**一帧**（防止页面切换时“先不看再看”的抖动），确认真没人要，就**清掉**，并调用 `onDispose` 收尾。

下次有人再点，**重新做一份**。

</Story>

```dart
// 手写方式：加 .autoDispose
final dishDetailProvider = FutureProvider.autoDispose.family<Dish, String>(...);

// 或者对任意 Provider 使用 isAutoDispose 参数
final helloProvider = Provider<String>(
  isAutoDispose: true,
  (ref) => 'Hello',
);
```

- **手写 Provider 默认不会自动销毁**，需要你明确加 `.autoDispose`。
- **代码生成默认就是 autoDispose**，想常驻要写 `@Riverpod(keepAlive: true)`。

### 什么时候该 autoDispose？

| 场景 | 建议 |
| --- | --- |
| 页面级数据（详情页、搜索结果） | `autoDispose`：离开页面就清掉 |
| 带参数的 family | `autoDispose` |
| 全局共享数据（登录用户、主题、购物车） | 常驻（默认） |
| 昂贵且很少变的缓存 | 常驻，或配合 `keepAlive` 控制时长 |

购物车如果加了 `autoDispose`，离开菜单页就会被清空，这是新手最常踩的坑。

## ref.onDispose：收桌子

Provider 被销毁（或重新计算）时，你负责释放自己创建的资源：

```dart
final tickerProvider = StreamProvider.autoDispose<int>((ref) {
  final controller = StreamController<int>();
  final timer = Timer.periodic(const Duration(seconds: 1), (t) => controller.add(t.tick));

  ref.onDispose(() {         // 收桌子
    timer.cancel();
    controller.close();
  });

  return controller.stream;
});
```

建议“一个资源一个 `onDispose`”，容易看出来有没有漏。

另外两个相关回调：

| 回调 | 触发时机 |
| --- | --- |
| `ref.onCancel` | 最后一个监听者离开（Provider 即将被销毁或暂停） |
| `ref.onResume` | `onCancel` 之后又有新监听者出现 |
| `ref.onDispose` | 状态被销毁 |

::: warning onDispose 里不要产生副作用
`onDispose` 只用来释放资源，不要在里面修改别的 Provider 的状态。
:::

## keepAlive：当菜做成功后留着

```dart
final menuProvider = FutureProvider.autoDispose<List<Dish>>((ref) async {
  final menu = await ref.watch(dishRepositoryProvider).fetchMenu();

  // 请求成功了才“留着”。失败的结果不缓存，下次重新做。
  final link = ref.keepAlive();
  // 想恢复自动销毁时：link.close();

  return menu;
});
```

### 缓存一段时间

官方没有内置“缓存 N 分钟”，但很容易自己封装：

```dart
extension CacheForExtension on Ref {
  /// 让 Provider 至少存活 [duration]。
  void cacheFor(Duration duration) {
    final link = keepAlive();
    final timer = Timer(duration, link.close);
    onDispose(timer.cancel);
  }
}

final menuProvider = FutureProvider.autoDispose<List<Dish>>((ref) async {
  ref.cacheFor(const Duration(minutes: 5));   // 5 分钟内重复进入页面不再请求
  return ref.watch(dishRepositoryProvider).fetchMenu();
});
```

## invalidate 与 refresh：手动让菜作废

```dart
ref.invalidate(menuProvider);                    // 作废缓存：有人在看就重做，没人看就清掉
final fresh = ref.refresh(menuProvider);         // 作废 + 立刻读取新值（等价 invalidate 后 read）
await ref.refresh(menuProvider.future);          // 作废并等待新结果

ref.invalidate(dishDetailProvider);              // family：所有参数都作废
ref.invalidate(dishDetailProvider('d1'));        // family：只作废 d1
```

两者区别：

| | 返回值 | 何时重算 |
| --- | --- | --- |
| `ref.invalidate(p)` | 无 | 下次有人读取时（若正被监听则立即重建） |
| `ref.refresh(p)` | 新的状态 | 立刻 |

Provider 自己也可以让自己作废：`ref.invalidateSelf()`（常见于“重试”“下拉刷新”）。

## 3.0 新增：不可见时自动暂停

Riverpod 3.0 起，**屏幕上不可见的页面里的监听者会被“暂停”**（基于 Flutter 的 `TickerMode`）：

- 例如你从“菜单页”跳到“购物车页”，菜单页被盖住了，它订阅的 Stream 会暂停，省电省流量；
- 回到菜单页时自动恢复（触发 `ref.onResume`）。

如果想要某一片区域**始终不暂停**，用 `TickerMode(enabled: true, child: ...)` 包起来。

## 3.0 新增：销毁后使用 ref 会抛异常

```dart
Future<void> submit() async {
  await repo.submit();
  if (!ref.mounted) return;       // 3.0：必须先检查
  state = AsyncData(...);
}
```

`ref.mounted` 就像 `BuildContext.mounted`：问问“我还在店里吗”。

## 对照 SwiftUI / RxSwift 的生命周期

<Compare :rows='[
  ["有人盯着就保留", "监听者数量 > 0", "视图仍在屏幕上持有 `@StateObject`", "有订阅者"],
  ["没人了自动清", "`autoDispose`", "视图销毁，`@State` 释放", "`DisposeBag` 释放 → `dispose()`"],
  ["收桌子", "`ref.onDispose(...)`", "`deinit` / `.onDisappear`", "`Disposables.create { ... }`"],
  ["常驻不清", "默认（手写）/ `keepAlive: true`", "`static let shared` / App 级 `@State`", "单例 + `share(replay: 1)`"],
  ["缓存一段时间", "`ref.keepAlive()` + `Timer`", "自己实现缓存", "`share(replay:scope: .forever)` + `timeout`"],
  ["让缓存作废", "`ref.invalidate(p)`", "重新创建对象", "重新触发源 `Observable`"],
  ["页面被盖住时暂停", "3.0 自动暂停（`TickerMode`）", "`.onDisappear` 取消 / `scenePhase`", "手动 `takeUntil`"]
]' />

## 本章小结

- `family` = 带参数的 Provider，参数需要稳定的 `==`，通常配合 `autoDispose`。
- 手写 Provider 默认常驻；`.autoDispose` 才会销毁。代码生成相反：默认 autoDispose。
- 创建了资源（Timer / StreamController）就必须 `ref.onDispose` 里释放。
- `ref.keepAlive()` 控制“做成功才留着 / 缓存多久”。
- 想刷新：`ref.invalidate` 或 `ref.refresh`。
