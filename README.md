# 斜纹采样台

纹理技术美术在斜视平面上比较近邻、双线性和 MIP 过滤，点选像素查看投影足迹和混合级别，导出当前渲染。

## 启动

需要 Node.js 20 或更高版本及 npm。支持 Linux。使用原生 JavaScript、HTML 和 CSS，无 npm 第三方依赖。

```sh
npm run build
npm start
```

浏览器打开 `http://127.0.0.1:8080`。需要不同端口时可运行 `PORT=8081 npm start`。

## 使用

用内置织纹或导入 2 MB 以内、每边不超过 256 像素的不透明 PNG 或 JPEG。改变倾角、纹理比例、寻址和过滤方式，应用后观察同视角下的近邻基准与当前图。点选像素或输入坐标查看证据，下载当前 PNG。

## 验证

`npm run demo` 运行内置素材的十四项业务演示并打印结果。`npm run demo -- pyramid` 只执行一项。新增的各向异性演示：`aniso`（斜向掠拍取样，核对颜色与工作量上限）、`anisomag`（放大区与双线性逐位一致）、`anisorot`（旋转后世界空间模糊方向随之转 90°）、`anisostable`（极端与退化足迹无 NaN）。专用测试套件留待后续开发。更多业务规则见 [PROJECT_SPEC.md](PROJECT_SPEC.md)。
