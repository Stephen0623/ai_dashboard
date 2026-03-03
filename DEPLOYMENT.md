# 打包部署指南

## 📦 打包关键文件清单

### 必须包含的文件/目录

```
dashbord/
├── src/                          ✅ 必须（完整源代码）
│   ├── app/
│   ├── components/
│   └── lib/
├── public/                       ✅ 必须（静态资源，如有）
├── package.json                  ✅ 必须（依赖定义）
├── package-lock.json             ✅ 必须（锁定依赖版本）
├── next.config.ts                ✅ 必须（Next.js 配置）
├── tsconfig.json                 ✅ 必须（TypeScript 配置）
├── tailwind.config.ts            ✅ 必须（TailwindCSS 配置）
├── postcss.config.mjs            ✅ 必须（PostCSS 配置）
├── .env.local.example            ⚠️ 建议（环境变量模板，不含真实凭据）
├── README.md                     ⚠️ 建议（项目文档）
└── DEPLOYMENT.md                 ⚠️ 建议（本文件）
```

### 不要包含的文件/目录

```
❌ node_modules/          # 依赖包（目标环境重新安装）
❌ .next/                 # 构建产物（目标环境重新构建）
❌ .env.local             # 真实凭据（安全风险！）
❌ .git/                  # Git 历史（可选，看部署方式）
❌ *.log                  # 日志文件
❌ .DS_Store              # macOS 系统文件
❌ Thumbs.db              # Windows 系统文件
```

---

## 🎯 打包方式

### 方式 A：源码打包（推荐用于内部部署）

**适用场景**：自建服务器、Docker 容器、内网部署

**打包命令**：

```bash
# 1. 清理不必要的文件
rm -rf node_modules .next .env.local

# 2. 创建 .env.local.example 模板
cat > .env.local.example << 'EOF'
# ╔══════════════════════════════════════════════════════════════════╗
# ║  Dashboard 数据源配置中心                                       ║
# ║  使用说明：复制本文件为 .env.local，填入真实凭据后重启服务        ║
# ╚══════════════════════════════════════════════════════════════════╝

# ── 1. GitHub ──
GITHUB_TOKEN=your_github_token_here
GITHUB_OWNER=your_org_or_user
GITHUB_REPOS=repo-a,repo-b

# ── 2. GitHub Copilot（企业版可选） ──
# GITHUB_ENTERPRISE=your-enterprise-slug

# ── 3. Azure DevOps（可选） ──
# ADO_ORG=your-ado-org
# ADO_PROJECT=your-ado-project
# ADO_PAT=your-ado-pat
EOF

# 3. 打包（Windows 用 PowerShell 或 7-Zip）
tar -czf dashbord-v1.0.0.tar.gz \
  src/ \
  public/ \
  package.json \
  package-lock.json \
  next.config.ts \
  tsconfig.json \
  tailwind.config.ts \
  postcss.config.mjs \
  .env.local.example \
  README.md \
  DEPLOYMENT.md
```

**Windows PowerShell 打包**：

```powershell
# 使用 Compress-Archive
Compress-Archive -Path `
  src, `
  public, `
  package.json, `
  package-lock.json, `
  next.config.ts, `
  tsconfig.json, `
  tailwind.config.ts, `
  postcss.config.mjs, `
  .env.local.example, `
  README.md, `
  DEPLOYMENT.md `
  -DestinationPath dashbord-v1.0.0.zip
```

### 方式 B：Git 仓库（推荐用于 Vercel/Netlify）

**适用场景**：Vercel、Netlify、GitHub Pages

**步骤**：

1. 推送代码到 GitHub/GitLab
2. 在平台导入仓库
3. 配置环境变量（见下文）
4. 自动部署

---

## 🚀 部署步骤

### 场景 1：自建服务器部署

**前置要求**：Node.js 18+ 已安装

```bash
# 1. 解压
tar -xzf dashbord-v1.0.0.tar.gz
cd dashbord

# 2. 安装依赖
npm ci  # 使用 ci 而非 install，确保版本一致

# 3. 配置环境变量
cp .env.local.example .env.local
nano .env.local  # 填入真实凭据

# 4. 构建生产版本
npm run build

# 5. 启动服务（生产模式）
npm start

# 或使用 PM2 守护进程
npm install -g pm2
pm2 start npm --name "dashboard" -- start
pm2 save
pm2 startup  # 开机自启
```

**访问**：http://服务器IP:3000

### 场景 2：Docker 部署

**Dockerfile**（已包含在项目中）：

```dockerfile
FROM node:18-alpine AS base

# 依赖安装
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# 构建
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# 生产运行
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000
ENV PORT=3000
CMD ["node", "server.js"]
```

**构建并运行**：

```bash
# 构建镜像
docker build -t dashboard:latest .

# 运行容器（传入环境变量）
docker run -d \
  -p 3000:3000 \
  -e GITHUB_TOKEN=your_token \
  -e GITHUB_OWNER=your_org \
  -e GITHUB_REPOS=repo-a,repo-b \
  --name dashboard \
  dashboard:latest
```

### 场景 3：Vercel 部署（最简单）

