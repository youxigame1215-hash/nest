---
name: nest-study-development
description: 开发、构建和验收 NEST 学习模块的书架、知识卡、答题、混合复习和进度迁移。
---
# NEST 学习模块开发

在仓库根目录运行 python geography/build.py。根目录 index.html 作为集成输入。geography/study.js 控制学习交互，library.js 衔接小窝和日程，study.css 与 shelf.css 控制布局。默认示例和本地教材分开构建，提交 preview.html 前在干净的公开 demo 目录上重新生成。

同一本教材保留 geoXB1 及卡题标识。调整题目或选项顺序时考虑历史作答的兼容性。只有核实过的零基 gradeKey 和非空 explanation 同时存在才判分。提交后无论正误都显示解析，答错允许重试。首次正确率只统计有判分记录的题，订正完成率仅统计首答错误者，没有错题显示无须订正。

按 README 执行浏览器测试。检查小屏表格手势、翻面、题号跳转、切换示意、混合复习、备份合并和访客隔离。更新版本说明，核对暂存文件和分支，避免提交含个人信息或真实教材的输出。
