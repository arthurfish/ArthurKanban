---
name: vite-port-issues-windows
description: Windows 下 Vite 端口 EACCES 错误的原因与解决方案
metadata: 
  node_type: memory
  type: feedback
  originSessionId: 7385251c-fd21-4b02-9beb-77a76202a195
---

# Windows 下 Vite 端口问题

## 现象

在 Windows 上启动 Vite 时遇到：

```
Error: listen EACCES: permission denied 0.0.0.0:5173
```

或：

```
Error: listen EACCES: permission denied ::1:5173
```

## 原因

- Windows 对低端口号或特定端口可能有权限限制
- 默认 5173 端口可能被系统/安全软件拦截
- 使用 `--host` 0.0.0.0 可能触发防火墙策略

## 解决方案

### 方案 1：使用高位随机端口

```bash
npx vite --port 9876
```

### 方案 2：让 Vite 自动选择端口

```bash
npx vite --port 0
```

### 方案 3：仅监听 localhost

```bash
npx vite --host 127.0.0.1 --port 9876
```

## 本次原型使用的端口

- 开发服务器：`http://localhost:9877`（Vite 自动从 9876 切换）
- 访问方式：浏览器直接打开 `http://localhost:9877`

## Why

Windows 与 Linux/macOS 在端口权限处理上不同，高位端口通常不受限制。

## How to apply

- 开发时始终使用 `--port 9876` 或更高端口
- 避免使用 `--host 0.0.0.0` 除非必须暴露网络
- 若需固定端口，先检查 `netstat -ano | grep <port>`

## Related

- [[dnd-kit-kanban-implementation]] 原型项目架构
- [[playwright-drag-drop-testing]] 使用端口 9877 运行测试
