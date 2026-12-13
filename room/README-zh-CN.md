# Stillroom

[English](README.md) · 简体中文 · [全部场景](../README-zh-CN.md)

用现代浏览器直接打开本地的 [Stillroom.html](Stillroom.html)，就能离线探索这间公寓。也可以使用 Node.js 22.12+，在本目录依次运行 `npm ci` 和 `npm run dev`，通过 Vite 启动同一场景。

## 探索公寓

- 点选发光标记，或打开 **?** 指南，找到房间里的十二件可互动物品。
- 在电脑上拖动画面，或按 WASD、方向键进入步行视图。滚轮可调整镜头。在手机上滑动初始画面或点 **Walk**，再用虚拟摇杆移动。
- 点击时间调整天气和光照。房间从 17:42 开始，默认按现实时间推进。选择 60× 或 600× 可以更快地看完一天。
- 点击扬声器开启合成环境音。播放唱片或弹奏吉他和弦也会开启声音。
- 按 **P** 打开拍照控件，按 **H** 隐藏或恢复界面。拍照模式下按空格键下载 JPEG。触屏上轻点画面即可恢复隐藏的控件。
- 按 **Esc** 关闭面板或回到全景。点击 Stillroom 字标也可回到全景。
- 点击 **2D** 查看剖面插画和标有尺寸的平面图。各视图共享环境设置、日记、桌面便笺和选中的唱片。浏览器允许时，数据会保存在本地。点击日记的下载按钮可另存副本。

## 渲染

开场与特写通过 Canvas 2D 合成预先生成的日间、黄昏和夜间图像。自由步行使用独立的 Three.js 场景，包含程序建模的家具、动态织物、灯光、阴影和基于深度的镜头着色器。两个视图的细节和光照表现略有不同。插画视图不需要 WebGL 2。

## 构建与验证

- `npm run build` 检查 TypeScript 类型并将静态站点输出到 `dist/`。
- 修改源码后，用 `npm run portable` 重新生成独立离线文件 Stillroom.html。
- 浏览器测试前运行 `npx playwright install chromium`，也可以设置 `CHROMIUM_PATH` 指向本机的 Chromium 可执行文件。
- `npm test` 构建并检查环境设置、物品交互、照片导出、数据持久化和移动端布局。构建后，可用 `node tests/ui.mjs` 检查控件位置，`node tests/render.mjs` 截取各机位画面，`node tests/optics.mjs` 检查移动和景深，`node tests/portable.mjs` 检查离线文件。截图保存在系统临时目录的 `stillroom-tests` 文件夹。