1. 推送代码到 GitHub
2. 访问 [vercel.com](https://vercel.com)
3. 点击 "Import Project" → 选择仓库
4. 在 "Environment Variables" 中配置：
   ```
   GITHUB_TOKEN = github_pat_xxxxx
   GITHUB_OWNER = your-org
   GITHUB_REPOS = repo-a,repo-b
   GITHUB_ENTERPRISE = your-enterprise  # 可选
   ADO_ORG = your-ado-org               # 可选
   ADO_PROJECT = your-ado-project       # 可选
   ADO_PAT = your-ado-pat               # 可选
   ```
5. 点击 "Deploy"

**自动化**：每次 push 到 main 分支自动重新部署。

---

## ⚙️ 环境变量配置（生产环境）

### 方式 A：.env.local 文件（自建服务器）

```bash
# 复制模板
cp .env.local.example .env.local

# 编辑填入真实凭据
nano .env.local
```

### 方式 B：环境变量注入（Docker/云平台）

**Docker Compose**：

```yaml
version: '3.8'
services:
  dashboard:
    image: dashboard:latest
    ports:
      - "3000:3000"
    environment:
      - GITHUB_TOKEN=${GITHUB_TOKEN}
      - GITHUB_OWNER=${GITHUB_OWNER}
      - GITHUB_REPOS=${GITHUB_REPOS}
      - GITHUB_ENTERPRISE=${GITHUB_ENTERPRISE}
      - ADO_ORG=${ADO_ORG}
      - ADO_PROJECT=${ADO_PROJECT}
      - ADO_PAT=${ADO_PAT}
```

**Kubernetes Secret**：

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: dashboard-secrets
type: Opaque
stringData:
  GITHUB_TOKEN: "github_pat_xxxxx"
  GITHUB_OWNER: "your-org"
  GITHUB_REPOS: "repo-a,repo-b"
```

---

## 🔒 安全注意事项

### ⚠️ 严禁操作

1. **不要将 `.env.local` 提交到 Git**
   ```bash
   # 确保 .gitignore 包含
   .env.local
   .env*.local
   ```

2. **不要在前端代码中硬编码凭据**
   - 所有敏感信息必须通过环境变量传入
   - Next.js 自动区分服务端/客户端环境变量

3. **不要在公开仓库中暴露 Token**
   - 使用 `.env.local.example` 作为模板
   - 真实凭据仅在部署环境配置

### ✅ 推荐做法

1. **使用 GitHub Fine-grained PAT**
   - 仅授予必要的仓库读权限
   - 设置过期时间（如 90 天）

2. **定期轮换凭据**
   - Token / PAT 每季度更新一次

3. **使用密钥管理服务**
   - AWS Secrets Manager
   - Azure Key Vault
   - HashiCorp Vault

---

## 📊 性能优化建议

### 1. 启用 Next.js 缓存

```typescript
// next.config.ts
const nextConfig = {
  experimental: {
    optimizeCss: true,
  },
  compress: true,
  poweredByHeader: false,
};
```

### 2. API 数据缓存

当前配置：`revalidate: 300`（5 分钟缓存）

根据需求调整：

```typescript
// src/lib/github.ts
fetch(url, { 
  headers, 
  next: { revalidate: 600 }  // 改为 10 分钟
})
```

### 3. 限制 Review 拉取数量

当前限制：最近 80 个 PR

```typescript
// src/lib/github.ts
const MAX_REVIEW_FETCH = 80;  // 根据 API 限流调整
```

### 4. 使用 CDN

- Vercel 自动提供全球 CDN
- 自建服务器可接入 Cloudflare

---

## 🐛 故障排查

### 问题 1：构建失败

**症状**：`npm run build` 报错

**解决**：

```bash
# 清理缓存
rm -rf .next node_modules
npm ci
npm run build
```

### 问题 2：环境变量未生效

**症状**：Dashboard 显示 Mock 数据

**检查**：

```bash
# 确认环境变量已加载
node -e "console.log(process.env.GITHUB_TOKEN)"

# 重启服务
pm2 restart dashboard
```

### 问题 3：GitHub API 限流

**症状**：403 Forbidden / Rate Limit Exceeded

**解决**：

1. 检查 Token 权限
2. 减少 `MAX_REVIEW_FETCH` 数量
3. 增加 `revalidate` 缓存时间

### 问题 4：Copilot Metrics 返回空

**原因**：

- 企业未开启 "Copilot usage metrics" 策略
- Token 持有人无 "查看 Copilot 度量" 角色
- `GITHUB_ENTERPRISE` 配置错误

**解决**：联系企业管理员开启权限。

---

## 📈 监控建议

### 1. 日志收集

```bash
# PM2 日志
pm2 logs dashboard

# Docker 日志
docker logs -f dashboard
```

### 2. 健康检查

```bash
# 添加健康检查端点
curl http://localhost:3000/api/health
```

### 3. 性能监控

- Vercel Analytics（自动）
- New Relic / Datadog（自建）

---

## 🔄 更新部署

### 滚动更新

```bash
# 1. 拉取新代码
git pull origin main

# 2. 安装新依赖
npm ci

# 3. 重新构建
npm run build

# 4. 重启服务（零停机）
pm2 reload dashboard
```

### 蓝绿部署

```bash
# 1. 启动新版本（端口 3001）
PORT=3001 npm start &

# 2. 验证新版本
curl http://localhost:3001/api/dashboard

# 3. 切换负载均衡器指向 3001

# 4. 停止旧版本（端口 3000）
pm2 stop dashboard
```

---

## 📞 技术支持

遇到问题？

1. 查看 [README.md](./README.md)
2. 检查 [GitHub Issues](https://github.com/your-org/dashboard/issues)
3. 联系项目维护者

---

**部署愉快！🚀**
