# 生产环境 Evaluate 域开放 API 清单

- 数据来源：open-platform 生产库 `op_open_api`（is\_deleted = 0）
- 统计时间：2026-11-12
- 网关地址：`https://openapi.hailiangedu.com`
- 后端服务：`https://api.hailiangedu.com`
- 统一路径前缀：`/evaluate-gateway`

## 一、接口清单（11 个，全部 POST / 已上线）

| # | API 名称               | 完整接口路径                                                                          | API ID              | 上架时间       | 负责人   |
| - | -------------------- | ------------------------------------------------------------------------------- | ------------------- | ---------- | ----- |
| 1 | 查询学生评价统计             | /evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listStudentEvaluateStatistics | 7346031528521564179 | 2025-07-30 | 小帅    |
| 2 | 点评看板（总次数/老师参与率/五育分布） | /evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listTeacherEvaluateStatistics | 7346031528521564381 | 2026-04-13 | admin |
| 3 | 获取学生画像所属荣誉奖章         | /evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listHonor                     | 7346031528521564482 | 2026-04-13 | admin |
| 4 | 获取优秀学生排行榜            | /evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listRank                      | 7346031528521564583 | 2026-04-13 | admin |
| 5 | 获取学生画像行为表现           | /evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listBehaviour                 | 7346031528521564684 | 2026-04-13 | admin |
| 6 | 获取班级加减分明细            | /evaluate-gateway/evaluate-core/hailiangOpen/cqjy/pageClassScoreDetail          | 7346031528521564687 | 2026-10-29 | admin |
| 7 | 获取班级排行榜              | /evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listClassCompare              | 7346031528521564688 | 2026-10-29 | admin |
| 8 | 学生成绩报告单查询            | /evaluate-gateway/evaluate-core/hailiangOpen/schoolTranscript/list              | 7346031528521564987 | 2026-11-09 | admin |

## 二、按模块统计

| 模块                     | 路径前缀                                         | 接口数 |
| ---------------------- | -------------------------------------------- | --- |
| 学生画像/评价 cqjy           | /evaluate-core/hailiangOpen/cqjy             | 7   |
| 成绩报告单 schoolTranscript | /evaluate-core/hailiangOpen/schoolTranscript | 1   |

## 三、附：非 evaluate 域的成绩类 API（hbhsys 通道）

以下 2 个接口后端为 `http://hbhsys.haibanhui:8868`，不属于 evaluate 域，单独列出：

| API 名称   | 接口路径                                          | API ID              | 上架时间       |
| -------- | --------------------------------------------- | ------------------- | ---------- |
| 查询考试成绩   | /hbhsys/open-api/v1/exam/sum\_score           | 7346031528521564165 | 2025-07-30 |
| 查询各个科目成绩 | /hbhsys/open-api/v1/subject\_score/get\_lists | 7346031528521564166 | 2025-07-30 |

