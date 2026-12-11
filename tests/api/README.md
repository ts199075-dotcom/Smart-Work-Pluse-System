# اختبارات API — Smart Work Pulse

سكريبت واحد بيجرب كل endpoints الباك لكل رول، وبيطبع جدول PASS/FAIL ومجموع في الآخر.
مفيش أي مكتبات: Node 18+ و `fetch` اللي جواه، مفيش `npm install` ولا dependencies جديدة.

## التشغيل

1. شغّل الباك على `https://localhost:7295` (زي ما الفرونت متظبط في `vite.config.js`).
2. من فولدر الفرونت:

```bash
node tests/api/run.mjs
```

الافتراضي إنه بيقرأ بس — مفيش أي حاجة بتتكتب في الداتابيز.

لو عايز تجرب كونترولر واحد بس:

```bash
node tests/api/run.mjs Admin
node tests/api/run.mjs Payroll
```

## المتغيرات

| المتغير | الافتراضي | معناه |
| --- | --- | --- |
| `SWPS_API_URL` | `https://localhost:7295` | عنوان الباك |
| `SWPS_PASSWORD` | `Seed@2026` | باسورد حسابات السييد |
| `SWPS_EMAIL_DOMAIN` | `@smartworkspace.local` | دومين الحسابات |
| `SWPS_ADMIN_EMAIL` | `seed.admin` | حساب الأدمن |
| `SWPS_MANAGER_EMAIL` | `seed.manager` | حساب التيم ليدر |
| `SWPS_HR_EMAIL` | `seed.hr` | حساب HR |
| `SWPS_FINANCE_EMAIL` | `seed.finance` | حساب Finance |
| `SWPS_EMPLOYEE_EMAIL` | `seed.employee1` | حساب الموظف |
| `SWPS_EMPLOYEE2_EMAIL` | `seed.employee2` | موظف تاني (للأدوار) |
| `SWPS_WRITES` | متقفل | `1` بيشغّل حالات الكتابة |
| `SWPS_TIMEOUT_MS` | `20000` | أقصى وقت للطلب |
| `SWPS_DEBUG` | متقفل | `1` بيطبع الـ URL والرد مع كل حالة |

مثال:

```bash
SWPS_DEBUG=1 node tests/api/run.mjs
```

## الحسابات

الحسابات اللي بيستخدمها السكريبت هي حسابات السييد بتاعة الداتابيز المحلية:
`seed.admin` و `seed.manager` و `seed.hr` و `seed.finance` و `seed.employee1` و `seed.employee2`،
كلهم على `@smartworkspace.local` وباسورد `Seed@2026`.
لو أي حساب منهم مش موجود، السكريبت بيوقف في الأول ويقولك أنهي واحد ناقص.

## حالات الكتابة (SWPS_WRITES=1)

كل حالة بتكتب في الداتابيز معلّمة `(WRITE)` في اسمها، ومش بتشتغل غير لما تحدد
`SWPS_WRITES=1`، وكمان بترفض تشتغل لو العنوان مش `localhost`.

اللي بيحصل فيها:

- تسجيل دخول، `UpdateProfile` بنفس البيانات، `UpdatePassword` بباسورد قديم غلط (بيرجع 400 ومش بيغير حاجة).
- `Checkin` / `CheckOut` / `Card settle` — بيقبل 200 أو 400 لأن الوقت أو الحالة ممكن تمنعهم.
- إنشاء إعداد شركة تجريبي وبعدين تعديله وحذفه (بينضف نفسه).
- إنشاء مشروع تجريبي وحذفه، وإنشاء مهمة تجريبية وحذفها (بينضفوا نفسهم).
- `LockUnlock` بيتنادى مرتين على نفس الموظف عشان الحساب يرجع لحالته.
- `AddBasicSalaryToHRANDFinance` و `AddBasicSalaryToUser` بيتبعتوا بنفس الراتب الحالي، فمفيش تغيير فعلي.
- توليد رواتب الشهر الحالي، وبعدين `submit` / `approve` / `mark-paid` على أول راتب Draft.
  ده بيغيّر داتا الرواتب المحلية، فمتشغلهوش على غير داتابيز محلية.
- `Reward evaluate` و `evaluate-all` — بيعملوا مكافآت لو الموظف عنده Green Cards كفاية.
- إنشاء مستخدم تجريبي (بيفضل موجود، مفيش endpoint لحذف مستخدم).
- إنشاء جلسة إضافي وبعدين `/stop` عليها.

## الشكل

```
tests/api/
  run.mjs            نقطة التشغيل: login لكل رول، السويتس، الجدول والمجموع
  lib/harness.mjs    الـ HTTP، الـ login، تجميع الحالات وتنفيذها
  lib/expect.mjs     فحص أكواد الحالة وشكل الردود
  suites/*.mjs       حالات كل كونترولر
```

كل حالة بتحدد الرول والميثود والمسار وأكواد الحالة المتوقعة وشكل أهم الحقول.

- `PASS` — الرد زي المتوقع.
- `WARN` — الرد مقبول مؤقتًا بس فيه حاجة مش مظبوطة (مثلاً 500 بدل 404).
- `FAIL` — الرد مختلف عن المتوقع.
- `SKIP` — الحالة مش اتشغلت (كتابة متقفلة، أو مفيش داتا في الداتابيز تعتمد عليها).

كود الخروج `0` لو مفيش FAIL، و `1` لو فيه فشل، و `2` لو السيرفر مش شغال.
