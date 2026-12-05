# 斜纹采样台产品规格

纹理技术美术在斜视平面上比较近邻、双线性和 MIP 过滤，点选像素查看投影足迹和混合级别，导出当前渲染。

主要用户为检查纹理缩小失真的技术美术。领域对象包括透视平面、UV、相机、纹理、级联、寻址、足迹、像素。

## 输入、输出和规则

用内置织纹或导入 2 MB 以内、每边不超过 256 像素的不透明 PNG 或 JPEG。改变倾角、纹理比例、寻址和过滤方式，应用后观察同视角下的近邻基准与当前图。点选像素或输入坐标查看证据，下载当前 PNG。

投影射线求平面交点，以相邻射线估计纹理足迹。级联纹理在线性光空间下缩小。三线性模式随足迹选择两级并混合。未命中平面时显示天空。

## 业务流程

| 流程 | 操作 | 可观察结果 | 边界 | 本地演示 |
| --- | --- | --- | --- | --- |
| 级联纹理 | 用内置织纹渲染三线性视图 | 96 像素纹理生成到 1 像素的级联 | 顶级之后不再降采样 | `npm run demo -- pyramid` |
| 奇数边缩小 | 导入边长为奇数的对照纹理并观察远景 | 降到单像素时保留各源区间的贡献 | 末端纹素参与缩小 | `npm run demo -- odd` |
| 纹理寻址 | 分别选择重复与夹紧模式 | 负地址按模式回绕或压到边缘 | 夹紧不会从对边读取 | `npm run demo -- address` |
| 线性光混色 | 查看黑白对照纹理并选择双线性 | 两边等权处得到线性空间的中值 | 避免在 sRGB 编码值上直接平均 | `npm run demo -- linear` |
| 天空像素 | 把相机仰至能看到地平线再选图顶像素 | 无法命中平面的位置返回背景像素 | 天空不产生纹理足迹 | `npm run demo -- background` |
| 像素足迹 | 分别选择近处和远处的像素 | 远处投影的主方向足迹通常更宽 | 无交点不显示足迹读数 | `npm run demo -- footprint` |
| 三线性混合 | 切到三线性模式并选远处织纹 | 显示相邻 MIP 级及混合比例 | 混合不超过级联末级 | `npm run demo -- lod` |
| 过滤对照 | 在近邻基准图和当前图选同一位置 | 相同视角下显示不同模式的颜色读数 | 切换过滤不移动镜头 | `npm run demo -- compare` |
| 渲染图像 | 应用视角后查看并导出当前图 | 输出覆盖 128×80 像素 | 天空像素仍写入有效输出 | `npm run demo -- render` |
| 坐标和倾角限制 | 输入越界像素或零倾角 | 边界检查拒绝非法输入 | 非法坐标不读取图外数据 | `npm run demo -- bounds` |
| 法线级联 | 载入法线铺纹并渲染远景 | 方向按线性斜率矩逐级缩小，末端纹素仍保留斜面方差 | 法线通道不做 sRGB 编解码 | `npm run demo -- normalPyramid` |
| 近处斜面受光 | 侧光下观察近处相反斜面 | 向光斜面亮、背光斜面暗、平坦面居中 | 方向不按颜色亮度解释 | `npm run demo -- normalNear` |
| 远处无偏向无亮线 | 扫描一整行远处棱纹像素 | 亮度标准差与峰值比都很小 | 等权左右斜面不偏向任一侧 | `npm run demo -- normalNoBias` |
| 材料可分 | 灯从正面移到侧面 | 棱纹与平坦对照带受光始终不同 | 中景足迹小于平坦带方可干净分离 | `npm run demo -- normalMaterialGap` |
| 二阶矩保留受光 | 对照 LEAN 与平均法线模型 | 掠射侧光下 LEAN 明显更亮 | 平均法线丢弃协方差即退化为平坦 | `npm run demo -- normalLeanBeatsMean` |
| 两级间平滑 | 切换硬切 MIP 并改变俯角 | 硬切在级边界出现跳动，三线性平滑 | 混合不超过级联末级 | `npm run demo -- normalHardMip` |
| 通道语义 | 切到误按 sRGB 亮度模型 | 结果与正确方向处理不同 | 方向数据禁止当普通颜色 | `npm run demo -- normalNotColor` |
| 远处像素核对 | 点选远处棱纹像素 | 读到线性亮度、sRGB 亮暗、斜率矩与级别 | 原色 albedo 照常渲染 | `npm run demo -- normalPickReadout` |

## 源码职责

`index.html` 加载 `ui/app.js`。`ui/` 处理表单、文件交互和页面呈现。`domain/` 处理领域模型及计算，以值、样本数组或显式状态传递结果。文件接口使用浏览器的本地读取和下载能力。构建工具检查生产模块并复制页面源码到 `dist/`，Node.js 服务从该目录提供资源。

| 流程 | 主要参与模块 |
| --- | --- |
| 级联纹理 | `domain/weave.js`、`domain/texture.js`、`domain/mip-downsample.js`、`domain/pyramid.js` |
| 奇数边缩小 | `domain/texture.js`、`domain/mip-downsample.js`、`domain/pyramid.js`、`domain/texel.js` |
| 纹理寻址 | `domain/address.js`、`domain/texel.js`、`domain/bilinear.js`、`ui/settings.js` |
| 线性光混色 | `domain/light-transfer.js`、`domain/texture.js`、`domain/bilinear.js`、`domain/pixel-output.js` |
| 天空像素 | `domain/view.js`、`domain/camera-ray.js`、`domain/plane.js`、`domain/shade.js` |
| 像素足迹 | `domain/camera-ray.js`、`domain/plane.js`、`domain/footprint.js`、`domain/pick.js` |
| 三线性混合 | `domain/footprint.js`、`domain/lod.js`、`domain/trilinear.js`、`ui/pixel-detail.js` |
| 过滤对照 | `domain/view.js`、`domain/shade.js`、`ui/presentation.js`、`ui/pixel-selector.js` |
| 渲染图像 | `domain/render.js`、`domain/pixel-output.js`、`ui/presentation.js`、`ui/png-download.js` |
| 坐标和倾角限制 | `domain/view.js`、`ui/settings.js`、`domain/pick.js`、`ui/pixel-selector.js` |
| 法线级联 | `domain/normal-material.js`、`domain/normal-stats.js` |
| 近处斜面受光 | `domain/normal-light.js`、`domain/shade.js` |
| 远处无偏向无亮线 | `domain/normal-stats.js`、`domain/normal-sample.js`、`domain/normal-light.js` |
| 材料可分 | `domain/normal-material.js`、`domain/normal-light.js`、`domain/pick.js` |
| 二阶矩保留受光 | `domain/normal-light.js`、`domain/normal-sample.js` |
| 两级间平滑 | `domain/shade.js`、`domain/lod.js`、`domain/normal-sample.js` |
| 通道语义 | `domain/normal-material.js`、`domain/normal-light.js` |
| 远处像素核对 | `domain/pick.js`、`ui/pixel-detail.js`、`domain/light-transfer.js` |

## 验证范围

本地演示使用与浏览器入口相同的领域模块和内置素材，检查结果和边界。专用测试套件留待后续开发。
