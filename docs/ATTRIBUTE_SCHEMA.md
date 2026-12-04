# 属性配置规范（V0.1）

## 结构
Domain: id, version, label, sections[], attributes[], promptOrder[], presets[]。
Attribute: id（域内稳定唯一）、sectionId、type、label{zh,en}、order、options、range、visibleWhen、conflicts、randomizable、prompt（配置化模板）、preview、keywords、customizable。
类型：single、multi、slider、number、color、text；图卡是 single/multi 的呈现方式，不是独立数据类型。属性可为空。选项：id、label、prompt{zh,en}、preview（资产 ID）、keywords、weight（可选）、parameterValues（预设到渲染参数的映射）。字段 ID 不能随显示名变化。
示意（不做完整代码）：
```json
{
  "id": "wingShape",
  "sectionId": "appendages",
  "type": "single",
  "label": {"zh":"翅膀形态","en":"Wing shape"},
  "order": 20,
  "options": [
    {"id":"bat","label":{"zh":"蝙蝠翼","en":"Bat wings"},"prompt":{"zh":"蝙蝠状皮膜翼","en":"bat-like membranous wings"},"preview":"wing-bat"},
    {"id":"none","label":{"zh":"无翅","en":"Wingless"},"prompt":{"zh":"没有翅膀","en":"wingless"}}
  ],
  "visibleWhen":{"field":"hasWings","equals":true},
  "randomizable":true,
  "customizable":true
}
```
# 规则约定
- 条件为受限 JSON（eq/in/exists/and/or/not），只引用已声明字段；禁止执行代码；检测循环依赖、未知引用、重复 ID、区间倒置、非法类型。上例需同时定义 hasWings 属性（或采用单一 wingShape 自身的无翅选项，避免矛盾）。
- 未选 null/空数组与显式 none 不同。合理冲突采用错误/警告，不静默覆盖。不可见时留存数据但排除编译和随机。成人身体细节必须年龄明确成年才显示和输出。
- 滑块 0–100 或自定义区间；语义分段完整覆盖不重叠；中值可省略。数值与词义映射宜用独立配置，SVG 几何与语义映射由同一数值派生。
- 自定义选项具有本地独立 ID，不修改内置内容；新增用户组通过同一引擎渲染和编译。导入覆盖/保留/重命名冲突由用户选择，默认安全保留。
- JSON 采用 schemaVersion、domainId、domainVersion、selections、customAttributes、lockedIds、manualPrompt、negative、metadata；备份含图片 Blob 转受限 data URL（仅 PNG/JPEG/WebP，限尺寸和总大小，禁止 SVG 上传执行、外部 URL）。内置图卡可通过经审查的 SVG；用户文字按普通文本渲染。
- 输出顺序：主体/原型→形体→五官及材料→附件服饰→动作气质→风格色光→构图及约束→补充；各领域可配置排序及自然语言连接规则，常规新增字段不修改 core。中英文未配置译文时标注，不自动翻译。

## V0.2 可选展示元数据

- `quick: true`：在快速创作界面中展示；其余内置属性仍可在专业模式或全域搜索中选择。切换模式只影响展示，不修改草稿编译。
- `presentation: "visual"`：有本地原创参考图的枚举采用图片卡；其他枚举采用文字按钮。上传的本地图片仍自动采用图卡。
- Draft 可选 `resultImage`：本地 PNG/JPEG/WebP data URL，单图上传上限 2 MB、4096×4096；导入校验格式并解码。旧版本字段缺失仍兼容，schemaVersion 保持 1。
