---
name: typescript-engineering
description: Strict TypeScript, four-layer architecture, Vitest testing, and pre-commit quality gates. Use when designing modules, adding types, configuring tooling, or verifying code quality before finishing a task.
---

# TypeScript 与工程化规范

## 严格类型纪律

- 保持 `strict: true` 与 `noUncheckedIndexedAccess: true`。
- 禁止使用 `any`（边界未知数据统一用 `unknown` + 运行时校验/类型守卫收窄）。
- 优先使用判别联合类型与字面量联合类型建模状态（如 `RecipeStatus = 'to_try' | 'regular' | 'signature'`、`IngredientGroup = 'main' | 'side' | 'seasoning'`）。
- 领域类型、函数与文件命名必须与根目录 `GLOSSARY.md` 完全一致，禁止混用 `_Avoid_` 同义词。

## 四层单向依赖架构

依赖方向严格单向，禁止反向引用：

1. `src/domain/`：**纯 TypeScript 领域层**。包含实体类型、菜谱校验、多维度检索匹配（菜名/食材/分类/标签/状态）、原视频口令解析、邀请码规范化。**零外部框架依赖**（禁止导入 `react`、`@tarojs/*`、`src/services/*`），保证 100% 在 Node 下用 Vitest 毫秒级单测。
2. `src/services/`：**数据与云服务适配层**。封装微信云开发调用与 DTO ↔ 领域模型转换。
3. `src/pages/` & `src/components/`：**Taro React UI 层**。只处理视图渲染、交互状态与调用 `services` / `domain`。
4. `cloudfunctions/`：**微信云函数层**。处理鉴权敏感的家庭创建/加入/退出与数据访问控制。

## 测试与质量门禁

- 新增或修改 `src/domain/` 逻辑时，遵循 `tdd` Skill 编写 Vitest 单测，覆盖正常路径与边界输入（空字段、异常口令、跨平台链接、大小写与空白字符）。
- 每次提交或宣布任务完成前，必须实际执行并全部通过：
  - `pnpm typecheck`
  - `pnpm lint`
  - `pnpm test`
- 工程变更同步验证 `pnpm build:weapp` 无编译错误。
