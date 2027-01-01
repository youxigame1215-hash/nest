# NEST · 小春的阁楼

[在线试读地理书架](https://youxigame1215-hash.github.io/nest/geography/preview.html) · [公开示例 HTML](geography/preview.html) · [离线集成示例](geography/NEST.html) · [教师订正日志 · 图文阅读版](https://youxigame1215-hash.github.io/nest/geography/teaching-20261231.html) · [GitHub 原文](https://github.com/youxigame1215-hash/nest/blob/main/docs/teaching/2026-12-31/README.md)

下载 HTML 后可直接用浏览器打开。集成版选择「访客体验 → 书架」。根目录仍保留原版应用。

## 2027 年 1 月 1 日 · 气旋是高压还是低压？

[打开气旋卡](https://youxigame1215-hash.github.io/nest/geography/preview.html#Q34) · [打开反气旋卡](https://youxigame1215-hash.github.io/nest/geography/preview.html#Q34b) · [进入完整应用的公开示例](https://youxigame1215-hash.github.io/nest/geography/app/index.html)

一名学生课上问起气旋和气压的关系。原卡先讲气流怎样旋转，学生要读到后面才能找到对应的气压。修订后，第一句话就给出气旋对应近地面低压、反气旋对应近地面高压。随后从气压分布和空气运动两个角度解释同一天气系统。

**课堂追问**　两地的中心气压都是 1000 百帕。第一处四周为 1001 百帕，第二处四周为 999 百帕。前者为低压，后者为高压。一个标准大气压为 1013.25 百帕，判别高、低压要比较同一时刻、同一高度上中心与四周的气压。

**课堂演示**　点开卡片上的课堂追问，展开地面气压的变化。近地面有 5 份空气流入，高空分别流出 3 份、5 份和 7 份。请学生判断空气柱的总质量如何变化，再解释地面气压为什么升高、保持不变或降低。

**翻面练习**　第一题给出南半球气旋，要求判断气压和气流。第二张卡给出北半球三条闭合等压线的数值，要求判断风向和天气。备课时可把图和第二段遮住，检查第一句话能否回答学生最初的问题，再确认练习有没有直接考到这个概念。

## 2026-12-31 · 按需加载图片的地理书架

[进入集成示例](https://youxigame1215-hash.github.io/nest/geography/app/index.html) · [直接打开书架](https://youxigame1215-hash.github.io/nest/geography/app/preview.html) · [离线目录](geography/app)

两个入口共用 20 张示例卡和 21 道练习。集成页从 19.95 MB 减至 6.21 MB。图片另存为原文件，进入知识卡后按需读取。离线使用时请保留整个 `geography/app/` 目录，单独转发 HTML 可选本页顶部的单文件版。切换入口前先在原版导出个人进度，新入口可导入备份。

公开示例维护步骤

1. 先按下方说明更新并检查单文件示例。准备 Python 3.10 以上版本和 Pillow，在仓库根目录运行 `python -B geography/tools/build_app.py --demo --out ../nest-public-app`。输出须为新目录。
2. 用已安装 Playwright 和 Chromium 的 Node.js 环境运行 `node geography/tools/test_app.cjs ../nest-public-app`。可用 `CHROME_PATH` 指定浏览器。测试会在本机检查图片、翻卡、分区放大和断网直读。
3. 校验通过后，将本次示例目录作为完整的 `geography/app/` 发布。仅发布由 `--demo` 生成的示例，个人教学资料和进度备份均留在本机。

## 2026-12-31 · 让学生能从图上说出依据

教师提出给两幅断层剖面标出断裂面。学生可以先找断裂面，再分上下盘，最后用同一标志层核对相对运动。把断裂面反向倾斜，再让学生试一次。

[上盘一定在高处吗？一次高中地理课件的逐卡订正](https://github.com/youxigame1215-hash/nest/blob/main/docs/teaching/2026-12-31/README.md) · [可筛选的 37 条记录](https://github.com/youxigame1215-hash/nest/blob/main/docs/teaching/2026-12-31/cases.csv)

- 公开示例涵盖五章，共 20 张卡、21 道练习。新增正逆断层、牛轭湖、冷暖锋、对流雨、焚风和动物迁徙六个教学示例。[查看新编示例](geography/demo/workshop.json)
- 14 道单选支持首次作答、解析、错题订正和报告。5 道文字题可单独展开参考答案，不计入单选得分。此前未判分的选择不自动计为首次提交。
- 知识卡可使用分步图、锋线符号、空气柱与越山剖面。河曲演示支持暂停、分步和减少动态效果。题干可单列知识提示、呈现可换行的数表，并可单独展开补充图。
- 私有教材接入支持合卡后继续阅读、旧题历史与新题草稿分离，以及高清图验证通过后退出旧图依赖。本地教学完整版共 140 张卡和 173 道练习，87 道单选与 86 道文字题均有答案。合卡保留原有练习。公开示例使用独立编写的练习和标明用途的模拟数据。
- 教研分享可使用[单页阅读版](https://youxigame1215-hash.github.io/nest/geography/teaching-20261231.html)，内嵌 9 幅插图和 37 条可搜索的订正记录。[保存 HTML](geography/teaching-20261231.html) 后可离线阅读。GitHub Pages 当前从本地理开发分支发布。更新阅读版时，两分支的同名 HTML 需保持一致。
- 开发者可运行 `python geography/build.py --publish-demo` 生成公开页面。执行下文的浏览器测试后，再运行 `node geography/tools/test-workshop.cjs`，直接离线检查两个待发布的 HTML。

## 2026-12-26 · 五章书架与题图修订

- 集成版包含主页、专注学习、日程、书架和复习报告。公开包提供五章共 12 张原创示例卡与 13 道练习。第五章的随堂练习可点「放大观测记录」，收起后继续原题。
- 个人教材版共 5 章、13 节、64 个考点、140 张卡片和 170 道练习。本轮更新 13 组插图，涉及 21 道练习。保留原图、卡号、题号及进度键，个人教学内容和校对材料仅保存在本地。
- 同一题图在多章使用时，选图清单可用 `alsoTargets` 明列其余相对路径。构建时逐个验证原图内容和引用关系，拒绝重复绑定。校对支持 G 系列图号。
- 题目可选填 `imageDetails`。每项包含从 0 开始的图片索引 `index`、按钮文字 `label` 与像素范围 `rect`，依次为左上角横坐标、纵坐标、宽度、高度。示例见 [第五章](geography/demo/chapter5.json)。
- 运行 `python geography/build.py --publish-demo` 可从默认示例重新封装两个公开页面。此模式拒绝指定其他内容或输出目录。

## 2026-12-21 · 选择性必修一知识卡二修

本次修订了 59 张知识卡，保留其余 38 张。卡片先给出可直接记忆的结论，再说明条件、原因或读图依据。例如，沉积环境卡把化石证据与环境特征对应起来，凌汛卡分开比较封冻期和解冻期。校对意见和待核图件单独记录。

| 本地教材 | 知识卡 | 本次修订 | 练习 |
| --- | ---: | ---: | ---: |
| 第二章 | 41 | 25 | 28 |
| 第三章 | 33 | 21 | 24 |
| 第四章 | 23 | 13 | 19 |
| 合计 | 97 | 59 | 71 |

- 保留原教师设问、来源、卡号、题号、题卡关联和学习进度标识。
- 第二章启用 31 张重绘图，其中一稿 16 张、二稿 8 张、三稿 7 张。连同第三、四章共启用 58 张。另有 21 项配图待办，仍需逐项校对。
- 仓库保留 10 张原创示例卡。完整教材和配图仅在本地使用。本次更新不改变公开预览、判分逻辑或进度格式。

## 第三、四章重绘图试用更新

- 本地教材选用了 27 张重绘图，涵盖 34 处卡片和试题引用。R12 一月气压和风、W01 世界表层洋流分布使用第二版，其他 25 张使用第一版。本次为阶段性试用，待核图件后续按编号更新。
- Q50 增加副高脊线与主雨带季节移动示意图，原有冬夏两图仍可并排比较。Q50b 保留年代变化图。教材键、卡号、题号和作答顺序不变。
- 仅本地构建读取重绘图。仓库的独立预览仍为原创示例，未包含教学材料和个人记录。

### 本地更新图片

将校对工作台选出的图片及 `manifest.json` 解压到教材内容目录下的 `redraws/`，保持清单中的相对路径。每个编号只选一个版本，清单列出本次需要启用的全部图片。分批更新时保留仍在使用的条目及图片，先备份上一次清单。新增的 N01 要求有 Q50 卡片，清单中的 target 和 originalHash 均为 null。

构建前会核对原图与返图的 SHA-256。旧清单若指向未引用的副本，仅在已引用图片中存在唯一同内容原图时才匹配。校验失败、重复编号或目标冲突会中止构建。重绘图片仅在生成离线页面时生效，移走清单重新构建可恢复原图。

```sh
python geography/tools/test_redraws.py
python geography/build.py --content geography/content
```

## 2026-12-19 · 多章学习、复习报告和图片校对

- 目录按教材内容生成。可按节、整章或跨章选考点，随机复习时优先轮换考点。流程图、对照表、双图放大和季节切换可用于知识卡。
- 单选题提交后展示解析。错题可以重新作答，复习报告分别统计首次正确率和订正完成率。未判分和跳过的题不计入分母。
- 从目录打开「进度备份」，可导出本册阅读位置、随堂作答和最近 30 次复习。导入前检查合并预览，已有有效答案优先。备份文件含明文作答，请自行妥善保管。
- 教师端支持图片版本对照、六项核对、返修意见、记录恢复及通过图打包。使用者自行确认替换，工具不会改写原教材。

12 月 19 日的版本提供第二至四章的 **10 张原创示例卡和 11 道练习**。第四章可切换雨季与旱季，第二、四章可试答和订正。当时第三章沿用未判分示例，12 月 31 日已补齐。实际教材、试卷、重绘任务和个人学习记录仅留在本地。

## 2026-12-19 · 实体书架与日程

- 点击「书架」直接进入木质书架。点封面打开目录，读过卡片后可点「继续学习」返回上次浏览的位置。开启专注后，书架和阅读页均显示倒计时。
- 「今日日程」收在书架下方，展开后可添加、编辑、筛选、勾选和删除任务。小窝里已有的任务也能直接打开日程。
- 每个版本面向一门学科。当前仅展示《自然地理基础》，多册布局支持并排展示、横向滑动和箭头切换。各册使用独立的进度标识。
- 集成版默认使用 Claude 低头学习插画，保留小春的角色名、日记和奶糖互动。同时生成原插画版本，便于对照。

## 2026-12-18 · 地理学习试点

在随堂练习或复习检测中点击顶部「3 / 3」一类的题号按钮，可以展开题号面板，直接跳到任意题。深绿色标出当前题，勾选标记表示已作答。切换后保留选择和文字，长题组可滚动，底部仍可按顺序翻题。

- 在日程页新增「学科学习 · 我的书架」。开启专注后进入书架，仍能看到倒计时。
- 目录按主考点分组。卡片正面展示知识与出处，背面提供练习。支持放大配图、回看知识和自由跳转。
- 复习时可选考点和题量。每轮先覆盖考点，再补充试题，同题在一次复习中只出现一次。
- 个人小窝沿用本地加密保存，记录浏览、上次位置、随堂作答和最近 30 次复习。访客和独立试读版退出或刷新后清空。

### 立即试用

下载分支，打开 [独立书架预览](geography/preview.html)。点击封面后可在第四章第一节切换雨季与旱季，或在第三章第二节「季风环流 → D08」的随堂练习中点题号跳题。目录底部可以跨章复习。

### 构建与验证

在仓库根目录使用 Python 3.10 或更高版本，无需额外 Python 依赖。

```sh
python geography/build.py
python geography/tools/grade_demo.py
python geography/tools/review.py
```

打开 `geography/dist/` 中的文件。预览与访客记录仅本次有效。

| 文件 | 用途 |
|---|---|
| index.html | 集成版，选择「访客体验 → 书架」 |
| xiaochun.html | 原插画对照版 |
| preview.html | 独立书架 |
| grading.html | 三道独立示例题，演示首次答题、解析与订正报告 |
| review.html | 校对工作台，默认使用两张原创箭头示意图，可导入 W01_v1.png、W02_v1.png 试用 |

浏览器测试需要 Node.js、Playwright 和 Chrome。在已有本地测试环境中执行下列命令。Chrome 不在默认位置时设置 `CHROME_PATH`，校对测试使用 `NEST_REVIEW_BROWSER`。

```sh
node geography/tools/test-chapters.cjs
node geography/tools/test-grading.cjs
node geography/tools/test-study.cjs
node geography/tools/test-review.cjs
```

### 接入本地教材

运行 `python geography/build.py --content <本地资料目录>`。此目录包含各章 chapterN.json 及相对路径图片。支持单独构建任意已整理的章。参考 [第二章示例](geography/demo/chapter2.json) 与 [第四章示例](geography/demo/chapter4.json)，第三章兼容原先的 cards、questions、extra 三份 JSON。

- points 为考点字典。卡片和题目均有稳定的唯一 id 和 point，题目用 links 指向一张或多张卡。空 options 表示文字作答。
- blocks 支持 text、image、steps、headers 与 rows、pair 或 states。状态项目含 label、text，可附 image。卡片和题目应保留来源。
- 单选题的 gradeKey 从 0 开始，与 explanation 配套使用。缺少任一字段时仅记录作答。首次正确率按首次答对题数除以已判分题数计算，订正完成率按已改对题数除以首次答错题数计算。
- 可使用 `python geography/tools/import_chapter.py <本地章节文件>` 校验并复制到 geography/content，更新同名文件前先备份。构建时显式指定 `--content geography/content`。

### 接入本地图片任务

运行 `python geography/tools/review.py --manifest <本地清单.json>`。清单是 JSON 数组，图片路径相对于清单目录，编号使用 D、R、W、G 加两位数字。N01 代表独立新绘。

```json
[{"id":"W01","chapter":"四","title":"水流方向","target":"chapter4/flow.png","priority":"改善","material":"核对水位与流向","prompt":"保持箭头起点、终点和方向。"}]
```

导出的校对记录不含图片。跨设备时另存返图，重新载入后按文件内容匹配版本。通过图压缩包含 manifest.json 和当前被选中且通过的图片。

### NEST 开发工具 · 编码 Skill

| 分类 | Skill | 功能 |
| --- | --- | --- |
| 地理教学配图 | [nest-geography-redraw](geography/skills/nest-geography-redraw/SKILL.md) | 按原题提取判读条件，编写 Gemini 逐图提示词，对照原图及历次返稿，形成局部返修单。 |
| 配图接入 | [nest-geography-visual](geography/skills/nest-geography-visual/SKILL.md) | 使用 NEST 图片校对工作台，核对版本、替换清单和图件引用。 |
| 教材整理 | [nest-geography-content](geography/skills/nest-geography-content/SKILL.md) | 核对来源，整理知识卡和配套练习。 |
| 应用开发 | [nest-study-development](geography/skills/nest-study-development/SKILL.md) | 开发与验证书架、学习及复习功能。 |

将所需的完整 Skill 文件夹放入 Codex 的个人技能目录。可直接说「使用 `$nest-geography-redraw`，按原卷核对这批返图，给 Gemini 一份逐图修改意见」。[本地对照工具](geography/skills/nest-geography-redraw/references/compare.md) 可按编号并排展示原图、上一稿和本次稿，需 Python 3 和 Pillow。提示词与审图规则可单独使用。

构建会将选用的资料嵌入 HTML。请将本地资料放在 geography/private 或 geography/content 内，仅用默认公开示例更新仓库中的 preview.html。
