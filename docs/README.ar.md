<h1><a href="https://ospec.ai/" target="_blank" rel="noopener noreferrer">Ospec</a></h1>

<p align="center">
  <a href="https://www.npmjs.com/package/@clawplays/ospec-cli"><img src="https://img.shields.io/badge/version-v3.0.0-CB3837?style=for-the-badge&logo=npm&label=ospec" alt="Ospec v3.0.0"></a>
  <a href="https://www.npmjs.com/package/@clawplays/ospec-cli"><img src="https://img.shields.io/npm/dm/%40clawplays%2Fospec-cli?style=for-the-badge&logo=npm&label=downloads&cacheSeconds=300" alt="npm downloads"></a>
  <a href="https://github.com/clawplays/ospec/stargazers"><img src="https://img.shields.io/github/stars/clawplays/ospec?style=for-the-badge&logo=github" alt="GitHub stars"></a>
  <a href="../LICENSE"><img src="https://img.shields.io/github/license/clawplays/ospec?style=for-the-badge&color=green" alt="License"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-18%2B%20%2F%2022.5%2B-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/language-TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/workbench-Local--First%20Zero%20API%20Key-0F766E?style=flat-square" alt="Local-First Workbench">
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-475569?style=flat-square" alt="Cross-Platform">
</p>

<p align="center">
  <a href="../README.md">English</a> |
  <a href="README.zh-CN.md">中文</a> |
  <a href="README.ja.md">日本語</a> |
  <strong>العربية</strong>
</p>

**Ospec** (الحزمة الرسمية `@clawplays/ospec-cli`، الأمر `ospec`) هو **إطار عمل تعاوني للذكاء الاصطناعي قائم على المواصفات (Spec-Driven) ومنصة ويب محلية أولاً (Web Workbench)** مخصص لفرق التطوير متعددة الأعضاء واستوديوهات المطور الواحد (OPC). يجمع بين بروتوكول المعرفة الحية الخفيف داخل المستودع (`.ospec/*.md`) ومنصة **Ospec Web Workbench** المجمعة مسبقاً بدون تبعيات (`dist/workbench-app/`) — لتنسيق وتشغيل أدوات الذكاء الاصطناعي المحلية المسجلة على جهاز كل مطور (**Claude Code و OpenAI Codex و Gemini CLI و Antigravity و Cursor و T3 Code**) **دون الحاجة إلى مفاتيح API للنماذج** ودون إعداد ملفات MCP JSON يدوياً.

<p align="center">
  <a href="deployment.ar.md"><strong>نشر الخادم وربط الفريق</strong></a> |
  <a href="legacy-migration.ar.md"><strong>ربط المشاريع القائمة والترقية من 2.x</strong></a> |
  <a href="installation.ar.md">التثبيت</a> |
  <a href="skills-installation.ar.md">تثبيت المهارات</a> |
  <a href="usage.ar.md">دليل الاستخدام</a> |
  <a href="prompt-guide.ar.md">دليل الأوامر النصية</a> |
  <a href="project-overview.ar.md">نظرة عامة</a>
</p>

---

## لماذا Ospec 3.0؟

- **بدون مفاتيح API · كل عضو يستخدم جهازه الشخصي عند تسجيل الدخول**: لا يخزن الخادم أي مفاتيح API للنماذج. عند نشر المنصة على خادم سحابي، يقوم كل مطور بربط جهازه بأمر واحد (`ospec connect`) ليعمل جسر الجهاز الشخصي في الخلفية تلقائياً، بحيث يستخدم كل عضو مسجل الدخول أدوات الـ CLI المثبتة على حاسوبه الشخصي فقط وبعزل كامل.
- **محرك الموجات المتوازية Spec-to-DAG (`L1 → L2 → L3`)**: تحويل ملفات المواصفات Markdown إلى مراحل تسليم، وشجرة مهام من 3 مستويات (`L1 → L2 → L3`)، وموجات تنفيذ متوازية (`Wave 1..N`)، ومسار حرج (CPM)، وبوابات مراجعة يدوية.
- **تنفيذ معزول عبر Git Worktree ودمج بنقرة واحدة**: كل مهمة تعمل في فرع `git worktree` معزول مع عرض فوري للسجلات وفروق الكود (Git Diff) ودمج آمن بنقرة واحدة.
- **إدارة الأعضاء وصلاحيات RBAC من 4 مستويات + قوالب هندسية `v4.0` + 6 سمات سطح مكتب**: دعم حسابات `@username` وكلمات مرور مشفرة بـ `scrypt` مع 4 أدوار (`owner / maintainer / member / viewer`)، و4 قوالب هندسية من 5 مراحل، ودعم كامل لأنظمة macOS و Windows و Linux.

---

## البدء السريع

```bash
# 1. تثبيت CLI ومزامنة المهارات لجميع عملاء الذكاء الاصطناعي
npm install -g @clawplays/ospec-cli
ospec skill install --all

# 2. تشغيل منصة الويب محلياً (يتطلب Node.js >= 22.5، على المنفذ http://localhost:3456)
ospec server start
ospec server status

# 3. ربط جهازك الشخصي بخادم الفريق السحابي (يشغّل جسر الجهاز في الخلفية تلقائياً)
ospec connect https://ospec.your-team.com --member <username> --password "<password>" --name "CoreApp" --industry saas

# 4. توليد المراحل وشجرة المهام L1->L2->L3 وموجات التنفيذ المتوازية
ospec plan spec docs/spec.md --preview
ospec plan spec docs/spec.md
ospec plan waves
```
