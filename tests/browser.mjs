import { chromium, firefox } from "playwright";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
const dist = resolve("dist");
const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, "http://localhost").pathname;
    if (!pathname.startsWith("/studio/")) {
      res.writeHead(404).end();
      return;
    }
    const file = resolve(dist, pathname.slice(8) || "index.html");
    if (!file.startsWith(dist + "/")) throw Error("path");
    const ext = file.split(".").pop();
    res.setHeader(
      "content-type",
      { html: "text/html", js: "text/javascript", css: "text/css" }[ext] ||
        "application/octet-stream",
    );
    res.end(await readFile(file));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = "http://127.0.0.1:" + server.address().port + "/studio/";
const browserType = process.env.BROWSER === "firefox" ? firefox : chromium;
let browser;
try {
  const executablePath =
    process.env.BROWSER_EXECUTABLE ||
    (browserType === chromium && existsSync("/usr/lib/chromium/chromium")
      ? "/usr/bin/chromium"
      : undefined);
  browser = await browserType.launch({
    headless: true,
    executablePath,
    args: browserType === chromium ? ["--no-sandbox"] : [],
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    acceptDownloads: true,
    permissions:
      browserType === chromium ? ["clipboard-read", "clipboard-write"] : [],
  });
  const p = await context.newPage(),
    errors = [],
    external = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("request", (r) => {
    if (
      !r.url().startsWith(base) &&
      !r.url().startsWith("data:") &&
      !r.url().startsWith("blob:")
    )
      external.push(r.url());
  });
  p.on("dialog", (d) => d.accept());
  const attr = (id) => p.locator('[data-attribute="' + id + '"]'),
    nav = (name) =>
      p
        .getByRole("navigation", { name: "主导航" })
        .getByRole("button", { name, exact: true }),
    group = (name) =>
      p
        .getByRole("button", { name: new RegExp("^" + name + "(?: |$)") })
        .first(),
    prompt = () => p.getByRole("textbox", { name: "生成的提示词" });
  const choose = async (id, name) =>
    attr(id).getByRole("button", { name, exact: true }).click();
  await p.goto(base);
  await p.getByText("已保存在本地", { exact: true }).waitFor();
  assert.equal(await prompt().inputValue(), "");
  assert.equal(
    await p
      .getByRole("button", { name: "快速创作", exact: true })
      .getAttribute("class"),
    "selected",
  );
  assert.equal(
    await p
      .locator(".section-nav.active")
      .innerText()
      .then((t) => t.includes("主体与体型")),
    true,
  );
  assert.equal(await attr("build").count(), 1);
  assert.equal(await p.locator(".section-nav").count(), 6);
  await p.getByRole("button", { name: "专业创作", exact: true }).click();
  await choose("age", "成年人");
  await group("脸部轮廓").click();
  await choose("faceShape", "圆脸");
  assert.match(await prompt().inputValue(), /圆脸/);
  await p.getByRole("button", { name: "结构化", exact: true }).click();
  assert.equal(JSON.parse(await prompt().inputValue()).domain, "character");
  await p.getByRole("button", { name: "自然语言", exact: true }).click();
  assert.match(await prompt().inputValue(), /设计一位人物/);
  await p.getByRole("button", { name: "快速创作", exact: true }).click();
  assert.equal(await attr("faceWidth").count(), 0);
  assert.match(await prompt().inputValue(), /圆脸/);
  await p.getByRole("button", { name: "专业创作", exact: true }).click();
  const svgBefore = await p.locator(".reference-stage>svg").innerHTML();
  const slider = attr("faceWidth").getByRole("slider");
  await slider.focus();
  await slider.press("End");
  assert.equal(await slider.inputValue(), "100");
  assert.notEqual(
    await p.locator(".reference-stage>svg").innerHTML(),
    svgBefore,
  );
  await p.getByRole("button", { name: "↶ 撤销" }).click();
  assert.equal(await slider.inputValue(), "75");
  await p.getByRole("button", { name: "English", exact: true }).click();
  assert.match(await prompt().inputValue(), /round/i);
  await p.getByRole("button", { name: "手动编辑" }).click();
  await prompt().fill("manual text");
  await prompt().blur();
  assert.equal(await prompt().inputValue(), "manual text");
  await p.getByRole("button", { name: "恢复自动" }).click();
  assert.match(await prompt().inputValue(), /round/i);
  const handle = p.locator('[data-handle="faceWidth"]');
  const box = await handle.boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await p.mouse.down();
  await p.mouse.move(box.x + box.width / 2 + 12, box.y + box.height / 2, {
    steps: 4,
  });
  await p.mouse.up();
  assert.notEqual(await slider.inputValue(), "75");
  await p.getByRole("button", { name: "侧面", exact: true }).click();
  await p.getByRole("button", { name: "全身", exact: true }).click();
  const pngPromise = p.waitForEvent("download");
  await p.getByRole("button", { name: "↓ PNG" }).click();
  const png = await pngPromise;
  const pngBuffer = await readFile(await png.path());
  assert.equal(pngBuffer.subarray(1, 4).toString(), "PNG");
  await p.getByRole("button", { name: "隐藏控制点" }).click();
  assert.equal(await p.locator("[data-handle]").count(), 0);
  await p.getByRole("button", { name: "显示控制点" }).click();
  await group("全身形态").click();
  assert.equal(await attr("chestSize").count(), 1);
  await p.locator(".result-panel summary").click();
  await p
    .locator(".result-panel input[type=file]")
    .setInputFiles({
      name: "result.png",
      mimeType: "image/png",
      buffer: pngBuffer,
    });
  await p.locator(".result-image").waitFor();
  await p.getByRole("button", { name: "保存方案" }).click();
  await p.locator(".save-form input").fill("浏览器测试人物");
  await p
    .locator(".save-form")
    .getByRole("button", { name: "保存", exact: true })
    .click();
  await nav("怪物设计").click();
  assert.equal(await prompt().inputValue(), "");
  await choose("species", "龙形怪物");
  await group("附属器官").click();
  await choose("wingShape", "蝙蝠翼");
  assert.match(await prompt().inputValue(), /bat/i);
  await group("基础原型").click();
  await choose("species", "无定形生物");
  assert.doesNotMatch(await prompt().inputValue(), /bat/i);
  await choose("species", "龙形怪物");
  assert.match(await prompt().inputValue(), /bat/i);
  const txtDownload = p.waitForEvent("download");
  await p.getByRole("button", { name: "↓ TXT" }).click();
  const txtFile = await txtDownload;
  assert.match(await readFile(await txtFile.path(), "utf8"), /bat/i);
  await nav("人物设计").click();
  assert.match(await prompt().inputValue(), /round/i);
  await nav("属性库").click();
  await p.getByRole("button", { name: "＋ 新建属性" }).click();
  const form = p.locator(".form-panel").first();
  await form
    .getByText("中文名称", { exact: true })
    .first()
    .locator("input")
    .fill("测试配饰");
  await form
    .getByText("英文名称", { exact: true })
    .first()
    .locator("input")
    .fill("Test accessory");
  const opt = form.locator(".option-form");
  await opt
    .getByText("中文名称", { exact: true })
    .locator("input")
    .fill("原创标记");
  await opt
    .getByText("英文名称", { exact: true })
    .locator("input")
    .fill("Original mark");
  await opt
    .getByText("中文提示片段", { exact: true })
    .locator("input")
    .fill("自定义标记");
  await opt
    .getByText("英文提示片段", { exact: true })
    .locator("input")
    .fill("custom marker");
  await opt.locator("input[type=file]").setInputFiles({
    name: "marker.png",
    mimeType: "image/png",
    buffer: pngBuffer,
  });
  await opt.locator("img").waitFor();
  await form.getByRole("button", { name: "保存属性" }).click();
  await p.getByText("属性已保存", { exact: true }).waitFor();
  await nav("人物设计").click();
  await p.getByRole("button", { name: "原创标记", exact: true }).click();
  assert.match(await prompt().inputValue(), /custom marker/i);
  await p.getByText("已保存在本地", { exact: true }).waitFor();
  await p.reload();
  await p.getByText("已保存在本地", { exact: true }).waitFor();
  assert.match(await prompt().inputValue(), /自定义标记/);
  await nav("我的方案").click();
  await p.getByRole("heading", { name: "浏览器测试人物" }).waitFor();
  const backupPromise = p.waitForEvent("download");
  await p.getByRole("button", { name: "↓ 完整备份" }).click();
  const backup = await backupPromise;
  const backupBuf = await readFile(await backup.path());
  const backupJson = JSON.parse(backupBuf.toString());
  assert.equal(backupJson.kind, "backup");
  assert.match(
    backupJson.saved[0].draft.resultImage,
    /^data:image\/png;base64,/,
  );
  assert.match(
    backupJson.attributes[0].options[0].preview,
    /^data:image\/png;base64,/,
  );
  await p.locator("input[type=file]").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: backupBuf,
  });
  await p.getByText("已恢复草稿与档案", { exact: true }).waitFor();
  await p.getByRole("button", { name: "打开", exact: true }).first().click();
  assert.match(await prompt().inputValue(), /圆脸/);
  await nav("我的方案").click();
  await p.getByRole("button", { name: "复制", exact: true }).first().click();
  await p.getByRole("heading", { name: /副本/ }).waitFor();
  await p.getByRole("button", { name: "打开", exact: true }).first().click();
  assert.match(await prompt().inputValue(), /圆脸/);
  await nav("怪物设计").click();
  assert.match(await prompt().inputValue(), /蝙蝠翼/);
  if (process.env.SCREENSHOT)
    await p.screenshot({ path: process.env.SCREENSHOT, fullPage: true });
  await nav("人物设计").click();
  await group("脸部轮廓").click();
  await p.getByRole("button", { name: "柔和轮廓" }).click();
  assert.match(await prompt().inputValue(), /鹅蛋脸/);
  assert.match(await prompt().inputValue(), /成年人/);
  await p.getByRole("button", { name: "切换深色主题" }).click();
  assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
  await p.getByRole("button", { name: "切换浅色主题" }).click();
  await p.getByRole("button", { name: "模板库", exact: true }).click();
  await p.getByRole("button", { name: /仙侠修士/ }).click();
  assert.match(await prompt().inputValue(), /国风水墨/);
  await p.getByRole("button", { name: "↶ 撤销" }).click();
  assert.match(await prompt().inputValue(), /鹅蛋脸/);
  await p.setViewportSize({ width: 390, height: 844 });
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    true,
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log(
    "PASS: production subpath, two domains, 2D slider/drag/PNG, history, manual prompts, custom library, local persistence, mobile, no external requests",
  );
} finally {
  await browser?.close();
  server.close();
}
