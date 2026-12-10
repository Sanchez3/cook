---
name: weapp-tailwindcss
description: TailwindCSS and weapp-tailwindcss styling rules for WeChat Mini Program. Use when writing or debugging Tailwind classes, layout, safe-area spacing, or responsive units in Taro components.
---

# TailwindCSS + weapp-tailwindcss（小程序样式规范）

## 小程序选择器安全集

- 优先给每个元素直接写原子类，避免依赖复杂后代/兄弟选择器。
- 列表或垂直堆叠间距统一用 `flex flex-col gap-*`（替代 `space-y-*`），分隔线写在子项自身 `border-b`（替代 `divide-y-*`），确保在各版本微信基础库稳定生效。
- 触摸反馈使用 `active:` 变体或 Taro 原生 `hoverClass`，不依赖桌面端 `:hover`、`:focus-within` 或 `:has()`。

## 动态类名与 JIT 提取

- Tailwind 扫描静态源码提取类名：严禁拼接动态类名字符串（如 `` `bg-${color}-500` ``）。
- 状态样式（如 `RecipeStatus` 徽章）必须用完整的静态映射对象：

```ts
const STATUS_CLASS: Record<RecipeStatus, string> = {
  to_try: 'bg-amber-100 text-amber-800',
  regular: 'bg-emerald-100 text-emerald-800',
  signature: 'bg-rose-100 text-rose-800',
}
```

## 布局、滚动与安全区

- **禁止用任意像素值写触控高度**：由于 `config/index.ts` 开启了 `px2rpx: true`，`min-h-[44px]` 会被 1:1 转为 `44rpx`（实际仅 22pt，严重偏矮）。统一使用 Tailwind 原生间距刻度（`h-11` = `88rpx` ≈ `44pt`、`h-12` = `96rpx` ≈ `48pt`），或显式写 `rpx`（如 `min-h-[88rpx]`）。
- **`<Input>` 与 `<Textarea>` 禁止直接写 `w-full` + `p-*`/`px-*`**：微信小程序原生输入框默认 `box-sizing: content-box` 且在部分机型对 `width: 100% + padding` 计算有溢出。除在 `src/app.css` 全局声明 `input, textarea, button { box-sizing: border-box; }` 外，**所有带底色和内边距的输入框统一由外层 `<View>` 承载圆角、背景与 `px-*`/`py-*`，内层 `<Input>` / `<Textarea>` 只保留 `w-full` 且零水平 padding**。
- `<ScrollView scrollY>` 必须拥有明确约束高度（如外层 `h-screen flex flex-col`，滚动区 `flex-1 min-h-0`），否则无法触发内部滚动。
- 底部固定操作栏、悬浮新建按钮（FAB）与弹窗底部必须适配 iPhone 底部安全区（如 `pb-[env(safe-area-inset-bottom)]` 或独立 safe-area 占位块）。
- 顶部若使用自定义导航栏，需结合 `Taro.getWindowInfo().statusBarHeight` 与胶囊按钮位置留出顶部安全距。

## 样式排查

- 若某条 Tailwind 工具类在微信开发者工具中未生效，先检查编译产物 `.wxss` 是否已生成转义后的类名，再确认是否触发了小程序不支持的 CSS 特性或动态拼接类名。
