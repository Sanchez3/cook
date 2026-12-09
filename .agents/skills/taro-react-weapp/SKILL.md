---
name: taro-react-weapp
description: Taro 4 + React 18 WeChat Mini Program conventions and constraints. Use when creating or editing Taro pages, components, navigation, lifecycle hooks, or native WeChat API calls.
---

# Taro 4 + React（微信小程序）规范

## 组件与标签

- 仅使用 `@tarojs/components` 导出的小程序原语（`View`、`Text`、`Image`、`Input`、`Textarea`、`ScrollView`、`Button`、`Picker`），替代所有 HTML 标签（`div`、`span`、`img`、`a`）。
- 文本节点必须包裹在 `<Text>` 内才支持长按复制（`selectable` / `userSelect`）与精确行内排版。
- `<Image>` 必须显式指定宽高、`mode="aspectFill"`（封面/过程图）与 `lazyLoad`。

## 生命周期与原生 API

- 页面生命周期使用 Taro Hooks（`useLoad`、`useDidShow`、`useDidHide`、`useUnload`、`usePullDownRefresh`、`useShareAppMessage`），不依赖浏览器 `window` / `document` API。
- 涉及系统状态切换的 API（如厨房模式 `Taro.setKeepScreenOn({ keepScreenOn: true })`）必须在 `useDidHide` 与 `useUnload` 中成对恢复，避免离开页面后持续耗电。
- 剪贴板读取/写入统一走 `Taro.getClipboardData` / `Taro.setClipboardData` 并附带轻提示反馈。

## 路由与页面配置

- 每个页面在 `src/app.config.ts` 的 `pages` 中注册，页面级标题、导航栏样式与下拉刷新配置写在同目录 `index.config.ts`（`definePageConfig`）。
- 页面跳转（`Taro.navigateTo`）仅通过 query 传递轻量 ID（如 `?id=xxx`），不序列化大对象放进 URL。

## 事件与受控表单

- 从 `Input`、`Textarea`、`Picker` 读取值统一使用 `e.detail.value`。
- 嵌套可点击区域使用 `e.stopPropagation()` 隔离点击事件，避免卡片点击与内部按钮冲突。
- 列表渲染使用稳定业务 ID（如 `recipe.id`）作为 `key`，避免在滚动回调中高频触发整页 `setState`。

## 分层边界

- 页面与组件只负责渲染与交互状态；校验、搜索过滤、原视频分享口令解析等纯逻辑必须放进 `src/domain/`，禁止在 `src/domain/` 中导入任何 `@tarojs/*` 模块。
- **环境变量注入**：微信小程序运行时不存在全局 `process` 对象。所有在源码中读取的 `process.env.TARO_APP_*` 变量必须在 `config/index.ts` 的 `defineConstants` 中提供静态默认值（如 `JSON.stringify(process.env.TARO_APP_CLOUD_ENV ?? '')`），防止未配置 `.env` 时触发 `ReferenceError: process is not defined`。
