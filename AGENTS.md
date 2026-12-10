# Family Cook（家庭菜谱微信小程序）

面向家庭内部 2~5 人共享的菜谱记录小程序，核心解决各视频平台收藏夹分散难找、厨房做饭查阅不便的问题。

## 核心事实与架构

- **技术栈**：Taro 4 + React 18 + TypeScript（`strict`）+ Vite + TailwindCSS（`weapp-tailwindcss`）+ 微信云开发（CloudBase），包管理器使用 `pnpm`。
- **领域语言**：修改或新增任何业务概念、类型与文案前，先读 [GLOSSARY.md](./GLOSSARY.md) 并保持术语一致。
- **架构决策**：查看 [docs/adr/](./docs/adr/) 了解不可逆技术选型背景，新增重大架构权衡时补充 ADR。
- **分层纪律**：`src/domain/`（纯 TS 零框架依赖，Vitest 覆盖）← `src/services/`（CloudBase 封装）← `src/pages/` & `src/components/`（Taro UI）；云函数位于 `cloudfunctions/`。

## 项目级 Skills（`.agents/skills/`）

按任务场景按需加载对应 Skill（遵循单一真源）：

- **需求对齐与领域建模**：
  - 需求未明或方案权衡时 → `.agents/skills/grilling/SKILL.md`
  - 新增/变更领域术语或 ADR 时 → `.agents/skills/domain-modeling/SKILL.md`
  - CLI 录菜或整理小程序端待整理收件箱时 → `.agents/skills/add-dish/SKILL.md`
- **研发与排错纪律**：
  - 编写领域逻辑、解析器与云函数测试时 → `.agents/skills/tdd/SKILL.md`
  - 审查改动是否符合规范与需求时 → `.agents/skills/code-review/SKILL.md`
  - 排查报错、白屏或异常行为时 → `.agents/skills/diagnosing-bugs/SKILL.md`
- **技术栈与 UI/UX 专项**：
  - 编写 Taro 页面、组件、路由或小程序 API 时 → `.agents/skills/taro-react-weapp/SKILL.md`
  - 编写或调试 Tailwind / 小程序样式与安全区时 → `.agents/skills/weapp-tailwindcss/SKILL.md`
  - 编写云函数、云数据库 Schema 或图片上传时 → `.agents/skills/wechat-cloudbase/SKILL.md`
  - 配置 TS、分层重构、Vitest 或质量门禁时 → `.agents/skills/typescript-engineering/SKILL.md`
  - 设计或实现页面布局、视觉与厨房交互体验时 → `.agents/skills/frontend-design/SKILL.md`

## 交付门禁

代码改动完成前，必须执行并全部通过 `pnpm typecheck`、`pnpm lint`、`pnpm test`（涉及构建配置或页面变动时同步验证 `pnpm build:weapp`）。
