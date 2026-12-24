# 优秀班级评比开放接口对接文档

| 项目 | 内容 |
| --- | --- |
| 文档名称 | 优秀班级评比开放接口对接文档 |
| 接口范围 | 班级排行榜、班级加减分明细 |
| 接口版本 | v1.0 |
| 更新日期 | 2026-10-22 |
| 对接方 | 第三方开放平台 |

---

## 1. 文档说明

本文档描述“优秀班级评比”对外开放的两个数据查询接口，供第三方系统对接使用：

| 序号 | 接口名称 | 接口路径 | 用途 |
| --- | --- | --- | --- |
| 1 | 班级排行榜 | `/hailiangOpen/cqjy/listClassCompare` | 按班级返回指定时间段内的总分与流动红旗数量 |
| 2 | 班级加减分明细 | `/hailiangOpen/cqjy/pageClassScoreDetail` | 按时间段分页返回多个班级的加减分明细 |

---

## 2. 通用说明

### 2.1 请求方式与地址

- 请求方式：`POST`
- Content-Type：`application/json`
- 完整地址：`${开放平台网关地址}/evaluate-core` + 接口路径

示例：

```text
${开放平台网关地址}/evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listClassCompare
${开放平台网关地址}/evaluate-gateway/evaluate-core/hailiangOpen/cqjy/pageClassScoreDetail
```

> `${开放平台网关地址}` 及路径前缀以开放平台实际分配为准；本文档中的 `/evaluate-core` 为服务路由前缀。

### 2.2 鉴权方式

沿用现有开放接口鉴权方式：由开放平台网关统一完成 appKey / 令牌校验。第三方无需在请求体中传递任何鉴权信息，也不需要在业务字段中传 `schoolId`、`campusId`、`staffId`。

### 2.3 公共响应结构

所有接口统一返回以下结构：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| success | boolean | 请求是否成功。`true` 成功，`false` 失败 |
| code | string | 业务响应码。成功为 `"0"`，失败为具体错误码 |
| message | string | 响应消息。成功为 `"操作成功"`，失败为具体错误原因 |
| data | object | 业务数据。失败时为 `null` |

成功响应示例：

```json
{
  "success": true,
  "code": "0",
  "message": "操作成功",
  "data": {}
}
```

失败响应示例：

```json
{
  "success": false,
  "code": "00500900",
  "message": "未查询到租户或班级",
  "data": null
}
```

> HTTP 状态码正常为 200；业务是否成功请以 `success` / `code` 为准。

### 2.4 时间格式

| 场景 | 格式 | 说明 |
| --- | --- | --- |
| 请求时间 | `yyyy-MM-dd HH:mm:ss` | 标准格式 |
| 请求时间（简写） | `yyyy-MM-dd` | 兼容格式：开始时间自动补 `00:00:00`，结束时间自动补 `23:59:59` |
| 响应时间 | `yyyy-MM-dd HH:mm:ss` | 固定格式 |

### 2.5 数据类型约定

| 类型 | 说明 |
| --- | --- |
| string（ID） | 所有 ID 统一以字符串返回，避免雪花 ID 在前端/第三方系统中发生精度丢失 |
| integer | 整数 |
| number | 数值，分数类字段保留 2 位小数 |
| array | 数组 |

### 2.6 查询约束

| 约束项 | 说明 |
| --- | --- |
| 班级数量 | 单次请求 `dingdingClassIds` 去重后最多 10 个 |
| 时间跨度 | 单次请求时间范围不能超过半年（正好 6 个月允许） |
| 时间顺序 | 开始时间不能晚于结束时间 |
| 班级学校 | 所选班级必须属于同一学校 |
| 学年 | 查询时间必须落在同一学年内 |
| 租户 | 请求体 `tenantId` 必传，服务端按该租户查询数据 |

---

## 3. 接口一：班级排行榜

### 3.1 接口说明

按班级返回指定时间段内的总分与流动红旗数量。返回顺序与请求中 `dingdingClassIds` 去重后的顺序一致。

### 3.2 请求地址

```text
POST ${开放平台网关地址}/evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listClassCompare
```

