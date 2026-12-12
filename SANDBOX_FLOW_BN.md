# Synthetic Flow Lab — staging test

এটি অর্থ বা পেমেন্ট নয়: কৃত্রিম `TEST_UNITS` ব্যবহার করে flow পরীক্ষা। জমা/উত্তোলন বা balance হিসেবে production-এ ব্যবহার করা যাবে না। Payment provider API, KYC, agent, VIP, referral, কমিশন, বাস্তব ledger ও audit system এখানে সংযুক্ত নয়।

## Flow
1. Test user registration/login; `/sandbox.html` খুলুন।
2. Test deposit request তৈরি করুন; আলাদা ট্যাবে `/admin` থেকে demo admin login করুন।
3. Lab-এর admin queue লোড করে request approve/reject করুন। অনুমোদনে কেবল test units যোগ হয়।
4. Withdrawal তৈরি ও review করুন; insufficient units হলে approve হয় না।
5. একই request key retry করলে duplicate request হয় না; একটি request শুধু একবার approve/reject করা যায়। একই user-এর concurrent approval serialize করা হয়।

## কী পরীক্ষা হয়েছে
- Local disposable PostgreSQL 17 + API handler: test signup → deposit → admin approval → balance → দুটি concurrent withdrawal, যেখানে একটি সফল ও একটি insufficient-unit error → reject।
- Input validation, retry idempotency, অননুমোদিত admin review, একই request আবার review, user/session এবং Vercel production gate পরীক্ষা হয়েছে।
- অস্থায়ী local HTTP preview-তে synthetic registration, admin login, deposit request, approve ও test balance smoke test পাস; ব্রাউজারের ভিজ্যুয়াল automation পরীক্ষা হয়নি।
- `npm test`-এর ১৪টি test পাস। এই পরীক্ষা প্রকৃত Vercel deployment, browser compatibility, payment provider, ৭ দিনের availability বা production security audit নয়।

## চালানো: private staging only
1. আলাদা disposable PostgreSQL তৈরি করুন; এটি আসল বা staging customer data-র database থেকে পৃথক হবে। `npm ci` চালান এবং `DATABASE_URL` দিয়ে `npm run db:init` চালান। পুরোনো database হলেও schema যোগ করতে আবার `db:init` চালাতে হবে।
2. Vercel **Preview** environment-এ `DATABASE_URL`, `ADMIN_PASSWORD`, `STAGING_USER_AUTH=true`, `STAGING_FLOW=true`, `SECURE_COOKIE=true` সেট করুন। `VERCEL_ENV=production`-এ user ও flow উভয়ই বন্ধ। Environment secrets চ্যাটে বা Git-এ দেবেন না। Hosting-level deployment protection অনিবার্য—এটি production authentication নয়।
3. Preview deploy করে `/register.php` থেকে শুধু synthetic account তৈরি করুন। ফরম্যাট অনুযায়ী কল্পিত তথ্য ব্যবহার করুন, আসল ফোন বা email নয়। Admin login করে `/sandbox.html`-এ যান।
4. `npm run test:sandbox-postgres` চালাতে `MFS_TEST_DATABASE_URL` সম্পূর্ণ disposable DB-তে সেট করুন। এটি test user ও সংশ্লিষ্ট request/entry তৈরি ও মুছে, কিছু test throttle row মুছে। কখনো real/staging user data থাকা database-এ চালাবেন না।

Local UI preview-এর জন্য test database initialise করার পরে: `NODE_ENV=test STAGING_USER_AUTH=true STAGING_FLOW=true DATABASE_URL=... ADMIN_PASSWORD=... node scripts/dev-staging.js`। এই local test server public production-এ ব্যবহার করবেন না; এটি intentionally minimal। Browser বা server shutdown হলে data চালু থাকা test database অনুযায়ী থাকবে; backup বা ৭ দিনের uptime-এর নিশ্চয়তা নেই।

## Production-এর প্রধান বাকি কাজ
আসল user authentication, MFA/RBAC, transactional double-entry ledger, যাচাইকৃত provider sandbox/API ও reconciliation, KYC/privacy, audit logs, secure operations, বহু-ডিভাইস এবং load/security পরীক্ষা, আলাদা legal ও provider approval। এ ছাড়া real অর্থ বা customer data চালু করবেন না।
