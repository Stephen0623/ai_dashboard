#!/usr/bin/env node
/**
 * 自动在 GitHub 仓库创建测试 PR 的脚本
 *
 * 用法：
 *   node scripts/create-test-prs.mjs <TOKEN> <OWNER> <REPO> [数量=5]
 *
 * 示例：
 *   node scripts/create-test-prs.mjs ghp_xxx qy123kk flask-manager-system 5
 *
 * 脚本会：
 *   1. 获取默认分支的最新 commit SHA
 *   2. 创建 N 个测试分支，每个分支加一个测试文件
 *   3. 为每个分支创建 PR
 *   4. 随机合并其中一部分 PR（模拟真实场景）
 */

const [TOKEN, OWNER, REPO, COUNT_STR = "5"] = process.argv.slice(2);
const COUNT = parseInt(COUNT_STR, 10);

if (!TOKEN || !OWNER || !REPO) {
  console.error("用法: node scripts/create-test-prs.mjs <TOKEN> <OWNER> <REPO> [数量]");
  process.exit(1);
}

const headers = {
  Authorization: `Bearer ${TOKEN}`,
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "Content-Type": "application/json",
};

async function api(method, path, body) {
  const url = `https://api.github.com${path}`;
  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`${method} ${path} → ${res.status}: ${text}`);
  }
  return text ? JSON.parse(text) : null;
}

async function main() {
  console.log(`\n🎯 目标仓库: ${OWNER}/${REPO}`);
  console.log(`📝 计划创建 ${COUNT} 个测试 PR\n`);

  // 1. 获取默认分支
  const repo = await api("GET", `/repos/${OWNER}/${REPO}`);
  const defaultBranch = repo.default_branch;
  console.log(`📌 默认分支: ${defaultBranch}`);

  // 2. 获取最新 commit SHA
  const ref = await api("GET", `/repos/${OWNER}/${REPO}/git/ref/heads/${defaultBranch}`);
  const baseSha = ref.object.sha;
  console.log(`📌 基准 SHA: ${baseSha.slice(0, 8)}...\n`);

  const prNumbers = [];
  const timestamp = Date.now();

  for (let i = 1; i <= COUNT; i++) {
    const branchName = `test/dashboard-pr-${timestamp}-${i}`;
    const fileName = `test-files/dashboard-test-${timestamp}-${i}.md`;

    try {
      // 3. 创建分支
      await api("POST", `/repos/${OWNER}/${REPO}/git/refs`, {
        ref: `refs/heads/${branchName}`,
        sha: baseSha,
      });
      console.log(`  ✅ [${i}/${COUNT}] 分支已创建: ${branchName}`);

      // 4. 在新分支上创建文件
      const content = Buffer.from(
        `# Test PR #${i}\n\nThis is a test file created by dashboard test script.\n\n- Created: ${new Date().toISOString()}\n- Branch: ${branchName}\n`
      ).toString("base64");

      await api("PUT", `/repos/${OWNER}/${REPO}/contents/${fileName}`, {
        message: `test: add test file ${i} for dashboard POC`,
        content,
        branch: branchName,
      });

      // 5. 创建 PR
      const titles = [
        "feat: add user authentication module",
        "fix: resolve database connection timeout",
        "refactor: optimize API response caching",
        "docs: update deployment guide",
        "chore: upgrade dependencies to latest",
        "feat: implement search functionality",
        "fix: handle edge case in data parser",
        "perf: reduce bundle size by 30%",
      ];
      const pr = await api("POST", `/repos/${OWNER}/${REPO}/pulls`, {
        title: titles[(i - 1) % titles.length] + ` (#${i})`,
        head: branchName,
        base: defaultBranch,
        body: `## 描述\n\n这是 Dashboard POC 测试用的 PR。\n\n- 测试编号: ${i}\n- 创建时间: ${new Date().toISOString()}\n\n> ⚠️ 测试完成后可以关闭并删除对应分支`,
      });

      prNumbers.push(pr.number);
      console.log(`  ✅ [${i}/${COUNT}] PR #${pr.number} 已创建: ${pr.title}`);

      // 6. 随机合并一部分 (约60%)
      if (Math.random() < 0.6) {
        try {
          await api("PUT", `/repos/${OWNER}/${REPO}/pulls/${pr.number}/merge`, {
            merge_method: "squash",
            commit_title: `${pr.title} (squash merge)`,
          });
          console.log(`  🔀 [${i}/${COUNT}] PR #${pr.number} 已合并`);
        } catch {
          console.log(`  ⏸️  [${i}/${COUNT}] PR #${pr.number} 合并跳过（可能有冲突）`);
        }
      }
    } catch (err) {
      console.error(`  ❌ [${i}/${COUNT}] 失败: ${err.message}`);
    }

    // 间隔 1 秒，避免 rate limit
    if (i < COUNT) await new Promise((r) => setTimeout(r, 1000));
  }

  console.log(`\n✨ 完成！已创建 ${prNumbers.length} 个 PR: ${prNumbers.map(n => `#${n}`).join(", ")}`);
  console.log(`\n📋 接下来：`);
  console.log(`   1. 取消 .env.local 中三行注释，填入 token`);
  console.log(`   2. 重启 npm run dev`);
  console.log(`   3. 刷新浏览器查看真实数据\n`);
}

main().catch((err) => {
  console.error("❌ 脚本执行失败:", err.message);
  process.exit(1);
});