### 3.3 请求参数

| 字段 | 类型 | 必填 | 说明 | 示例 |
| --- | --- | --- | --- | --- |
| tenantId | long | 是 | 租户 ID，服务端按该租户查询数据 | 7230234982111 |
| dingdingClassIds | string[] | 是 | 钉钉班级 ID 列表，去重后最多 10 个 | ["7487096831865200672"] |
| startTime | string | 是 | 开始时间（含），支持 `yyyy-MM-dd HH:mm:ss` 或 `yyyy-MM-dd` | "2026-09-01 00:00:00" |
| endTime | string | 是 | 结束时间（含），支持 `yyyy-MM-dd HH:mm:ss` 或 `yyyy-MM-dd` | "2026-10-19 23:59:59" |

请求示例：

```json
{
  "tenantId": 7341773060719525888,
  "dingdingClassIds": [
    "1013172292"
  ],
  "startTime": "2026-10-01 00:00:00",
  "endTime": "2026-10-12 23:59:59"
}
```

### 3.4 响应参数

`data` 字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| startTime | string | 回显开始时间，格式 `yyyy-MM-dd HH:mm:ss` |
| endTime | string | 回显结束时间，格式 `yyyy-MM-dd HH:mm:ss` |
| classList | array | 班级列表，顺序与请求（去重后）一致 |

`data.classList[]` 字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| dingdingClassId | string | 钉钉班级 ID |
| classId | string | SaaS 班级 ID |
| className | string | 班级名称 |
| campusId | string | 校区 ID |
| campusSectionId | string | 学段 ID |
| campusSectionCode | string | 学段编码 |
| schoolYear | string | 学年，例如 `2026-2027`；无法推导时可能为空 |
| initScore | integer | 校区初始分，校区未配置时为 0 |
| dimScore | number | 维度分合计，可为负数，保留 2 位小数 |
| totalScore | number | 总分 = initScore + dimScore，保留 2 位小数 |
| redFlagCount | integer | 时间段内获得的流动红旗数量，没有时为 0 |

响应示例：

```json
{
  "success": true,
  "code": "0",
  "message": "操作成功",
  "data": {
    "startTime": "2026-09-01 00:00:00",
    "endTime": "2026-10-19 23:59:59",
    "classList": [
      {
        "dingdingClassId": "1013172292",
        "classId": "7350109014820732928",
        "className": "八年级1班",
        "campusId": "7341884825357561856",
        "campusSectionId": "7341884876230930432",
        "campusSectionCode": "3",
        "schoolYear": "2026-2027",
        "initScore": 0,
        "dimScore": -5.00,
        "totalScore": -5.00,
        "redFlagCount": 0
      }
    ]
  }
}
```

### 3.5 计算规则

```text
dimScore     = 指定时间段内该班级所有检查记录的分数合计
               （只统计当前校区的默认检查维度，已撤回记录不计入）
initScore    = 班级所属校区的初始分（校区未配置时为 0）
totalScore   = initScore + dimScore
redFlagCount = 指定时间段内该班级获得流动红旗的次数
```

说明：

1. 没有检查记录的班级也会返回，此时 `dimScore = 0.00`、`totalScore = initScore`。
2. `dimScore` 可能出现负数（扣分大于加分）。
3. `redFlagCount` 按流动红旗颁发时间统计。

---

## 4. 接口二：班级加减分明细（分页）

### 4.1 接口说明

按时间段分页返回多个班级的加减分明细。多个班级是**一次全局分页**，不是按班级分别分页；每条记录通过 `classId` 区分班级。

### 4.2 请求地址

```text
POST ${开放平台网关地址}/evaluate-gateway/evaluate-core/hailiangOpen/cqjy/pageClassScoreDetail
```

### 4.3 请求参数

