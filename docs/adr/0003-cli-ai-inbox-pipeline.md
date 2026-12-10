---
status: accepted
---

# 采用「手机端极速收件箱 + CLI AI 整理 + 幂等回写云端」的异步录菜流水线

在小程序端不直接调用第三方大模型 API，而是将手机端「记一道菜」的默认入口设计为 1 秒随手提交未结构化原始素材（Capture）至云端 `inbox` 集合，再由开发者在本地 CLI 中通过 AI（`add-dish` Skill）批量拉取、结构化校验落盘至 `data/recipes/`，最后幂等回写至云端 `recipes` 集合。

## Considered Options

- **异步收件箱 + CLI AI 整理回写（采纳）**：手机端零填表摩擦、零云端 AI API 成本与风控，所有正式菜谱同步沉淀在 Git 仓库 `data/recipes/` 受 Vitest 校验；未来接入云端 AI API 时仅需替换“拉取解析”一环，前端与集合结构零改动。
- **小程序内直接调用云端 LLM API**：即时出结果，但当前尚未配置稳定 API 渠道且需额外维护计费、限流与超时重试。
- **纯手机端手动逐行填表**：实际做饭场景下录入摩擦过高，家人几乎不会坚持使用。

## Consequences

- 新增 `inbox` 云数据库集合与 `cloudfunctions/inbox` 云函数，用于安全隔离家庭级待整理素材。
- `data/recipes/*.json` 成为 CLI 侧结构化菜谱的版本化真源，通过稳定 `id` 实现向 CloudBase 的幂等 upsert，避免重复写入。
