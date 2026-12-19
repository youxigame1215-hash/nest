---
name: nest-geography-content
description: 为 NEST 把已获授权的学科材料整理为带出处的章节卡片、配题和重绘任务。
---
# NEST 地理教材整理

先确认教材版本与考点表，按主考点整理教师设问，教材补充缺口。长问可二次拆卡，保留原始问题。优先检查原卷的图题对应、单位、年份、选项和跨页材料。用卷名、题号和小问去重。共用题只存一次，在 links 列出卡片。配题不足时保留阅读卡。

参照 geography/demo/chapter2.json 和 chapter4.json。章节文件名为 chapterN.json，插图相对于该文件放在 chapterN/。考点编号的前两段分别代表章和节。每张卡保留 source、teacher 或 pages，插图使用 origin。题目需有 source。正式答案与解析未核实前不要填 gradeKey。

在本地工作目录保存覆盖表、缺口与图件清单。按 geography/tools/import_chapter.py 的输入规则先在临时目录核对关联和图片路径，再导入本地资料目录。原始材料、真实试题、个人信息和包含它们的构建产物不进公开仓库。
