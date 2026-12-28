# 最早的画室实验

[English](RESEARCH.md) · [第二阶段的调研与选择](FIELD-NOTES.zh-CN.md)

角色、笔迹、动作、故事和品牌均为这个项目原创。下面列出思路来源和取舍。项目没有打包参考作品的角色、模型权重、动画片段或录音。

## 动一下，就该给点回应

[Cat Cursor](https://www.catcursor.space/)、[KuroCat](https://github.com/qianyiai/KuroCat) 和 [BongoCat](https://github.com/ayangweb/BongoCat) 都让很小的输入得到看得见的回应。在画室里，点一份零食，计数马上变，下一件也能接着点。

[DeskSprite](https://desksprite.com/) 会跟随光标、打个盹。[Webmeji](https://github.com/lars-rooij/webmeji) 把角色放进网页，[Mascotry](https://github.com/LihanCanCode/Mascotry) 则用代码让角色对指针有反应。我们把活动范围交给宿主页指定的画布，避免盖住真正的下单按钮。由网页显式告诉它工作状态。在画室里，打盹的家伙发现你回来，有时还会装忙。

## 留住一张画的怪脾气

[CreaturePad](https://creaturepad.fun/) 将涂鸦和可分享的动画放在一起。[WigglyPaint](https://internet-janitor.itch.io/wigglypaint) 把微小抖动和短动画导出变成了玩法。[CodePen 上的 Chillwave](https://codepen.io/winkerVSbecks/post/chillwave) 探索了预渲染帧与程序动作的取舍。DoodleShift 把笔迹一路带进独立网页，由浏览器恢复出能互动的角色。

[Animated Drawings](https://github.com/facebookresearch/AnimatedDrawings) 研究了手绘人形的骨架与变形。我们还要接受圆点、长线和闭合轮廓。用一张小网格记下墨迹分布，找出围拢的空白，再把手脚安在接近墨迹的位置。原始笔迹仍可静态重放和继续编辑。

轮廓交给 [Perfect Freehand](https://github.com/steveruizok/perfect-freehand)。保留尖角附近的控制点，也保留单独的点按。指针捕获和笔画生命周期参考 [Pointer Events 绘图指南](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events/Using_Pointer_Events)。

## 重量和节奏

比较了[两节骨骼的解析逆运动学](https://www.ryanjuckett.com/analytic-two-bone-ik-in-2d/)和[无网格形状匹配](https://www.research-collection.ethz.ch/entities/publication/4bef022f-eae6-47e0-9792-1437a64413a7)。涂鸦即使横着摊成五比一的长条，也得扶住同一只箱子。手臂用二次曲线从轮廓连接到抓握点，支撑脚落地，竖直挤压由阻尼弹簧控制。时间步长参考 [Glenn Fiedler 的说明](https://gafferongames.com/post/fix_your_timestep/)。

[Matter.js](https://brm.io/matter-js/) 和 [Rapier](https://rapier.rs/docs/user_guides/javascript/getting_started_js/) 适合很多刚体同时碰撞的场景。画室里主要是角色、地面和两侧边界。货物沿定时弧线飞行，零食堆的位置经过编排，保证玩家总能抓到看得见的那一件。这里没有通用软体求解器或动态堆叠模拟。

比较 [PixiJS](https://pixijs.com/8.x/guides/components/renderers)、WebGL、SVG 和 Canvas 2D 后，考虑路径数量、离线导出和逐帧录像，选用 Canvas 2D，周围的文具和配角使用 SVG。接入层遵循[自定义元素生命周期](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_custom_elements)和[页面可见性](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)。照片通过 [canvas.toBlob](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob) 导出，档案压缩用 [fflate](https://github.com/101arrowz/fflate)，个人动图用 [gifenc](https://github.com/mattdesl/gifenc)。

## 三套画室

最初在浏览器里用相同的涂鸦和控件做了三套构图。实验图保存在本机忽略目录 `.lab/`。

| 方案 | 实际看到的情况 | 决定 |
| --- | --- | --- |
| 暖纸、蓝格、蓝笔迹 | 视线从提示落在画和主按钮上，初稿箭头却穿过了脸 | 保留色调，左移箭头，手机上限制大小 |
| 满版黄网点、珊瑚色胶带 | 纸很醒目，黄色小同事淹没在桌面里 | 黄色留给片头卡、徽章和海报 |
| 蓝桌、粉色垫纸、点阵纸 | 桌面分层清楚，但蓝色标题和背景互相争抢 | 蓝色留给互动笔迹和主按钮 |

390 像素宽时，第一版工具条超出了纸面，后来把颜色挪到上排。横屏单独处理主按钮。微笑被看成第三只眼、四个点组成的角色手臂悬空、分享后角色对不上，都是在实际绘图和回看里发现的。

## 谁给谁打工

参考 Derek Lieu 对[喜剧预告片](https://www.derek-lieu.com/blog/2020/5/4/the-risks-and-rewards-of-making-a-funny-game-trailer)和[开场悬念](https://www.derek-lieu.com/blog/2021/8/30/trailers-with-their-own-hook)的写作，判断笑点能否在产品里重现。[Untitled Goose Game 的玩法预告片](https://www.youtube.com/watch?v=HGO7vJtlX0I)展示了清楚的肢体喜剧。[Blender Studio 的 Spring](https://studio.blender.org/blog/spring-spring-premiere/)展示了如何连同影片发布制作资料。

点一下学习操作，积压八件则换老板。你可以拖一件，也可以按按钮送达。帮过忙就有一枚纪念章。桌面和触屏原型都走过了这段流程。

比较 [Cinetic](https://github.com/Leonxlnx/cinetic) 和 [Remotion](https://www.remotion.dev/docs/renderer/render-frames) 后，由于现有画笔能按帧时间绘制，选择一张 Playwright 页面、固定时间轴和本地 FFmpeg 进程。这能直接复用产品角色，也便于控制并发。[影片工程](../film/README.zh-CN.md)记录了镜头修改和成片检查。