| 字段 | 类型 | 必填 | 默认值 | 说明 | 示例 |
| --- | --- | --- | --- | --- | --- |
| tenantId | long | 是 | - | 租户 ID，服务端按该租户查询数据 | 7230234982111 |
| dingdingClassIds | string[] | 是 | - | 钉钉班级 ID 列表，去重后最多 10 个 | ["7487096831865200672"] |
| startTime | string | 是 | - | 开始时间（含） | "2026-09-01 00:00:00" |
| endTime | string | 是 | - | 结束时间（含） | "2026-10-19 23:59:59" |
| pageNum | integer | 否 | 1 | 页码，最小 1 | 1 |
| pageSize | integer | 否 | 100 | 每页条数，最大 500；超过 500 按 500 处理 | 100 |

请求示例：

```json
{
  "tenantId": 7341773060719525888,
  "dingdingClassIds": [
    "1013172292"
  ],
  "startTime": "2026-10-01 00:00:00",
  "endTime": "2026-10-20 23:59:59",
  "pageNum": 1,
  "pageSize": 100
}
```

### 4.4 响应参数

`data` 字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| total | integer | 总条数 |
| pageNum | integer | 当前页码 |
| pageSize | integer | 每页条数 |
| list | array | 明细列表 |

`data.list[]` 字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| dingdingClassId | string | 钉钉班级 ID |
| classId | string | SaaS 班级 ID |
| className | string | 班级名称（记录生成时的快照） |
| checkDate | string | 发生时间，格式 `yyyy-MM-dd HH:mm:ss` |
| dimName | string | 检查维度名称 |
| itemName | string | 检查项名称 |
| optionName | string | 扣加分项名称；多选项用“、”拼接；没有内容时为空字符串 |
| score | number | 分值，带符号，保留 2 位小数；正数为加分，负数为减分 |
| scoreType | integer | 加减分类型：`1` 加分，`2` 减分；`score = 0` 时按 `1` 返回 |

响应示例：

```json
{
    "success": true,
    "message": "操作成功",
    "code": "0",
    "data": {
        "total": 7,
        "pageNum": 1,
        "pageSize": 100,
        "list": [
            {
                "dingdingClassId": "1013172292",
                "classId": "7350109014820732928",
                "className": "八年级1班",
                "checkDate": "2026-10-20 15:06:00",
                "dimName": "纪律",
                "itemName": "班级纪律检查项",
                "optionName": "凌辱",
                "score": -5.00,
                "scoreType": 2
            },
            {
                "dingdingClassId": "1013172292",
                "classId": "7350109014820732928",
                "className": "八年级1班",
                "checkDate": "2026-10-20 15:06:00",
                "dimName": "纪律",
                "itemName": "班级纪律检查项",
                "optionName": "骂人",
                "score": -100.00,
                "scoreType": 2
            },
            {
                "dingdingClassId": "1013172292",
                "classId": "7350109014820732928",
                "className": "八年级1班",
                "checkDate": "2026-10-20 15:03:00",
                "dimName": "卫生",
                "itemName": "卫生表现",
                "optionName": "选项2",
                "score": 2.00,
                "scoreType": 1
            },
            {
                "dingdingClassId": "1013172292",
                "classId": "7350109014820732928",
                "className": "八年级1班",
                "checkDate": "2026-10-20 15:03:00",
                "dimName": "卫生",
                "itemName": "卫生表现",
                "optionName": "选项1",
                "score": 3.00,
                "scoreType": 1
            },
            {
                "dingdingClassId": "1013172292",
                "classId": "7350109014820732928",
                "className": "八年级1班",
                "checkDate": "2026-10-19 15:03:00",
                "dimName": "卫生",
                "itemName": "卫生表现",
                "optionName": "选项3",
                "score": 1.00,
                "scoreType": 1
            },
            {
                "dingdingClassId": "1013172292",
                "classId": "7350109014820732928",
                "className": "八年级1班",
                "checkDate": "2026-10-18 15:10:00",
                "dimName": "纪律",
                "itemName": "班级纪律检查项",
                "optionName": "欺诈",
                "score": -9.00,
                "scoreType": 2
            },
            {
                "dingdingClassId": "1013172292",
                "classId": "7350109014820732928",
                "className": "八年级1班",
                "checkDate": "2026-10-12 15:10:00",
                "dimName": "纪律",
                "itemName": "班级纪律检查项",
                "optionName": "凌辱",
                "score": -5.00,
                "scoreType": 2
            }
        ]
    }
}
```

