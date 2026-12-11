---
name: wechat-cloudbase
description: WeChat CloudBase (cloud functions, cloud database, cloud storage) patterns and security rules. Use when writing or modifying src/services/, cloudfunctions/, database schemas, or image uploads.
---

# 微信云开发（CloudBase）规范

## 初始化与访问隔离

- 仅在 `src/app.ts` 启动时调用一次 `Taro.cloud.init({ env, traceUser: true })`，环境 ID 通过配置注入而非硬编码散落各处。
- 所有 `Taro.cloud`（`callFunction`、`database`、`uploadFile`、`deleteFile`）调用严格封装在 `src/services/` 中；页面组件与 `src/domain/` 禁止直接调用云 SDK。

## 鉴权与家庭数据隔离

- 任何涉及身份识别与家庭成员变更的操作必须在云函数中通过 `cloud.getWXContext().OPENID` 获取真实身份，绝不信任前端传入的 `openId`。
- 所有菜谱读写必须校验调用者是否属于目标 `householdId`；即使 MVP 限定单家庭，所有业务集合仍强制携带 `householdId` 字段。

## 集合设计与索引

集合命名与字段语义严格对齐 [GLOSSARY.md](../../../GLOSSARY.md)：

- `households`：`_id`、`name`、`inviteCode`（唯一索引）、`createdBy`、`createdAt`
- `members`：`_id`、`openId`（唯一索引）、`householdId`（索引）、`nickname`、`avatarFileId`、`joinedAt`
- `recipes`：`_id`、`householdId`（联合索引：`householdId + updatedAt`、`householdId + status`、`householdId + category`）、`title`、`coverFileId`、`category`、`appliance`、`cookingParams`、`tags`、`status`、`ingredients`、`steps`、`source`、`familyNote`、`createdBy`、`createdAt`、`updatedAt`
- `inbox`：`_id`、`householdId`（联合索引：`householdId + status + createdAt`）、`rawText`、`imageFileIds`、`note`、`status`（`'pending' | 'processed'`）、`linkedRecipeId`、`createdBy`、`createdAt`、`processedAt`
- `meals`：`_id`、`householdId`（索引）、`title`、`status`（`'open' | 'locked' | 'archived'`）、`recommendedLimit`、`menuRecipes`（主厨开放给访客的只读菜谱快照数组）、`orderItems`（按 `recipeId` 聚合的 `OrderItem` 数组）、`guestNotes`、`chefNote`、`createdBy`、`createdAt`、`updatedAt`

## 云存储图片管理

- 上传前在客户端调用 `Taro.compressImage` 适度压缩，控制家庭云存储与加载流量。
- 数据库只持久化 `fileID`（`cloud://...`），不存会过期的临时 HTTP URL。
- 路径统一按家庭与菜谱分目录：`households/{householdId}/recipes/{recipeId}/{timestamp}.jpg`。
- 更换封面或删除菜谱时，同步清理不再被引用的旧 `fileID`。

## 错误处理

- `src/services/` 捕获云开发异常并转换为可预期错误类型，向 UI 返回明确可操作提示（如网络重试、邀请码无效），不向用户暴露底层错误栈。
