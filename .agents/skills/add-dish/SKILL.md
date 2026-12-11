---
name: add-dish
description: Parse raw recipe materials (share links, text notes, screenshots, or cloud inbox Captures) into validated Recipe JSON files under data/recipes/ and sync them to CloudBase. Use when the user asks to record a dish, add a recipe, or process pending inbox items from the mini-program.
---

# add-dish（CLI 智能录菜与收件箱整理）

## 两条入口

1. **直接录菜**：用户直接粘贴一段菜谱文字、分享口令、链接或截图路径。
2. **收割手机端收件箱**：用户要求整理小程序端随手丢上来的待整理素材时，先运行 `pnpm inbox:pull` 将云端 `pending` 状态的 `Capture` 拉到本地 `.cache/inbox-pending.json`（含文本与已下载的截图路径）逐条解析。

## 标准闭环步骤

1. **提炼结构化字段**（严格对齐 `GLOSSARY.md` 与 `src/domain/types.ts`）：
   - `id`：稳定英文短 slug（如 `wanggang-braised-pork`），用于云端幂等 upsert。
   - `title`：简洁准确的菜名（必填）。
   - `category`：`stir_fry | stew_soup | baking_roast | cold_dish | staple | breakfast | dessert_drink`。
   - `appliance`（可选）：`wok | pot | oven | air_fryer | rice_cooker | pressure_cooker | steamer`。
   - `cookingParams`（烤箱/空气炸锅/高压锅强烈建议补全）：`temperature`（如 `"上下火 180°C"`）、`duration`（如 `"25 分钟"`）、`rackOrMode`（如 `"中层 / 中途翻面"`）、`preheat`（`true/false`）。
   - `status`：默认 `'to_try'`，若用户已做过则按描述标为 `'regular'` 或 `'signature'`。
   - `ingredients`：按 `main`（主料）/ `side`（配料）/ `seasoning`（调料）拆清 `name` 与 `amount`。
   - `steps`：按顺序从 `1` 编号，提炼厨房一臂距离易读的简洁动作与火候。
   - `source`：保留原始口令 `rawText`，自动提取平台 `platform` 与干净 `url`。
   - `familyNote`：提炼用户提到的自家口味微调或避坑提醒。
2. **写入仓库真源**：
   - 将菜谱保存为 `data/recipes/<id>.json`。
   - 更新 `data/recipes/index.ts`（或由脚本重新生成导出列表），确保本地体验模式立即可见。
3. **强制校验**：
   - 执行 `pnpm test`（会自动校验 `data/recipes/*.json` 全部通过 `validateRecipeInput` 且 `id` 无重复）。

## 录菜质量自检（写入 JSON 前必须逐项核对）

- **食材 ↔ 步骤双向对齐**：步骤中出现的每一种主料、配菜、垫底菜、油脂与调料，必须全部列入 `ingredients`（确保备菜汇总不漏买）；`ingredients` 中的每一项也必须在步骤中体现用法。
- **模糊项先确认、不替用户拍板**：遇到手写连笔、括号缩写（如 `(炒)`）、歧义量词（`x2` 是片/块/勺）或关键缺省（黄油 vs 植物油、奶油是否加糖），先简短确认再落盘，绝不臆造。
- **烹饪常识与火候顺序**：
  - 区分油脂烟点（如黄油预热至融化起泡滚烫即可，避免写「烧冒烟」）；
  - 易焦香辛料后下或分步（熬葱油先下葱白再下葱绿；炒底料先炒葱姜豆瓣酱再下泡过的花椒干辣椒）；
  - 猛火快炒菜品前置「备菜切配 → 腌制 → 提前调料汁」步骤，避免开火后手忙脚乱。
- **用量格式兼容等比例换算**：有明确数值的食材统一使用阿拉伯数字 + 单位（如 `300g`、`2个`、`1.5勺`、`半勺`），避免写「三个」「两百克」导致换算引擎跳过。

4. **同步云端（如已配置环境）**：
   - 若已配置 CloudBase 同步环境变量（`CLOUDBASE_ENV_ID`、`TENCENT_SECRET_ID`、`TENCENT_SECRET_KEY`、`HOUSEHOLD_ID`），执行 `pnpm recipes:push` 幂等写入云端 `recipes` 集合并标记对应 `inbox` 为 `processed`。
   - 若尚未配置云端同步凭证，明确提示用户菜谱已落盘本地并可通过 `pnpm build:weapp` 预览，待开通云开发后一键 `pnpm recipes:push` 即可全量同步。
