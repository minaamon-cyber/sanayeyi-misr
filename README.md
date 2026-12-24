# صنايعي مصر

منصة عربية لإدارة طلبات الصيانة والتشطيبات ومطابقة العملاء بالصنايعية المعتمدين.

## التشغيل محليًا

```bash
cd backend
../.venv/bin/uvicorn main:app --reload --host 0.0.0.0 --port 8000

cd ../admin
npm run dev
```

- لوحة الإدارة: `http://localhost:5173`
- API والتوثيق: `http://localhost:8000/docs`

## Docker

```bash
docker compose up --build
```

## الاختبارات

```bash
cd backend
../.venv/bin/pytest -q
```

## تطبيق Android

```bash
cd mobile
npm install
npm run android
```

على محاكي Android استخدم عنوان API الافتراضي `http://10.0.2.2:8000`. لجهاز فعلي استخدم عنوان IP الخاص بالكمبيوتر في متغير `EXPO_PUBLIC_API_URL`.

## إنشاء ملف APK

كل تحديث لتطبيق الهاتف على الفرع `main` يشغّل GitHub Actions لبناء APK تجريبي قابل للتثبيت. بعد نجاح التشغيل، نزّل ملف `sanayeyi-misr-android-apk` من تبويب Actions في المستودع. يمكن تشغيل البناء يدويًا من workflow باسم **Build Android APK**.

هذا البناء يستخدم توقيع Android debug للاختبار. اتصال التطبيق بخادم API من هاتف حقيقي يتطلب نشر الـAPI وإعداد `EXPO_PUBLIC_API_URL` بعنوان HTTPS عام؛ العنوان الافتراضي `10.0.2.2` مخصص لمحاكي Android.
