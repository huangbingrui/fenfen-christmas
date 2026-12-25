# 纷纷--Merry christmas

[打开星河圣诞树](https://huangbingrui.github.io/fenfen-christmas/)

[![旋转星河与烟花](assets/galaxy.jpg)](https://huangbingrui.github.io/fenfen-christmas/)

打开后，星尘从下往上旋转成树，星星亮起，烟花在树的两侧展开。开场后，整棵树持续旋转，流星拖着光尾成群划过，树的两侧不时升起小烟花。左右拖动改变角度，松手后恢复自转。双指或滚轮可以缩放，轻点夜空另放一朵烟花。右上角可重播开场，快捷键 I。

| 底部图标 | 操作 | 键盘 |
| --- | --- | --- |
| 音符 | 播放或暂停 64 秒的原创配乐，默认静音 | M |
| 烟花 | 播放或停止烟花秀 | X |
| 爱心 | 灯光聚成爱心，再点一次回到当前场景。左右拖动可转动爱心 | H |
| 小树或星光 | 在旋转星河和写实雪夜冷杉之间切换 | T |

按 Esc 可以回到圣诞树并结束烟花。主动停止烟花秀后，小烟花也会停放，重播开场或烟花秀可恢复。点击画布后按空格可暂停或恢复自转。系统选择「减少动态效果」时，自动旋转与飘雪速度会放慢，流星改为单颗出现，开场后不再自动放烟花。

[![雪夜冷杉与暖金灯](assets/card.jpg)](https://huangbingrui.github.io/fenfen-christmas/)

## 本地预览

这是纯静态页面，使用原生 HTML、CSS、JavaScript、WebGL 和 Canvas 2D。WebGL 不可用时会用较少粒子绘制同一个旋转场景。固定祝福不受链接参数影响。所有资源随站点提供，无需注册、摄像头、文件上传或第三方服务。

在仓库目录运行 `python -m http.server 8080 --bind 127.0.0.1`，再访问 [本地页面](http://127.0.0.1:8080/)。GitHub Pages 直接发布 main 分支根目录，无需构建。

## 画面和声音

- 冷杉和雪林为本项目用 Image Gen 生成的横竖两幅静态场景。灯光按画面亮点定位，落雪、星尘、烟花与立体爱心均由浏览器实时绘制。
- 配乐《Winter at the Lake》由 Sound 为本项目生成。
- Great Vibes 和 Noto Serif SC 均按固定标题选取字形，授权文件见 [assets/fonts](assets/fonts/)。
- 互动灵感来自 [Galaxy Christmas Tree](https://github.com/zwxll/galaxy-christmas-tree)。本项目独立实现，未复用其代码、图片或音乐。
