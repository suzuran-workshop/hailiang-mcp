# 海亮教育综合素质评价开放接口 API（PDF 整理版）

> 来源：`海亮教育综合素质评价开放接口API.pdf`（v1.0，2026-04-03）；
> 原始 PDF 文本见 `comprehensive-evaluate.txt`，路径前缀按生产清单补全为 `/evaluate-gateway/evaluate-core`。
>
> 通用说明：需通过海亮开放平台鉴权后调用（https://open.hailiangedu.com/introduction/overview.html）；
> 全部 POST / `application/json`，时间格式 `YYYY-MM-DD`，时区东八区（北京时间）。

## 4.1 获取学生画像行为表现 `/hailiangOpen/cqjy/listBehaviour`

- 描述：获取指定学生在指定时间范围内的行为表现数据（总分、加分、减分、金币等）
- 请求：`startTime` string 必填、`endTime` string 必填、`dingdingStudentIds` array 必填（最多 50 个）
- 响应：`success` boolean、`message` string、`code` string、`data` array
- `data[]`：`dingdingStudentIds`、`studentName`、`behaviourRecords { sumScore, addScore, minusScore, sumCoin, changeCoin, behaviourInnerResponses[] }`
- `behaviourInnerResponses[]`：`optionName`、`targetName`、`score`、`submitTime`、`moduleName`（五育类型）

## 4.2 获取学生画像所属荣誉奖章 `/hailiangOpen/cqjy/listHonor`

- 描述：获取指定学生已获得和未获得的荣誉奖章
- 请求：`startTime` string 必填、`endTime` string 必填、`dingdingStudentIds` array 必填（最多 50 个）
- 响应：`success`、`message`、`code`、`data` array
- `data[]`：`dingdingStudentIds`、`studentName`、`awardMedaCount`、`awardMedalList[]`、`notAwardMedalList[]`
- 奖章字段：`medalName`、`activityName`（未获得）、`medalType`（1 普通 / 2 进阶）、`medalModel`（1 点评 / 2 称号 / 3 德育）、`medalRank`、`medalRankName`、`awardTime`、`logoUrl`

## 4.3 学生点评次数排行 `/hailiangOpen/cqjy/listRank`

- 描述：获取指定班级在指定时间范围内的优秀学生排行榜
- 请求：`dingdingClassIds` array 必填（最多 10 个）、`displayType` number 必填（1 本月、2 上月、11 本学期）
- 响应：`success`、`message`、`code`、`data` array
- `data[]`：`rank`、`studentName`、`className`、`praiseCount`

## 4.4 点评看板：点评总次数、老师参与率、五育分布 `/hailiangOpen/cqjy/listTeacherEvaluateStatistics`

- 请求：`dingdingClassIds` array 必填（最多 10 个）、`startTime` string 必填、`endTime` string 必填
- 响应：`status` number、`message` string、`data` array、`success` boolean
- `data[]`：`dingdingClassId`、`className`、`evaluateNum`、`teacherParticipationRate`、`fiveEducation`
  - `evaluateNum`：`totalNum`、`averageNum`、`averageDayNum`、`percent`、`lastSameTime`、`childrenTotalNum[]`（`name`/`value`）、`title`、`childrenTitle`
  - `teacherParticipationRate`：`teacherNum`、`participationTeacherNum`、`rate`、`percent`、`lastSameTime`、`childrenRate[]`、`title`、`childrenTitle`
  - `fiveEducation`：`totalScore`、`distributions[]`（`proportion`、`extraScore`、`subtractScore`、`commentCount`、`moduleCode` 1德育/2智育/3体育/4美育/5劳育、`moduleName`）、`title`

## 4.5 点评看板：学生点评覆盖率 `/hailiangOpen/cqjy/listStudentEvaluateStatistics`

- 请求：`dingdingClassIds` array 必填（最多 10 个）、`startTime` string 必填、`endTime` string 必填
- 响应：`status` number、`message` string、`data` array、`success` boolean
- `data[]`：`dingdingClassId`、`className`、`studentConver { totalRate, totalStudentNum, noEvaluateStudentNum, averageEvaluateNum, percent, lastSameTime, childrenRate[], title, childrenTitle }`

## 附录

- 数据类型：string / number / boolean / array / object
- 时间格式统一 `YYYY-MM-DD`，东八区（北京时间）
