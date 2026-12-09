---
status: accepted
---

# 采用 Taro 4 + React + TypeScript + TailwindCSS（weapp-tailwindcss）开发微信小程序

虽然本项目仅面向微信小程序单一平台，但我们决定采用 Taro 4（React + TypeScript + Vite）配合 `weapp-tailwindcss` 而非微信原生开发。

## Considered Options

- **Taro 4 + React + TypeScript + weapp-tailwindcss（采纳）**：单文件组件上下文集中，LLM 在 React/TS/Tailwind 上的生成准确率与 UI 美感显著高于原生 WXML/WXSS 四件套；同时原生兼容 Vitest、ESLint、strict TypeScript 等现代工程化链路。
- **微信小程序原生 + TypeScript**：零编译黑盒、包体积最小，但页面与组件需同步维护 `.ts/.wxml/.wxss/.json` 四个文件，AI 迭代 UI 容易漏配组件或受限于 WXML 模板表达能力。
- **uni-app + Vue 3 + TypeScript**：同样具备现代工程化能力，但团队与 AI 工作流更偏好 React + TSX 的类型推导体验。

## Consequences

- 引入了一层构建与小程序视图层适配边界（不支持 Web DOM API 及部分 CSS 选择器），必须通过项目级 Skills（`taro-react-weapp` 与 `weapp-tailwindcss`）严格约束。
- 业务核心领域逻辑强制收敛在零框架依赖的 `src/domain/` 中，确保测试不依赖 Taro 运行时。
