# 轻量化架构及选型
## 硬约束
仅发布静态资源；浏览器内处理全部业务，开发期 Node.js/npm，不需要部署 Node、Java 或数据库。无远程 API/字体/CDN必需依赖；首屏按需加载图卡，离线核心功能不联网。目标核心 JS/CSS gzip 总计 ≤500 KB（不含图卡，构建报告验证）。初版桌面优先，移动端可浏览及编辑。
## 技术
Vue 3、TypeScript、Vite；Pinia（跨模块状态），原生 SVG/Canvas 导图；IndexedDB（Dexie.js 可按需使用）；原生 CSS Variables，基础 UI 控件优先复用轻量方案，Naive UI 只按需导入；导航简易路由或 hash，复杂路由暂缓；JSON 属性配置 + TS 校验函数（Ajv 按需）；中文优先，英文 UI 可用轻量词典，不强制引入完整 i18n 库。Vitest、Playwright、ESLint/Prettier 均为开发期工具。锁定依赖版本，不追新。
## 模块
- core/schema: 类型、校验及版本迁移；不依赖 Vue/DOM。
- core/attributes: 合并公共/领域/用户配置，解析有效选择、条件规则、冲突。
- core/prompt: 按领域模板及排序双语编译、负面词、手工覆盖状态；无生图接口。
- core/random: 可测试的随机源、锁定、条件规则。
- domains/common, character, monster: JSON 配置，内置预设，提示词结构规则。
- renderers/face-2d、body-2d: 纯几何参数→SVG 与交互映射分离；两者使用同一创作数据；PNG 用 Canvas。
- components/views: 图卡、属性编辑器、分组导航、预览、输出、资产库；一个通用编辑表单。
- stores: 每域草稿、撤销重做、锁定、输出覆盖；storage: 持久化适配与备份。
- public/assets: 经过审查的本地图卡；scripts: 资产检查、词库校验。
- tests: 核心单元测试、领域新增配置回归、浏览器端到端测试。
## 数据与输出
选项 ID/滑块值是 source of truth，不把拼好的提示词作为主数据；由纯函数生成文本及几何，用户手改为独立覆盖值。规则隐藏属性不进入输出；恢复保留其旧值。领域切换不丢草稿。预览支持中性比例示意，不承诺再现最终画风。
## 部署
Vite build -> dist，使用相对 base、静态 Web 服务或 GitHub Pages 子路径（若公开部署需另行确认）；无需额外环境。离线包提供静态文件与最简启动说明，不能强依赖 file://；PWA/桌面壳后续按需，不是 V0.1 前置条件。通过断开公网但保留 localhost 的浏览器测试验证。不要擅自发布站点。
