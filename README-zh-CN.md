# BTY Website

[English](README.md) · 简体中文

三个互动场景，每个都是 **GPT-6.3 Astra 单次输出**的结果。它们都使用 Three.js、TypeScript 和 Vite 构建。

## [Amaya](cyber/README-zh-CN.md)

飞过雨夜港口，点击潮汐市场的水母查看港口简报，再去寻找六个隐藏信号。

[![Amaya 雨夜中的潮汐市场](cyber/screenshots/tide-market.jpg)](cyber/README-zh-CN.md)

## [夏日鉄道](rail/README-zh-CN.md)

从五个机位看 305 号电车穿过汐见，或按 **G** 沿海岸自由飞行。

[![夏日鉄道的汐见海岸](rail/docs/shiomi.webp)](rail/README-zh-CN.md)

## [Stillroom](room/README-zh-CN.md)

探索公寓里的十二件物品，切换天气、放一张唱片，或拍下日落时的房间。

[![Stillroom 公寓内景](room/public/room.webp)](room/README-zh-CN.md)

在本地用浏览器打开 [Stillroom.html](room/Stillroom.html) 即可离线体验，无需安装依赖。

## 本地运行

准备 Node.js 22.12+ 和 npm。每个场景都有独立的依赖和锁文件。从仓库根目录执行以下命令，想运行其他场景时，把 `cyber` 换成 `rail` 或 `room`。

```sh
cd cyber
npm ci
npm run dev
```

打开 Vite 在终端输出的网址。3D 视图需要浏览器支持 WebGL 2；没有 WebGL 2 也能使用 Stillroom 的插画视图。

## 构建与预览

留在刚才的场景目录，执行：

```sh
npm run build
npm run preview
```

构建命令先检查 TypeScript，再将静态站点输出到当前场景的 `dist/`。部署时，将每份产物分别放在各自站点的根目录。操作说明和浏览器测试步骤见上方各场景的文档。
