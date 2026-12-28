# Design notebook

[简体中文](RESEARCH.zh-CN.md) · [Second release](FIELD-NOTES.md)

This notebook records sources consulted for DoodleShift and the decisions they informed. The ink, illustrations, timing, script and brand were created for this project. The links below describe reference works. No reference characters, model weights, animation clips or recordings are bundled.

## One gesture should earn one reaction

[Cat Cursor](https://www.catcursor.space/), [KuroCat](https://github.com/qianyiai/KuroCat) and [BongoCat](https://github.com/ayangweb/BongoCat) give small inputs visible consequences. A blink or a tap can be enough to sustain attention. The DoodleShift desk maps one snack click to one visible delivery. A new order immediately changes the counter, so an impatient person can keep tapping while the first parcel is still in motion.

[DeskSprite](https://desksprite.com/) uses familiar pet behaviors such as following a pointer and napping. [Webmeji](https://github.com/lars-rooij/webmeji) demonstrates companions living inside a host site. [Mascotry](https://github.com/LihanCanCode/Mascotry) explores cursor-responsive characters rendered in code. We limited the puppet to a host-owned canvas so it cannot cover the host's checkout button. All real work comes from explicit callbacks. On the desk, a worker that catches someone returning from a nap tries to look busy.

## Preserve the bad drawing

[CreaturePad](https://creaturepad.fun/) puts a user drawing and a shareable animation close together. [WigglyPaint](https://internet-janitor.itch.io/wigglypaint) shows how a little movement and a short export can turn drawing into play. [Chillwave on CodePen](https://codepen.io/winkerVSbecks/post/chillwave) explores the tradeoff between baked frames and procedural motion. Here the raw pen path travels all the way into the embed. Each actor is reconstructed locally and remains interactive.

Meta's [Animated Drawings](https://github.com/facebookresearch/AnimatedDrawings) studies animation of hand-drawn human figures through a structured rig and shape deformation. We needed a dot, a long strand and a closed outline to work in the same session. DoodleShift uses a small occupancy map, searches for enclosed regions and anchors elastic limbs close to visible ink. There is no humanoid pose requirement. The original paths remain available for static replay and editing.

[Perfect Freehand](https://github.com/steveruizok/perfect-freehand) supplies the stroke outlines. The editor puts knots near sharp corners and stores isolated taps. Pointer capture and stroke lifetimes follow the [Pointer Events drawing guide](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events/Using_Pointer_Events).

## Weight and timing

We considered [analytical two-bone inverse kinematics](https://www.ryanjuckett.com/analytic-two-bone-ik-in-2d/) and [meshless shape matching](https://www.research-collection.ethz.ch/entities/publication/4bef022f-eae6-47e0-9792-1437a64413a7). In the toy, little hands must reach the same box even when a scribble is five times wider than it is tall. Quadratic arm curves connect a silhouette anchor to a grip target. A stance phase puts the feet on the floor. Vertical squash follows a damped spring while the ink body keeps its asymmetry. [Glenn Fiedler’s timestep notes](https://gafferongames.com/post/fix_your_timestep/) informed the bounded substeps.

[Matter.js](https://brm.io/matter-js/) and [Rapier](https://rapier.rs/docs/user_guides/javascript/getting_started_js/) are useful for scenes with many interacting rigid bodies. This scene has one thrown actor, a ground line and two side boundaries. The parcel flight is a timed arc. The snack pile uses authored positions, so the player can always pick up a visible item. No general soft-body solver or dynamic pile physics is claimed.

We evaluated [PixiJS](https://pixijs.com/8.x/guides/components/renderers), WebGL, SVG and Canvas 2D. A small number of dynamic paths, offline HTML export and frame-by-frame video capture favored Canvas 2D. SVG handles the surrounding stationery and side characters. The [custom element lifecycle](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_custom_elements) and [page visibility](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) control the host adapter. The image tool exports through [canvas.toBlob](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob). Profiles use [fflate](https://github.com/101arrowz/fflate). Personal animated cards use [gifenc](https://github.com/mattdesl/gifenc).

## Three art directions

The first browser comparison used the same drawing and controls on three surfaces. Proofs are retained locally in the ignored `.lab/` workspace.

| Prototype | What the screenshots showed | Decision |
| --- | --- | --- |
| Warm paper, blue grid, chalk-blue writing | The eye moved from prompt to ink to the main action. The first arrow crossed the face. | Keep the colors. Measure the arrow explicitly, move it left and cap it on phones. |
| Full yellow halftone with coral tape | The paper popped. The yellow clerk lost contrast against the desk. | Use the yellow for short title cards, badges and the social preview. |
| Blue desktop, pink backing and dotted sheet | Clear separation between work surface and background. The blue title and background fought for attention. | Keep blue for interactive ink and primary buttons. |

At 390 px, the first horizontal toolbar overflowed the paper. Swatches now sit above the tool row. A separate landscape layout moves the call to action to the right of the sheet. Later tests found a close-set smile misread as a third eye, a suspended arm on a four-dot drawing, and a change in identity after reopening a shared sketch. The corresponding rig, editor camera and browser tests now cover those cases.

## The boss reversal

In [Derek Lieu’s comedy notes](https://www.derek-lieu.com/blog/2020/5/4/the-risks-and-rewards-of-making-a-funny-game-trailer) and [writing about trailer hooks](https://www.derek-lieu.com/blog/2021/8/30/trailers-with-their-own-hook), the most useful distinction for this project was whether the joke could happen in the game. The [Untitled Goose Game gameplay trailer](https://www.youtube.com/watch?v=HGO7vJtlX0I) offered a reference for readable physical comedy. [Blender Studio’s Spring release](https://studio.blender.org/blog/spring-spring-premiere/) is an example of shipping a film alongside its production materials.

One order teaches the interaction. A pile of eight pending snacks changes who works for whom. The same counter advances when the player drags a parcel or uses the accessible delivery button. A worker whose human has helped earns a new stamp on the take-home badge. The desktop and touch prototypes both exercised this sequence before release.

We looked at [Cinetic](https://github.com/Leonxlnx/cinetic) and [Remotion](https://www.remotion.dev/docs/renderer/render-frames). The existing actor already takes a frame time as input. A single Playwright tab, a deterministic timeline and a local FFmpeg process let us reuse the product renderer, limit concurrency and leave the editable production project in the repository. [Film notes](../film/README.md) include the shot changes and encoded output checks.
