# 常见坑

<p class="lead">每个坑都配一句餐厅里的比喻，方便记住。</p>

| 现象 | 原因 | 餐厅比喻 | 解决 |
| --- | --- | --- | --- |
| 改了变量界面没变 | 没调用 `setState` | 领班改了账本没喊话 | 把赋值放进 `setState(() { ... })` |
| 页面一直转圈、重复请求 | 在 `build` 里创建 Future | 每次写菜单都重新取一张小票 | 在 `initState` 中创建，存到字段里 |
| `Bad state: Stream has already been listened to` | 单订阅流订阅了两次 | 专属传菜通道坐了两个人 | 用广播流，或每次新建流 |
| 页面关闭后还在打印 / 崩溃 | `initState` 订阅了，`dispose` 没取消 | 客人走了传菜带还在送菜 | `dispose` 里 `cancel()` |
| `setState() called after dispose()` | 异步回调回来时 Widget 已销毁 | 对已离席的顾客喊“换菜了” | 先判断 `mounted` |
| `Scaffold.of() ... does not contain a Scaffold` | `context` 在 Scaffold 外面 | 站在公告栏外面抬头看 | 用 `Builder` 拿到内层 `context` |
| `RIGHT OVERFLOWED BY xx PIXELS` | `Row` / `Column` 里放了太大的子项 | 菜太大，桌子放不下 | 用 `Expanded` / `Flexible` / 可滚动容器 |
| 状态在重建后丢了 | 状态放在 `StatelessWidget` 或 Widget 字段里 | 把账本写在菜单上，菜单被撕了 | 放进 `State` 对象 |
| 热重载后改的初始化没生效 | `initState` 不会再次执行 | 老顾客已经入座，不会重新铺餐具 | Hot Restart |
| `testStream()` 打印多次 | 在 `build` 里调用有副作用的函数 | 每次写菜单都顺便给后厨下一次单 | 放进 `initState` / `main` |
| 列表更新后动画或输入状态错乱 | 缺少 `Key` | 服务员认不出哪张单对应哪盘菜 | 给列表项加 `ValueKey(id)` |
| SwiftUI 习惯：直接改 `@State` 子 View | Flutter 子 Widget 不能直接改父级状态 | 服务员不能自己改领班的账本 | 通过回调通知父级 |

## 小检查清单

1. 状态放在**谁**那里？（自己 / 父级 / 全局）
2. 改了状态后，**谁**会收到通知？（`setState` / `notifyListeners` / `emit`）
3. 订阅了什么？**离席时取消了吗？**
4. `build` 里有没有“带副作用”的代码？
5. 异步结果回来时，页面**还在吗**？
