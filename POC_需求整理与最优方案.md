# AI 工程效率 POC 仪表板 — 需求整理与最优实现方案

---

## 一、核心需求归纳

### 1.1 POC 目标
用**真实数据**向管理层展示 AI（GitHub Copilot）对工程效率的提升，输出一份 **2 页 Power BI 报表**（执行概览 + 下钻页）。

### 1.2 三大度量维度

| 维度 | 核心指标 | 数据源 |
|------|----------|--------|
| **DORA / 交付效率** | Lead Time to Merge、Deployment Frequency、PR Merge Rate（近似 Change Failure Rate） | GitHub REST API（PRs） |
| **PR / 评审效率** | PR Aging、Review Rounds、Comments per PR | GitHub REST API（Reviews、Comments） |
| **AI 使用** | Copilot 接受率、活跃用户数、按语言/编辑器分布 | GitHub Copilot Metrics API |
| （附加）需求交付 | Velocity（完成故事点）、Sprint 进度 | Azure DevOps Boards |
| （可选）覆盖率 | Line/Branch Coverage | CI 产物（Cobertura/JaCoCo XML） |

### 1.3 POC 假设与边界
- **"合并 ≈ 部署"**：POC 阶段用 PR 合并近似生产部署，后续接入 CD Pipeline 后还原完整 DORA
- **Copilot Metrics API 仅返回最近 28 天**数据，且需企业/组织层启用策略
- 样本范围：**1–3 个仓库 + 最近 2–3 个 Sprint**

---

## 二、数据源与 API 清单

| # | 数据 | API 端点 / 方式 | 认证 | 备注 |
|---|------|----------------|------|------|
| 1 | PR 列表 | `GET /repos/{owner}/{repo}/pulls?state=all` | GH_TOKEN (PAT) | 需分页（Link header） |
| 2 | Review 记录 | `GET /repos/{owner}/{repo}/pulls/{number}/reviews` | 同上 | 逐 PR 调用 |
| 3 | 逐行评论 | `GET /repos/{owner}/{repo}/pulls/{number}/comments` | 同上 | review comments |
| 4 | 会话评论 | `GET /repos/{owner}/{repo}/issues/{number}/comments` | 同上 | issue comments（PR 也是 Issue） |
| 5 | Copilot 度量 | `GET /orgs/{org}/copilot/metrics` 或企业级端点 | GH_TOKEN + Copilot 策略 | 最近 28 天，每日粒度 |
| 6 | ADO Work Items | `POST /_apis/wit/wiql` + `POST /_apis/wit/workitemsbatch` | ADO_PAT (Basic Auth) | WIQL 查询 + 批量字段拉取 |

---

## 三、方案对比与推荐

### 方案 A：纯 Power Query（M 脚本）直连 API ⭐ 推荐

> **原始需求文档中已给出的方案**

| 优点 | 缺点 |
|------|------|
| 零中间件，Power BI Desktop 即可完成全部工作 | GitHub API 限速（5000 req/h），多仓库 + 逐 PR Review/Comment 调用量大 |
| 参数化 + 分页函数可复用 | M 脚本调试体验一般 |
| 发布到 Power BI Service 后可排程刷新 | 需手写分页逻辑（Link header 解析） |

### 方案 B：中间层 ETL（Python/Node → DB → Power BI）

| 优点 | 缺点 |
|------|------|
| 可做增量拉取、缓存、重试 | 需额外运维一套 ETL + 数据库 |
| 解耦 API 限速问题 | POC 阶段过重 |

### 方案 C：混合方案（Copilot 用官方模板 + 其余用 M 脚本）⭐⭐ **最优推荐**

| 优点 | 缺点 |
|------|------|
| Copilot 维度直接用 GitHub 官方 Power BI 模板，**零开发** | 需合并两份 .pbix 到同一报表 |
| DORA/PR 维度用简化版 M 脚本（只拉 PR 列表 + 聚合，不逐条拉 Review） | 首次整合需少量手工 |
| ADO 维度用 **OData 直连**（Azure DevOps Analytics），**无需写 M 脚本** | — |

---

## 四、最优最简方案详细实施路径（推荐方案 C）

### 第 1 步：Copilot 使用维度 — 直接用官方模板（0 代码）

**GitHub 官方已提供完整的 Power BI 模板**，包含：
- IDE 代码补全（按语言/编辑器）
- IDE Chat 使用
- Web Chat 使用
- PR 摘要
- 用户活跃/参与度汇总
- **KPI 节省成本估算页**

