# دليل نشر الخادم وربط الفريق

[English](deployment.md) | [中文](deployment.zh-CN.md) | [日本語](deployment.ja.md) | **العربية**

تأتي منصة Ospec 3.0 Web Workbench مجمعة مسبقاً بدون تبعيات (`dist/workbench-app/server.mjs`)، **ولا تتطلب بطاقة GPU أو أي مفاتيح API للنماذج على الخادم**.

---

## 1. تشغيل المنصة على خادم Linux (Node.js >= 22.5 أو Docker)

```bash
# الطريقة أ: التثبيت المباشر عبر npm
npm install -g @clawplays/ospec-cli@3.0.0
ospec server start --port 3456 --db /var/lib/ospec/workbench.db

# الطريقة ب: عبر Docker Compose
docker compose up -d --build
```

عند استخدام Nginx كوكيل عكسي، تأكد من تعطيل التخزين المؤقت `proxy_buffering off;` لمسارات `/api/events` و `/mcp`. بعد التشغيل، افتح **الاتصال والإعدادات -> الأعضاء وصلاحيات الدخول** لتفعيل حماية تسجيل الدخول للفريق.

---

## 2. ربط أجهزة أعضاء الفريق ("كل عضو مسجل يستخدم حاسوبه الشخصي")

على جهاز كل مطور (Windows / macOS / Linux):

```bash
npm install -g @clawplays/ospec-cli@3.0.0
ospec skill install --all
ospec connect https://ospec.your-team.com --member <username> --password "<password>" --name "<project>" --industry saas
```

يقوم هذا الأمر تلقائياً بتشغيل جسر الجهاز الشخصي في الخلفية (`ospec bridge status`) لربط أدوات الـ CLI المحلية بحساب العضو فقط.
