# Flutter 对照教程（餐厅故事版）

用“餐厅”的比喻，对照 SwiftUI 与 RxSwift 讲解 Flutter，W3Schools 风格的中文教程站点（VitePress）。

```bash
cd tutorial
npm install
npm run dev        # 开发预览 http://localhost:5173
npm run build      # 产物在 .vitepress/dist
npm run preview    # 预览构建产物
```

部署到子路径（例如 GitHub Pages 的 `/flutterStudy/`）时：

```bash
BASE_URL=/flutterStudy/ npm run build
```

## 目录

- `index.md`：首页
- `intro/` `widget/` `state/` `async/` `advanced/` `appendix/`：各章节 Markdown
- `.vitepress/theme/`：W3Schools 风格主题与自定义组件
  - `Compare.vue`：四列对照表（餐厅 / Flutter / SwiftUI / RxSwift）
  - `Story.vue`：餐厅故事框
  - `Cast.vue`：角色表
