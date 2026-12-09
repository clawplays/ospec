# دليل الاستخدام (Ospec 3.0)

[English](usage.md) | [中文](usage.zh-CN.md) | [日本語](usage.ja.md) | **العربية**

التثبيت أو الترقية إلى الإصدار الحالي:

```bash
npm install -g @clawplays/ospec-cli@3.0.0
```

---

## 1. أوامر منصة التعاون وتنسيق الذكاء الاصطناعي المتعدد

```bash
# إدارة خادم المنصة المحلي
ospec server start [--port 3456] [--db <path>]
ospec server status [--json]
ospec server stop

# ربط المشروع وإقران جهاز العضو بخادم الفريق (يشغّل جسر الجهاز الشخصي تلقائياً)
ospec connect https://ospec.your-team.com --member <username> --password "<password>" --name "<project>" --industry saas

# إدارة جسر الجهاز الشخصي في الخلفية
ospec bridge status [--json]
ospec bridge start
ospec bridge stop

# تخطيط المراحل وشجرة المهام L1->L2->L3 وموجات التنفيذ المتوازية
ospec plan spec docs/spec.md --preview
ospec plan spec docs/spec.md
ospec plan waves [--json]

# استلام المهام ذرياً وتقديم أدلة التحقق
ospec work next --client claude-code --json
ospec work submit <runId> --lease <token> --files src/index.ts --note "All tests passed"

# إدارة قاعدة المعرفة الحية (.ospec/*.md)
ospec kb search --q "auth"
ospec kb write architecture --content "# Architecture\n..."
```

---

## 2. أوامر المستودع المستقلة (`init / change / goal / verify / finalize`)

```bash
ospec init [path]
ospec change <change-name> [path]
ospec goal <goal-name> [path]
ospec verify [changes/active/<change>]
ospec finalize [changes/active/<change>]
```