**操作步骤：**
1. 从 [AppSource 安装 GitHub Copilot Metrics App](https://appsource.microsoft.com/en-us/product/power-bi/github.github-copilot-metrics)
   - 或从 [GitHub 仓库](https://github.com/github-copilot-resources/copilot-metrics-viewer-power-bi) 下载 `.pbix`
2. 打开 → Transform Data → 修改 `source` 查询的前两行：

```powerquery
let
    url = "https://api.github.com/orgs/<YOUR-ORG>/copilot/metrics",
    headers = [
        #"Accept" = "application/vnd.github+json",
        #"Authorization" = "Bearer <YOUR-TOKEN>",
        #"X-GitHub-Api-Version" = "2022-11-28"
    ],
    Source = Json.Document(Web.Contents(url, [Headers=headers])),
```

3. 认证选 `Anonymous`（因为 token 已在 header 中）→ Close & Apply → Refresh
4. 即可看到完整的 Copilot 使用仪表板

> **优势**：GitHub 官方维护，含 KPI 节省计算、按团队/语言/编辑器下钻，无需自己写任何 DAX/M。

---

### 第 2 步：DORA + PR 效率维度 — 简化版 M 脚本

**关键简化：不逐 PR 调用 Review/Comment API，改用 PR 列表字段直接计算**

只需 **1 个查询**即可覆盖 DORA + PR 效率的 80% 指标：

```powerquery
// ==== 参数（建议用 Power BI 参数管理） ====
// pGithubOwner, pGithubRepo, pGithubToken

// ==== PR 列表（含合并时间） ====
let
    baseUrl = "https://api.github.com/repos/" & pGithubOwner & "/" & pGithubRepo
                & "/pulls?state=all&per_page=100&sort=created&direction=desc",
    // 复用分页函数（见原始需求中的 Helper）
    AllPRs = fnGitHubGetPaginated(baseUrl),
    Keep = Table.SelectColumns(AllPRs, {
        "number","state","title","user","created_at","updated_at",
        "closed_at","merged_at","review_comments","comments"
    }),
    // ↑ 关键：pulls 端点的响应已包含 review_comments 计数和 comments 计数
    //   无需再逐条调用 /reviews 或 /comments 端点！
    ExpandUser = Table.ExpandRecordColumn(Keep, "user", {"login"}, {"author"}),
    Typed = Table.TransformColumnTypes(ExpandUser, {
        {"created_at", type datetime},
        {"merged_at", type datetime},
        {"closed_at", type datetime},
        {"review_comments", Int64.Type},
        {"comments", Int64.Type}
    }),
    AddRepo = Table.AddColumn(Typed, "repo", each pGithubRepo)
in
    AddRepo
```

**为什么这样更简单？**
- GitHub `/pulls` 端点每条 PR 已返回 `review_comments`（逐行评论数）和 `comments`（会话评论数），**不需要逐 PR 再调 2 个端点**
- 原始方案需要 `N × 3` 次 API 调用（N 条 PR × Reviews + ReviewComments + IssueComments），简化后只需 `⌈N/100⌉` 次（分页拉 PR 列表）
- **API 调用量减少 99%+**，完全避免限速问题

**对应 DAX 指标（简化版）：**

```dax
// Lead Time to Merge（小时，中位数）
Lead Time to Merge (h) =
MEDIANX(
    FILTER(PRs, NOT(ISBLANK(PRs[merged_at]))),
    DATEDIFF(PRs[created_at], PRs[merged_at], MINUTE) / 60.0
)

// Deployment Frequency（每周合并数）
Deployment Freq (per week) =
DIVIDE(
    CALCULATE(DISTINCTCOUNT(PRs[number]), NOT(ISBLANK(PRs[merged_at]))),
    DISTINCTCOUNT('Calendar'[ISOWeek])
)

// PR Aging（天）
PR Aging (days) =
AVERAGEX(
    FILTER(PRs, NOT(ISBLANK(PRs[created_at]))),
    DATEDIFF(PRs[created_at], COALESCE(PRs[merged_at], PRs[closed_at], NOW()), DAY)
)

// Comments per PR（直接用 PR 列表自带字段）
Comments per PR =
AVERAGEX(PRs, PRs[review_comments] + PRs[comments])

// PR Merge Rate
PR Merge Rate (%) =
DIVIDE(
    CALCULATE(DISTINCTCOUNT(PRs[number]), NOT(ISBLANK(PRs[merged_at]))),
    DISTINCTCOUNT(PRs[number])
)
```

> 如确需 Review Rounds（CHANGES_REQUESTED→APPROVED 轮次），再单独加 Reviews 查询，但对 **POC 演示不是必须的**。

---

### 第 3 步：需求交付维度 — Azure DevOps OData 直连（0 M 脚本）

**Azure DevOps 提供原生 OData Analytics 端点**，Power BI 可直连，无需写 WIQL/REST：

1. Power BI Desktop → Get Data → **OData Feed**
2. URL 输入：

```
https://analytics.dev.azure.com/{org}/{project}/_odata/v3.0/WorkItems?
  $filter=WorkItemType eq 'User Story'
    and StateCategory ne 'Removed'
    and ChangedDate gt {90天前日期}Z
  &$select=WorkItemId,Title,State,StoryPoints,IterationPath,ChangedDate
  &$orderby=ChangedDate desc
```

3. 认证选 **Organizational account**（AAD）或 Basic Auth（PAT）
4. 即得到结构化表，直接建模

**DAX：**
```dax
Velocity (SP) =
CALCULATE(SUM(Stories[StoryPoints]), Stories[State] IN {"Closed","Done","Resolved"})
```

> **优势**：OData 直连比 WIQL + REST 两步走更简单，且 Power BI Service 支持自动刷新无需网关配置。

---

### 第 4 步：数据模型（极简版）

```
Calendar (日期维度)
  ├── 1:N → PRs（按 merged_at/created_at 日期关联）
  ├── 1:N → CopilotMetrics（按 date 关联）
  └── 1:N → Stories（按 ChangedDate 关联）

PRs 表内已含 review_comments / comments 字段，无需单独 Comments 表
```

**Calendar 表 DAX：**
```dax
Calendar = ADDCOLUMNS(
    CALENDARAUTO(),
    "Year", YEAR([Date]),
    "Month", FORMAT([Date], "YYYY-MM"),
    "ISOWeek", WEEKNUM([Date], 21),
    "WeekStart", [Date] - WEEKDAY([Date], 2) + 1
)
```

---

### 第 5 步：报表布局

#### Page 1 — 执行概览（管理层 KPI）
| 区域 | 内容 |
|------|------|
| 顶部 KPI 卡片 | Lead Time ∣ Deploy Freq ∣ PR Merge Rate ∣ Copilot 接受率 ∣ Velocity |
| 中部趋势图 | 合并频次 + Lead Time 周趋势（双轴折线） |
| 底部切片器 | 时间范围、仓库、Sprint |

#### Page 2 — 下钻（工程 + AI）
| 区域 | 内容 |
|------|------|
| 左列 | PR Aging 分布柱状图、Comments/PR 散点图 |
| 中列 | Copilot 接受率日趋势、按语言/编辑器饼图（来自官方模板数据） |
| 右列 | Sprint Velocity 堆叠柱状图 |

---

## 五、实施清单与工作量估算

| # | 任务 | 方式 | 预估工时 |
|---|------|------|----------|
| 1 | 准备 GH_TOKEN + ADO_PAT + 启用 Copilot Metrics 策略 | 手工配置 | 0.5h |
| 2 | 下载 Copilot 官方 .pbix 模板并配置 token | 下载 + 改 2 行 | 0.5h |
| 3 | 新建 .pbix，写分页函数 + PR 查询（1 个 M 查询） | 粘贴 M 代码 | 1h |
| 4 | 配置 ADO OData 直连 | Power BI GUI | 0.5h |
| 5 | 建 Calendar 表 + 设置关系 | DAX + GUI | 0.5h |
| 6 | 写 5–6 个 DAX 度量 | 粘贴 DAX | 1h |
| 7 | 搭建 2 页报表布局 | 拖拽可视化 | 2h |
| 8 | 合并 Copilot 模板数据到主报表（或保持双报表） | 复制查询/页 | 1h |
| **合计** | | | **~7h（1 天）** |

---

## 六、与原始方案的对比

| 对比项 | 原始方案 | 推荐简化方案 |
|--------|---------|-------------|
| Copilot 维度 | 自写 M 脚本调 API | **直接用 GitHub 官方 .pbix 模板** |
| PR Review/Comment | 逐 PR 调 3 个端点（N×3 次 API） | **用 PR 列表自带计数字段（1 次分页调用）** |
| ADO 数据 | WIQL + REST 两步 M 脚本 | **OData 直连（GUI 配置）** |
| 数据模型 | 5 张表 + 多关系 | **3 张表 + Calendar** |
| API 调用量 | 数百次 | **<10 次** |
| 预计工时 | 2–3 天 | **~1 天** |

---

## 七、后续演进方向（POC 之后）

1. **接入真实部署数据**：用 GitHub Actions / Azure Pipelines 的部署事件替代"合并≈部署"
2. **Change Failure Rate**：接入事故管理系统（PagerDuty/ServiceNow）计算生产故障率
3. **MTTR**：用事故恢复时间替代当前空缺
4. **增量 ETL**：当数据量增大后，考虑方案 B（Python ETL → DB → Power BI）
5. **Copilot 数据持久化**：API 仅 28 天，需定期导出到存储以保留历史趋势
6. **覆盖率**：解析 CI 产物的 Cobertura/JaCoCo XML，追踪测试覆盖率趋势
