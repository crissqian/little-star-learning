# 小星星学习岛

面向小学阶段孩子的学习与奖励网页应用。当前优先面向 Mac 和 iPad 使用；Android 适配安排在后续阶段。

## 本地运行

需要安装 Node.js 和 npm。

```sh
npm ci
npm run dev
```

## 检查与构建

```sh
npm run lint
npm run typecheck
npm run build
```

## 当前部署说明

当前版本使用 Supabase 提供家庭数据同步、备份、题库和素材服务，英语录音识别通过 Supabase Edge Function 调用 OpenAI。中国大陆正式版的托管与语音服务迁移方案仍待确认；在迁移并完成设备验证前，不应将本仓库视为已上线的大陆生产版本。

本地 `.env`、Bolt 配置、`node_modules` 和构建产物均不应提交到仓库。
