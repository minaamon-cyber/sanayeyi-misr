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
