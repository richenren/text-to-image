# 第三方来源与授权台账

本项目未复制下列候选项目的实现或图片；下述记录保留供后续评估。

| 来源 | 固定版本/链接 | 许可与使用边界 | 状态 |
|---|---|---|---|
| Kara | https://github.com/DashDashDesign/Kara/tree/c2e6c4b7c6e46f96f9fc3d0f8b4348b54acc0ca4 (1.4.3) | 根许可证 MIT, Copyright (c) 2026 Greg Stern；若实际复用代码保留原版权及完整许可。属性词库、2D算法需记录具体来源文件与修改。 | 待复用审查 |
| Kara 预览图 | public/previews; tools/previews.js | 根 MIT 不足以自动确认每张第三方/生成素材的全部再分发权利；核查来源及生成服务条款之前不打包；优先自制。 | 未采用 |
| MakeHuman | https://github.com/makehumancommunity/makehuman | 核心资产官方 CC0，程序 AGPL；审查具体资产来源；首版无 3D，不复制。 | 未来参考 |
| Procedural Pixel Creatures | https://github.com/idlerunner00/procedural-pixel-creatures | 怪物属性设计参考；MIT 代码如实际复用需保留声明；首版不导入 Godot。 | 仅参考 |

每个实际采用的代码/资产记录：来源 URL、版本/提交、文件或资产 ID、作者、许可、使用方式、修改说明、审核状态。第三方许可文件与实际资产一起保存。未知授权素材禁止进入发布包。项目自身许可证尚未选定，不替用户决定开源许可证。

## V0.1 实际实现

- Kara 等候选仅用于此前需求讨论，不复制其代码、数据文件或图片。当前属性 JSON、提示词以及 SVG 插画/几何均为本仓库重新编写。
- 运行时依赖：Vue 3（MIT）、Pinia（MIT）；版本以 package-lock.json 为准。构建与测试依赖仅在开发阶段使用：Vite、Vue 插件、vue-tsc、Vitest（MIT）、TypeScript、Playwright（Apache-2.0）。各 npm 包保留原始 LICENSE，发布构建附带 public/THIRD_PARTY_LICENSES.txt（Vue、Pinia 及 Vue 运行时模块的完整许可）。
- 系统字体，不加载在线字体。用户上传图片仅存本地，不随应用分发。
