# AI Engineering Dashboard (POC)

> **面向管理层的 AI 效能可视化平台** — 以 DORA 指标、PR 效率、GitHub Copilot 使用三大维度，展示 AI 对工程效率的提升。

![Dashboard Preview](https://img.shields.io/badge/Next.js-15.5-black?logo=next.js) ![React](https://img.shields.io/badge/React-19-blue?logo=react) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript) ![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38bdf8?logo=tailwindcss)

---

## 📋 目录

- [功能特性](#功能特性)
- [技术栈](#技术栈)
- [快速开始](#快速开始)
- [配置说明](#配置说明)
- [数据源切换](#数据源切换)
- [打包部署](#打包部署)
- [项目结构](#项目结构)
- [API 文档](#api-文档)

---

## ✨ 功能特性

### 🎯 执行概览页（单页 KPI）

- **6 大核心指标卡片**（环形进度 + 自适应字体 + 趋势 Sparkline）
  - **Lead Time to Merge** — PR 创建到合并的中位数时间（DORA）
  - **PR Aging** — PR 平均存活天数
  - **Deployment Frequency** — 周合并频次（POC 以合并近似部署）
  - **PR Merge Rate** — 合并率（稳定性近似）
  - **Copilot Accept Rate** — AI 代码接受率
  - **Velocity** — Sprint 完成故事点

- **4 大趋势图**（2×2 网格，自适应高度）
  - Merge Frequency & Lead Time（双轴组合图 + Brush 缩放）
  - Sprint Velocity（堆叠柱状图 + Target 参考线）
  - Copilot Acceptance Rate（面积图 + 平均线）
  - PR Aging Distribution（时间桶柱状图）

- **智能筛选器**
  - 时间范围：4/8/12 周 / 6 个月
  - 仓库筛选：支持多仓库联动
  - 实时 KPI 重算

- **自动刷新**
  - 60 秒倒计时环形进度条
  - 手动刷新 + 全屏模式

### 🔍 下钻分析页（详细图表）

#### A. PR 效率
- PR Aging 分布（时间桶）
- Review Rounds by Repo（堆叠柱状图）
- Comment Density（气泡散点图）

#### B. AI 使用（GitHub Copilot）
- 日接受率趋势（面积图 + 参考线）
- 活跃用户（柱状图）
- 语言分布（组合图：建议/接受行数 + 接受率）
- 编辑器分布（组合图：用户数/行数 + 接受率）

#### C. 需求交付
- Sprint Velocity（堆叠柱状图）
- PRs by Author（横向柱状图 Top 8）
- Recent PRs 明细表（20 行）

### 🎨 设计亮点

- **企业级图表标题**：彩色左边框 + 分类徽章 + 负字间距
- **自适应字体**：KPI 数值根据长度动态缩放（≤3 字符 40px → >7 字符 22px）
- **配色系统**：GitHub/DORA 橙绿系 + Copilot 蓝色系 + Sprint 紫色
- **Fluent Design**：微软风格阴影 + 卡片悬停动画
- **响应式布局**：支持大屏展示（最大宽度 1920px）

---

## 🛠 技术栈

| 类别 | 技术 | 版本 |
|------|------|------|
| **框架** | Next.js (App Router) | 15.5.12 |
| **UI 库** | React | 19.0.0 |
| **语言** | TypeScript | 5.x |
| **样式** | TailwindCSS | 3.4.17 |
| **图表** | Recharts | 2.15.0 |
| **图标** | Lucide React | ^0.468.0 |
| **数据源** | GitHub REST API + Azure DevOps API | - |

---

## 🚀 快速开始

### 前置要求

- Node.js >= 18.x
- npm >= 9.x

### 安装依赖

```bash
cd dashbord
npm install
```

### 启动开发服务器

```bash
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000)

**默认模式**：Mock 数据（无需任何配置）

---

## ⚙️ 配置说明

所有配置统一在 `.env.local` 文件中管理（已预留模板）。

### 配置文件结构

```env
# ╔══════════════════════════════════════════════════════════════════╗
# ║  Dashboard 数据源配置中心                                       ║
# ║  切换真实数据：取消对应注释 → 重启 dev server (npm run dev)       ║
# ║  切换 Mock：注释掉 GITHUB_TOKEN → 重启 dev server               ║
# ╚══════════════════════════════════════════════════════════════════╝

# ── 1. GitHub（核心：取消以下注释即切换真实数据） ──
# GITHUB_TOKEN=github_pat_xxxxx
# GITHUB_OWNER=your-org-or-user

# ── 2. GitHub 仓库列表（逗号分隔，支持多仓库） ──
# GITHUB_REPOS=repo-a,repo-b,repo-c

# ── 3. GitHub Copilot Metrics（需要企业版） ──
# GITHUB_ENTERPRISE=your-enterprise-slug

# ── 4. Azure DevOps（Story Points / Sprint Velocity） ──
# ADO_ORG=your-ado-org
# ADO_PROJECT=your-ado-project
# ADO_PAT=your-ado-pat
```

### 环境变量说明

| 变量 | 必填 | 说明 |
|------|------|------|
| `GITHUB_TOKEN` | ✅ | GitHub PAT（repo 读权限；Copilot Metrics 需企业角色） |
| `GITHUB_OWNER` | ✅ | GitHub 组织或用户名 |
| `GITHUB_REPOS` | ✅ | 仓库列表（逗号分隔，如 `repo-a,repo-b`） |
| `GITHUB_ENTERPRISE` | ❌ | 企业 slug（Copilot Metrics API，个人账号留空） |
| `ADO_ORG` | ❌ | Azure DevOps 组织名 |
| `ADO_PROJECT` | ❌ | Azure DevOps 项目名 |
| `ADO_PAT` | ❌ | Azure DevOps PAT（Work Item Tracking 读权限） |

---

## 🔄 数据源切换

### 场景 A：使用 Mock 数据（默认）

**无需任何配置**，直接 `npm run dev` 即可。

### 场景 B：切换到 GitHub 真实数据

1. 打开 `.env.local`
2. 取消以下 3 行注释：
   ```env
   GITHUB_TOKEN=github_pat_xxxxx
   GITHUB_OWNER=your-org
   GITHUB_REPOS=your-repo
   ```
3. 重启 dev server：
   ```bash
   npm run dev
   ```

**效果**：Lead Time / PR Aging / Deploy Freq / Merge Rate / Review Rounds 全部从 GitHub 真实数据计算。

### 场景 C：多仓库支持

```env
GITHUB_REPOS=frontend-app,backend-api,infra-config
```

所有仓库的 PR 自动合并，筛选器中出现各仓库名称。

### 场景 D：启用 Copilot Metrics（企业版）

```env
GITHUB_ENTERPRISE=your-enterprise-slug
```

**前提**：
- 企业管理员已开启 **"Copilot usage metrics"** 策略
- Token 持有人具有 **"查看 Copilot 度量"** 角色

**效果**：自动拉取日趋势 + 语言分布 + 编辑器分布。

### 场景 E：启用 Azure DevOps（Sprint Velocity）

```env
ADO_ORG=your-ado-org
ADO_PROJECT=your-ado-project
ADO_PAT=your-ado-pat
```

**前提**：PAT 需 Work Item Tracking 读权限。

**效果**：Velocity 卡片显示真实 Sprint 完成故事点。

### 数据源降级策略

各数据源互不影响，缺失时自动降级：

- 无 `GITHUB_TOKEN` → 全部 Mock 数据
- 无 `GITHUB_ENTERPRISE` → Copilot 图表显示空
- 无 `ADO_*` → Velocity 显示空

---

## 📦 打包部署

### 生产构建

```bash
npm run build
```

构建产物位于 `.next` 目录。

### 启动生产服务器

```bash
npm start
```

### 部署到 Vercel（推荐）

1. 推送代码到 GitHub
2. 在 Vercel 导入项目
3. 在 Vercel 项目设置 → Environment Variables 中配置：
   - `GITHUB_TOKEN`
   - `GITHUB_OWNER`
   - `GITHUB_REPOS`
   - （可选）`GITHUB_ENTERPRISE`
   - （可选）`ADO_ORG` / `ADO_PROJECT` / `ADO_PAT`
4. 部署

### 部署到其他平台

支持任何 Node.js 托管平台（AWS / Azure / 自建服务器）：

```bash
npm run build
npm start
```

确保环境变量已配置。

---

## 📂 项目结构

```
dashbord/
├── src/
│   ├── app/                      # Next.js App Router
│   │   ├── page.tsx              # 主页（执行概览）
│   │   ├── drilldown/page.tsx    # 下钻分析页
│   │   ├── api/dashboard/route.ts # 数据聚合 API
│   │   ├── layout.tsx            # 根布局
│   │   └── globals.css           # 全局样式
│   ├── components/               # React 组件
│   │   ├── charts.tsx            # 所有图表组件
│   │   ├── dashboard-nav.tsx     # 导航栏
│   │   ├── health-banner.tsx     # 健康状态横幅
│   │   └── ui/                   # 基础 UI 组件
│   └── lib/                      # 工具库
│       ├── types.ts              # TypeScript 类型定义
│       ├── github.ts             # GitHub API 封装
│       ├── ado.ts                # Azure DevOps API 封装
│       ├── mock-data.ts          # Mock 数据生成
│       └── utils.ts              # 工具函数
├── public/                       # 静态资源
├── .env.local                    # 环境变量配置（需手动创建）
├── package.json                  # 依赖配置
├── tailwind.config.ts            # TailwindCSS 配置
├── tsconfig.json                 # TypeScript 配置
└── next.config.ts                # Next.js 配置
```

---

## 🔌 API 文档

### 数据聚合端点

**`GET /api/dashboard`**

返回完整的 Dashboard 数据（KPI + 趋势 + PR 列表 + Copilot 数据 + Sprint 数据）。

#### 响应示例

```json
{
  "kpi": {
    "lead_time_h": 18.5,
    "pr_aging_days": 3.2,
    "deploy_freq_week": 8.5,
    "merge_rate": 0.87,
    "copilot_accept_rate": 0.35,
    "velocity_sp": 42,
    "comments_per_pr": 5.3,
    "active_copilot_users": 12,
    "total_prs": 120,
    "total_merged": 104
  },
  "weekly_trends": [...],
  "prs": [...],
  "copilot_daily": [...],
  "stories": [...],
  "sprints": [...],
  "copilot_languages": [...],
  "copilot_editors": [...]
}
```

### 数据源 API

#### GitHub REST API

- **PRs**: `GET /repos/{owner}/{repo}/pulls?state=all`
- **Reviews**: `GET /repos/{owner}/{repo}/pulls/{number}/reviews`
- **Issue Comments**: `GET /repos/{owner}/{repo}/issues/{number}/comments`

#### GitHub Copilot Metrics API

- **Enterprise Metrics**: `GET /enterprises/{enterprise}/copilot/metrics`

#### Azure DevOps API

- **WIQL Query**: `POST /{org}/{project}/_apis/wit/wiql`
- **Work Items Batch**: `POST /{org}/{project}/_apis/wit/workitemsbatch`

---

## 📊 DORA 指标说明

本 POC 采用以下近似方式（生产环境需接入 CD 日志）：

| DORA 指标 | POC 实现 | 生产建议 |
|-----------|---------|---------|
| **Lead Time for Changes** | PR 创建 → 合并时间 | 提交 → 生产部署时间 |
| **Deployment Frequency** | 周合并频次 | 实际生产部署频次 |
| **Change Failure Rate** | 未实现（下一阶段） | 失败部署 / 总部署 |
| **MTTR** | 未实现（下一阶段） | 事故恢复时间 |

---

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

---

## 📄 许可证

MIT License

---

## 📞 联系方式

如有问题，请联系项目维护者。

---

**Built with ❤️ using Next.js + React + TypeScript + TailwindCSS**
