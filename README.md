# annie圣诞节快乐

[打开雪夜圣诞树](https://luckykingking.github.io/annie-christmas/)

[![雪夜冷杉与暖金灯](assets/card.jpg)](https://luckykingking.github.io/annie-christmas/)

轻点夜空，在指尖放一朵烟花。划过树枝，灯串会变亮，金色星光会跟着手指落下。

| 底部图标 | 操作 | 键盘 |
| --- | --- | --- |
| 音符 | 播放或暂停 64 秒的原创配乐，默认静音 | M |
| 烟花 | 播放或停止烟花秀 | X |
| 爱心 | 灯光聚成爱心，再点一次回到冷杉。左右拖动可转动爱心 | H |

按 Esc 可以回到圣诞树并结束烟花。系统开启「减少动态效果」时，飘雪和自动闪烁会静止，爱心直接切换。

## 本地预览

这是纯静态页面，使用原生 HTML、CSS、JavaScript 和 Canvas 2D。固定祝福不受链接参数影响。所有资源随站点提供，无需注册、摄像头、文件上传或第三方服务。

在仓库目录运行 `python -m http.server 8080 --bind 127.0.0.1`，再访问 [本地页面](http://127.0.0.1:8080/)。GitHub Pages 直接发布 main 分支根目录，无需构建。

## 画面和声音

- 冷杉和雪林为本项目用 Image Gen 生成的横竖两幅静态场景。灯光按画面亮点定位，落雪、星尘、烟花与立体爱心均由浏览器实时绘制。
- 配乐《Winter at the Lake》由 Sound 为本项目生成。
- Great Vibes 和 Noto Serif SC 均按固定标题选取字形，授权文件见 [assets/fonts](assets/fonts/)。
- 互动灵感来自 [Galaxy Christmas Tree](https://github.com/zwxll/galaxy-christmas-tree)。本项目独立实现，未复用其代码、图片或音乐。
