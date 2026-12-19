# 日语语料编译 QA 报告

- 生成：2026-12-15
- 源文件：15 个 markdown
- 句数：**1798**（目标 1800）
- 训练时长：299.7 小时（每句 10 分钟）

> 说明：下文「必须修」是编译脚本对语料标注的自动检查项，属已记录的已知缺口，不是代码缺陷；12 句非标准语音现象标签已在页面归入「其他标注」，不影响编译与播放。详见根目录 README「FAQ / 已知缺口」。

## 一、等级与拍数

| 等级 | 名称 | JLPT | 句数 | 设计区间 | 实测 P5-P95 | 实测均值 | 实测极值 |
|---|---|---|---|---|---|---|---|
| L1 | 零基础启蒙 | N5 入门 | 298 | 2-16 | 3-11 | 6.3 | 2-16 |
| L2 | 小学日常 | N5 | 300 | 10-40 | 11-39 | 23.4 | 7-48 |
| L3 | 初中进阶 | N4 | 300 | 20-55 | 22-54 | 36.0 | 16-72 |
| L4 | 高中论述 | N3 | 300 | 30-70 | 31-70 | 49.2 | 25-85 |
| L5 | 大学抽象 | N2 | 300 | 40-80 | 40-80 | 56.4 | 31-96 |
| L6 | 旅日实战 | N1 / 实战 | 300 | 50-95 | 54-91 | 72.6 | 48-102 |

## 二、问题统计

| 类别 | 条数 | 级别 |
|---|---|---|
| 语音标注 | 12 | 必须修 |
| 空号 | 1 | 必须修 |
| 句数 | 1 | 提示 |

硬问题 **13** 条，提示 1 条。

### 必须修清单

| ID | 类别 | 说明 |
|---|---|---|
| JP-L1-0228 | 语音标注 | speech=keigo 非标准值 |
| JP-L1-0231 | 语音标注 | speech=fixed-keigo 非标准值 |
| JP-L1-0235 | 语音标注 | speech=fixed-keigo 非标准值 |
| JP-L1-0242 | 语音标注 | speech=payment 非标准值 |
| JP-L1-0245 | 语音标注 | speech=keigo 非标准值 |
| JP-L1-0257 | 语音标注 | speech=service 非标准值 |
| JP-L1-0261 | 语音标注 | speech=fixed-greeting 非标准值 |
| JP-L1-0267 | 语音标注 | speech=fixed-keigo 非标准值 |
| JP-L1-0268 | 语音标注 | speech=keigo 非标准值 |
| JP-L1-0269 | 语音标注 | speech=keigo 非标准值 |
| JP-L1-0272 | 语音标注 | speech=keigo 非标准值 |
| JP-L1-0293 | 语音标注 | speech=te-form 非标准值 |
| - | 空号 | 已删句 ID：[150, 273] |

### 语域提示

| ID | 说明 |
|---|---|
| - | 298 句（原设计 300） |

## 三、标注覆盖

- 注音覆盖率：92.2%
- 备注含音调标记 `[n]`：90 句（5.0%）
- 词汇卡：2984 张（1.7 张/句）
- 平均拍数 40.7，平均字数 35.6

### 维度分布

| 维度 | 分布 |
|---|---|
| 性别 | any 1643 / male-only 84 / female-only 71 |
| 语域 | casual 1166 / polite 446 / keigo 186 |
| 关系 | friends-family 1068 / stranger-service 373 / junior-to-senior 182 / senior-to-junior 135 / self-monologue 40 |
| 领域 | work 477 / social 248 / daily 220 / food 121 / tech 110 / culture 103 / transit 96 / health 93 / housing 86 / shopping 85 / campus 59 / admin 52 |
| 语音现象 | mora-timing 939 / pitch-accent 274 / contraction 274 / vowel-devoicing 215 / aizuchi-intonation 84 / keigo 5 / fixed-keigo 3 / payment 1 / service 1 / fixed-greeting 1 / te-form 1 |
| 语法家族 | 其他 878 / て形 120 / 敬语 91 / 条件 59 / 说明/原因 55 / 固定表达 53 / 意志 38 / 形容词 35 / 助词 31 / 可能 28 / 推量/传闻 28 / た形 27 |

### 中文译文重复（0 组）