### 4.5 排序与分页说明

1. 排序固定为 `checkDate` 倒序；同一时间按记录 ID 倒序，保证翻页稳定、不重复。
2. `total` 是本次查询条件下所有班级的明细总条数。
3. 已撤回的检查记录不会返回。
4. 明细中的 `score` 可按班级汇总后与接口一的 `dimScore` 核对；若校区存在非默认检查维度，明细合计会大于 `dimScore`（`dimScore` 只统计默认维度）。

---

## 5. 错误码与错误消息

接口失败时 `success = false`，`data = null`，具体原因见 `message`。

| 场景 | message | code |
| --- | --- | --- |
| 租户 ID 未传 | 租户id不能为空 | 00500017 |
| 班级 ID 集合为空 | 班级id集合不能为空 | 00500017 |
| 开始/结束时间未传 | 开始时间不能为空 / 结束时间不能为空 | 00500017 |
| 时间格式错误 | 时间格式错误，应为 yyyy-MM-dd HH:mm:ss | 00500900 |
| 开始时间晚于结束时间 | 开始时间不能晚于结束时间 | 00500900 |
| 班级数量超过限制 | 班级id不能超过10个 | 00500900 |
| 时间跨度超过半年 | 查询时间范围不能超过半年 | 00500900 |
| 班级或租户无法识别 | 未查询到租户或班级 | 00500900 |
| 跨学校 | 所选班级不属于同一学校 | 00500900 |
| 跨学年 | 所选班级的查询时间不在同一学年内 | 00500900 |
| 校区未配置检查维度 | 当前校区没有检查维度，请检查 | 00500900 |
| 下游服务异常 | 远程调用失败，请稍后重试 | 00500900 |

错误响应示例：

```json
{
  "success": false,
  "code": "00500900",
  "message": "查询时间范围不能超过半年",
  "data": null
}
```

---

## 6. 调用示例

### 6.1 班级排行榜

```bash
curl -X POST '${开放平台网关地址}/evaluate-core/hailiangOpen/cqjy/listClassCompare' \
  -H 'Content-Type: application/json' \
  -d '{
    "tenantId": 7230234982111,
    "dingdingClassIds": ["7487096831865200672", "7487096831865200673"],
    "startTime": "2026-09-01 00:00:00",
    "endTime": "2026-10-19 23:59:59"
  }'
```

### 6.2 班级加减分明细

```bash
curl -X POST '${开放平台网关地址}/evaluate-core/hailiangOpen/cqjy/pageClassScoreDetail' \
  -H 'Content-Type: application/json' \
  -d '{
    "tenantId": 7230234982111,
    "dingdingClassIds": ["7487096831865200672", "7487096831865200673"],
    "startTime": "2026-09-01 00:00:00",
    "endTime": "2026-10-19 23:59:59",
    "pageNum": 1,
    "pageSize": 100
  }'
```

---

## 7. 对接注意事项

1. **ID 精度**：返回的所有 ID 都是字符串，请勿自行转换成整型，避免雪花 ID 精度丢失。
2. **时间范围**：先按页面/业务需要拆分到半年以内，再发起请求；跨学年会被拒绝。
3. **班级数量**：如果超过 10 个班级，请拆成多次请求。
4. **空数据**：排行榜接口会返回所有请求班级（没有记录时 `dimScore=0`）；明细分页接口没有数据时 `total=0`、`list=[]`。
5. **分页稳定性**：翻页期间数据可能新增，排序为“发生时间倒序 + ID 倒序”，建议按 `total` 和返回条数判断是否继续翻页。
6. **失败重试**：`00500900` 中的业务校验错误（如时间超半年、班级不存在）不建议重试；`远程调用失败，请稍后重试` 可做有限次重试。
7. **租户**：`tenantId` 必传，且应与所传钉钉班级所属租户一致，否则会返回“未查询到租户或班级”。

---

## 8. 版本记录

| 版本 | 日期 | 说明 |
| --- | --- | --- |
| v1.0 | 2026-10-22 | 首个版本：班级排行榜、班级加减分明细 |
