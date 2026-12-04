# Prompt Studio · 可视化生图提示词工作台

一个免费、轻量、纯前端、可扩展的图像创作描述工具。V0.2 面向人物与怪物，输出中英文提示词、结构化方案及人物二维参考图；不直接调用 AI 生图服务。

## 快速开始

需要 Node.js 20.19+ 或 22.12+。

```bash
npm ci
npm run dev
```

打开终端显示的本地地址。选择人物或怪物、属性图卡、滑块、自定义描述，可在右侧预览和复制提示词。

```bash
npm run build
npm run preview
npm test
# 安装浏览器（仅开发测试使用）
npx playwright install chromium
npm run test:browser
# Firefox 环境可另运行
npx playwright install firefox
BROWSER=firefox npm run test:browser
```

生产构建输出 `dist/`，直接部署其内容到任意静态 HTTP 服务（支持子路径部署），也可在局域网运行。无需 Node.js 生产后端、GPU、模型、API Key 或数据库。浏览器采用 IndexedDB 保存草稿、档案和扩展库；清理站点数据会清空本地存档，请定期导出完整备份。

## 已实现

- 人物/怪物独立草稿及共用配置驱动属性工作台。
- 人物正面/侧面脸部、正面全身的原创 SVG 几何示意图，滑块、拖动控制点、PNG 导出。图卡与几何示意不是 AI 成图。
- 怪物原型与各属性图卡；无动态拼装预览。
- 中英文规则组合提示词、手工覆盖、负面描述、TXT/JSON 导出。
- 预设、搜索、清空、随机锁定、撤销重做。
- 本地方案管理、自定义属性库、图片上传、导入导出与备份恢复。

V0.2 产品迭代：快速创作五阶段与专业完整属性、语义图卡/文字按钮/色板、原创分层人物预览（正面/侧面/全身）、局部及整套模板、三种双语输出（自然语言、关键词、结构化）、本地外部成图回填、浅色/深色主题、属性复制派生。无运行时新增依赖。V0.1 草稿及 schemaVersion 1 兼容。

内置插图为原创 SVG，未引入 Kara 的代码或图片。没有明确视觉意义或尚未绘制的选项使用文字按钮（自定义混合图卡明确显示暂无参考图），而不使用相同的假图。预览仍是参数化比例示意，不是写实成图或完整服装/姿势模拟。外部成图回填支持 2 MB 内 PNG/JPEG/WebP，仅存当前浏览器；备份包含回填图。

## 开发文档
- [需求规格](docs/REQUIREMENTS.md)
- [架构与技术选型](docs/ARCHITECTURE.md)
- [属性配置规范](docs/ATTRIBUTE_SCHEMA.md)
- [交互设计](docs/UI_DESIGN.md)
- [验收标准](docs/ACCEPTANCE.md)
- [开发计划与接力](docs/PLAN.md)
- [AI 开发约束](AGENTS.md)
- [第三方来源与授权](THIRD_PARTY_NOTICES.md)
