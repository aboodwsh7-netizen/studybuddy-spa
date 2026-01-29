# SPA StudyBuddy (Web 1 Final Project)

**Student:** Abdullah Abushanab  
**Course:** SDEV 2105 - Web Programming 1 (Client)  
**Project:** SPA StudyBuddy (Student Planner + Habit Tracker + Resources)

## فكرة المشروع
تطبيق SPA بسيط يحتوي على:
- Dashboard: ملخص سريع + مهام اليوم + نسبة إنجاز
- Tasks: CRUD (إضافة/تعديل/حذف/إكمال) + فلترة + ترتيب + حفظ في localStorage
- Habits: تتبع أسبوعي (Sat–Fri) + Goal + Summary + حفظ في localStorage
- Resources: تحميل من resources.json باستخدام fetch + بحث/فلترة + Favorites
- Settings/About: Theme toggle + Reset Data + About

## طريقة التشغيل (مهم بسبب fetch)
**لا تفتح index.html مباشرة (file://) لأن fetch قد يفشل.**  
شغل المشروع عبر سيرفر محلي، مثل:
- VS Code: Live Server
- أو Python:
  - `python -m http.server 5500`
  - افتح: `http://localhost:5500/`

## الملفات
- index.html
- style.css
- app.js
- resources.json
- github.txt (ضع رابط GitHub هنا)
- README.md

## ملاحظات
- المشروع SPA: لا يوجد Reload عند التنقل (إظهار/إخفاء sections بـ JavaScript).
- البيانات محفوظة في localStorage على نفس الجهاز.
- الأسبوع في Habits محسوب من السبت إلى الجمعة، ويُعاد التصفير عند بداية أسبوع جديد.

## Screenshots
(ضع صور هنا إذا طلب المدرس)
