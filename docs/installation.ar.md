# دليل التثبيت

[English](installation.md) | [中文](installation.zh-CN.md) | [日本語](installation.ja.md) | **العربية**

## المتطلبات

- **أداة CLI الأساسية**: Node.js `>= 18.0.0`
- **منصة الويب Ospec 3.0 (`ospec server`)**: Node.js `>= 22.5.0` (تعتمد على `node:sqlite` المدمج بدون تجميع إضافي)
- الأنظمة المدعومة: **macOS** و **Windows** و **Linux**

## التثبيت العالمي

```bash
npm install -g @clawplays/ospec-cli@3.0.0
ospec skill install --all
ospec --version
```

لتشغيل منصة الويب محلياً على `http://localhost:3456`:

```bash
ospec server start
ospec server status
```
