# 个人记账理财系统

基于 Vue3 + Vite + Element Plus + ECharts + localStorage 开发的轻量级个人记账理财系统。

## 功能特性

- **首页仪表盘**：收支概览、趋势图表、最近记录、预算提醒
- **快速记账**：一键选择分类，快速记录收支
- **收支明细**：多条件筛选、搜索、编辑、删除、分页
- **分类管理**：自定义收支分类（名称、图标、颜色）
- **预算管理**：月度总预算与分类预算，超支预警
- **统计分析**：饼图、折线图、柱状图多维数据可视化
- **数据管理**：JSON/CSV 导入导出、演示数据、清空数据

## 技术栈

| 技术           | 版本     | 用途     |
| ------------ | ------ | ------ |
| Vue3         | ^3.4.0 | 前端框架   |
| Vite         | ^5.1.0 | 构建工具   |
| Vue Router   | ^4.2.5 | 路由管理   |
| Element Plus | ^2.6.0 | UI 组件库 |
| ECharts      | ^5.5.0 | 数据可视化  |
| localStorage | 原生     | 数据持久化  |

## 本地运行

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 生产构建
npm run build

# 预览构建结果
npm run preview

# 单文件版构建（所有 JS/CSS 内联，可双击直接打开）
npm run build:single
```

## 三种打开方式

**方式一：双击 HTML（最简单，无需任何命令）**  
桌面上的「个人记账理财系统-双击打开版.html」或 `dist/index.html` 可直接双击用浏览器打开。它是单文件版，所有 JS/CSS 都已内联，不依赖服务器。适合答辩演示、拷贝给别人。

> 注意：项目根目录的 `index.html` 是开发入口，**不能双击打开**（会因浏览器安全策略白屏），必须通过 `npm run dev` 启动服务器访问。

**方式二：开发服务器（改代码时用）**  
执行 `npm run dev`，浏览器访问 `http://localhost:5173/`。

**方法三： 用GitHub线上地址**
执行"https://github.com/walunt-zy/jzxt-zy](https://walunt-zy.github.io/jzxt-zy/"

## 部署说明

`npm run build` 后生成 `dist` 目录，将其中的静态文件部署到任意静态托管平台（如 GitHub Pages、Vercel、Netlify、阿里云 OSS 等）即可。

> 注意：项目使用 Hash 路由模式，无需服务器配置即可直接部署。

## 数据存储

所有数据保存在浏览器 localStorage 中，无需后端服务。建议定期在「数据管理」页面导出 JSON 备份。

## 项目结构

```
finance-system/
├── src/
│   ├── components/     # 公共组件（ECharts 封装）
│   ├── data/           # 数据仓库与默认数据
│   ├── layout/         # 主布局
│   ├── router/         # 路由配置
│   ├── styles/         # 全局样式
│   ├── utils/          # 工具函数（存储、格式化、分类查找、导入导出）
│   └── views/          # 七个功能页面
├── index.html
├── package.json
├── vite.config.js      # 构建配置（代码分割、路径别名）
└── .gitignore
```

## 代码规范

- **按需引入**：ECharts 使用 `echarts/core` 按需注册图表与组件，避免全量打包
- **代码分割**：Vite 按 Vue / Element Plus / ECharts 拆分 chunk，提升加载与缓存效率
- **公共工具**：分类颜色/名称查找统一收敛到 `utils/category.js`，避免重复实现
- **注释规范**：关键函数均配有 JSDoc 注释（功能描述、参数、返回值）
- **响应式图表**：ECharts 容器使用 `ResizeObserver` 监听尺寸变化，适配侧边栏折叠
