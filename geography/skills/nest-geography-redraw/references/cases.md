# 七张获认可样稿的复用方法

以下各条只对本图生效。视觉偏好不能代替内容终审。未实际提供样图时，请把画风写成文字，不要声称已附图。

以下均为第二章第三稿的本地样例。这里仅记录方法，样图和原卷留在本地。表中是按实际工作整理的制图指令，只有下节的 D14 英文段落是原始生成提示词。

| 样图 | 可复用的具体要求 | 复核时留意 |
| --- | --- | --- |
| D17 崇明岛 | 水陆底色清淡，地名深色，城市点、经纬网、沙洲纹理分层。地名与图例在小屏上可读。 | 细小水系有概括，不能用于量测。 |
| D18 冲积岛变迁 | 按各期不规则轮廓逐岛描绘。保留实虚线差别，名称、红点、年份一一对应。城桥用引线。 | 本图九个岛体、三处虚线、两处年代问号。不要套用到其他图。 |
| D30 西津渡 | 先描岸线和河汊，渡口文字移到水道外，原点用细线连接。比例尺与原图按同一图宽校准。 | 11.5 km 标尺约占原图宽的 57/457。保留学生判断迁移方向的空间。 |
| D26 地质剖面 | 用黑白点纹、竖纹、十字符号区分岩性。逐点垂直核查标号下方的地表岩性，保留乙处空白。 | 丙下对应竖纹页岩。断裂面图例参考主图补绘，待对原卷确认。 |
| D33 多级阶地 | 统一黑白线条，台面和坡折相接，水位线止于两岸，文字避开岩层纹理。 | 对照原卷图 8 检查水位、堆积物和三级高差。 |
| D05 黄土粒径 | 粗线表示河流，细实线表示粒径，虚线表示年降水量。沿线排数值，未标值的线保留原状。 | 20 μm 线南端印痕较淡，判分前须再核原卷图 15。 |
| D14 河谷中期 | 以原始 b 图确定 S 形河道与剖面，以 a 图统一黄绿草地、浅青水体、赭色排线和水平岩层。 | 原生 1983 × 793。与 a、c 并排复核谷宽、切深和弯曲程度。 |

## D14 实际使用的英文提示词

输入顺序为教材图 2.27b 原图、D13 第一稿。迁移时同步改掉字母、方位和百分比。下文的具体位置只属于这幅图。

```text
Reillustrate ONLY reference 1, the single panel b middle stage of river valley development as a crisp geography textbook block diagram. Wide landscape aspect ratio 2.5:1 with complete centered rectangular geological block on pure white. Reference 1 is the strict geometric template: preserve exactly the S bend of the SINGLE narrow river (at rear enters near 58% width, curves left to 38%, then right to 58%, exits front face near 47%). Keep the original distinct narrow sinuous channel and narrow tan point bar on alternating inside bends, small steep hatched outer banks and no other terraces. The valley is modestly wider than in example a. Flat horizontal parallel thin continuous tan rock strata on the vertical FRONT cut edge with a shallow asymmetric incised river notch in middle. Match ref 2 only for art style, brushy yellow green grass on table land, pale turquoise water, ochre hatching, dark sepia thin ink outlines, warm tan side and horizontal strata. Keep perspective and whitespace like ref 2. At far left in margin only one small lowercase serif b. No a. NO other text, no trees, no labels, no clouds, no mountains, no third dimension exaggeration, no broad floodplain, no extra branches. Educational accuracy is vital.
```
