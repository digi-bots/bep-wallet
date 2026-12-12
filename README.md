# MFS Freelance — ডেমো ও কনটেন্ট অ্যাডমিন

আপনার দেওয়া index এবং পাবলিক পেজের ভিত্তিতে তৈরি একটি GitHub-ready **ডেমো**। Node.js 20 বা তার পরের সংস্করণ প্রয়োজন; PostgreSQL driver install করতে `npm ci` চালান।

## ব্র্যান্ড ও লাইসেন্স

এই ডেমোটি MFS Freelance নামে পুনর্ব্র্যান্ড করা হয়েছে। লাইসেন্সের দাবি স্বাধীনভাবে যাচাই করা হয়নি; কোনো লাইসেন্স নম্বর, অনুমোদন বা শংসাপত্র প্রকল্পে যোগ করা হয়নি। রেফারেন্স ওয়েবসাইটের ডিজাইন, তৃতীয় পক্ষের লোগো, ব্র্যান্ডিং, ছবি ও টেক্সট ব্যবহারের অনুমতি প্রকাশের আগে যাচাই করতে হবে।

## কী আছে

- বাংলা ও ইংরেজি রেসপনসিভ হোমপেজ, স্থানীয় কপি করা দৃশ্যমান লোগো ও ছবি। ইংরেজি পেজের লেখা snapshot; বাংলা admin content সম্পাদনা ইংরেজি লেখাকে অনুবাদ করে না।
- Login ও registration-এ ঐচ্ছিক PostgreSQL-backed **staging account** আছে। ডিফল্টভাবে বন্ধ; কেবল Preview/development-এ flag চালু করলে টেস্ট ফর্ম কাজ করে। Forgot-password বন্ধ; বাস্তব তথ্য ব্যবহার করবেন না।
- ব্যবহারকারী প্রদত্ত source অনুযায়ী `/dashboard.php`-এ ডেমো user dashboard, drawer ও bottom navigation। Dashboard, Deposit, Withdraw, Transactions, VIP, Insight, Account, Notifications, Leaderboard, Support ও Settings-এর দেওয়া HTML-এর ভিত্তিতে demo UI আছে। Gateway, KYC, referrals, statement ও অন্য অজানা পেজ placeholder। এতে authentication, লেনদেন বা ব্যক্তিগত ডেটা নেই।
- `/admin`-এ মোবাইল/ডেস্কটপ উপযোগী কনটেন্ট প্যানেল: overview, landing text, services ও partners সম্পাদনা; server-এ publish। ব্যবহারকারীর দেওয়া MFS FREELANCE v1.9 CSS-এর রং ও responsive স্টাইল বর্তমান HTML-এর জন্য `public/admin-theme.css`-এ অভিযোজিত; হুবহু মূল অ্যাডমিন HTML বা অজানা মেনু নয়।
- লোকাল ড্রাফট, JSON export, online publish ও revision conflict detection। ড্রাফট একই ব্রাউজার/ডিভাইসে থাকে।
- Node API; পাসওয়ার্ডভিত্তিক admin session, HTTP-only cookie, CSRF token, process-local প্রাথমিক rate limiting, asynchronous password verification, version check এবং JSON-file storage।
- Node test এবং GitHub Actions CI।

## চালু করা

Linux / macOS:

```bash
git clone YOUR_REPOSITORY_URL
cd YOUR_REPOSITORY_DIRECTORY
export ADMIN_PASSWORD='replace-with-a-long-random-password'
npm ci
npm start
```

Windows PowerShell:

```powershell
$env:ADMIN_PASSWORD='replace-with-a-long-random-password'
npm ci
npm start
```

- Home: `http://localhost:3000/`
- Admin: `http://localhost:3000/admin`
- User dashboard (demo shell; staging account থাকলে নাম দেখা যায়): `http://localhost:3000/dashboard.php`
- Admin password: আপনার সেট করা `ADMIN_PASSWORD`; অন্তত ১২ অক্ষর। রিপোজিটরিতে কখনো আসল secret commit করবেন না।
- Test: `npm test`

`PORT` দিয়ে পোর্ট এবং `DATA_DIR` দিয়ে writable content directory নির্ধারণ করা যায়। প্রথমবার `data/default.json` থেকে নতুন `content.json` তৈরি হয়। `content.json` Git থেকে বাদ দেওয়া হয়েছে। Local server **JSON-file storage** ব্যবহার করে; Vercel CMS API আলাদা PostgreSQL ব্যবহার করে।

## Vercel + managed PostgreSQL (শুধু CMS demo)

Vercel serverless-এর জন্য আলাদা `api/[...route].js`, `vercel.json` ও `scripts/schema.sql` আছে। Vercel version-এর admin content এবং session PostgreSQL-এ থাকে; staging-only user registration/login-ও PostgreSQL ব্যবহার করে; local `npm start` এখনো পৃথক JSON store ব্যবহার করে। দুটো পরস্পর sync হয় না।

1. GitHub repository-তে project push করে Vercel থেকে import করুন। Node.js প্রকল্প deploy করুন।
2. একটি আলাদা **staging** PostgreSQL (যেমন managed PostgreSQL provider) তৈরি করুন। প্রথমবার `npm ci` চালানোর পরে ডাটাবেসের নিরাপদ connection string `DATABASE_URL` হিসেবে কেবল নিজের terminal environment-এ সেট করে `npm run db:init` চালান। এটি table তৈরি এবং প্রথমবার default content যুক্ত করে; বিদ্যমান content overwrite করে না। আসল credentials কখনো repository বা chat-এ দেবেন না।
3. Vercel Project Settings → Environment Variables-এ `DATABASE_URL`, দীর্ঘ র‍্যান্ডম `ADMIN_PASSWORD` ও `SECURE_COOKIE=true` দিন; staging ও production-এর database ও secrets আলাদা রাখুন। ইচ্ছাকৃত deploy ছাড়া public production-এ বাস্তব data দেবেন না।
4. কৃত্রিম তথ্য দিয়ে শুধু Preview-তে user registration/login পরীক্ষা করতে Preview environment-এ `STAGING_USER_AUTH=true` দিন; production environment-এ ফিচারটি বন্ধ থাকবে। পৃথক staging database ব্যবহার করুন। এটি email verification, password recovery, KYC বা production auth নয়।
5. Redeploy করার পরে `/api/content`, `/admin`, login, publish, restart/persistence, CSRF ও conflict যাচাই করুন। এই workspace থেকে প্রকৃত Vercel deployment বা live managed database পরীক্ষা করা হয়নি।
6. Login throttle সম্পূর্ণ app-এর জন্য global; ৫টি ব্যর্থ চেষ্টা থেকে সব admin সাময়িকভাবে lock হতে পারেন। এটি কেবল demo safety measure; production-এ provider/CDN-level access control ও rate limiting দরকার।

`npm run test:postgres` চালাতে `MFS_TEST_DATABASE_URL` সেট করুন, **শুধু সম্পূর্ণ আলাদা expendable test database-এ**। এই test content update করে এবং test database-এর সব admin sessions ও throttle rows মুছে ফেলে। কোনো staging বা production database-এ এটি চালাবেন না।

## GitHub + অন্য আলাদা হোস্টিং

1. নিজের GitHub repository-তে এই ফাইলগুলো push করুন।
2. Node.js server সমর্থন করে এমন hosting/VPS-এ repository deploy করুন। Start command `npm start`, Node 20+ এবং একটি দীর্ঘ র‍্যান্ডম `ADMIN_PASSWORD` environment variable ব্যবহার করুন।
3. Published content টিকিয়ে রাখতে **persistent disk** mount করে `DATA_DIR` সেই writable directory-তে সেট করুন। Ephemeral filesystem-এ restart বা redeploy-এর পর data হারাতে পারে। এটা single-instance JSON storage; multiple instance বা serverless deploy-এর জন্য উপযুক্ত নয়।
4. HTTPS reverse proxy ব্যবহার করুন এবং HTTPS পরিবেশে `SECURE_COOKIE=true` দিন। Backup, monitoring ও access control নিজে কনফিগার করুন। Login rate limit `socket.remoteAddress` ব্যবহার করে, `X-Forwarded-For` বিশ্বাস করে না; reverse proxy-র পেছনে সকল client একই IP হিসেবে গণ্য হতে পারে। Proxy-তে trusted IP-aware rate limiting ও access control আলাদা করে কনফিগার করতে হবে।

GitHub Pages শুধু static hosting করে; এটি এই Node API, authentication বা JSON storage চালাতে পারে না। Hosting থেকে Node app-কে domain root-এ প্রকাশ করুন; relative subdirectory deployment এই সংস্করণে সমর্থিত নয়।

## অ্যাডমিন ও অফলাইন আচরণ

- Landing text, services ও partners পরিবর্তন করলে একই ব্রাউজারের localStorage-এ draft থাকে। Publish না করা পর্যন্ত তা public site-এ দেখা যাবে না।
- Draft & sync পেজ থেকে draft restore/export/discard বা server-এর কনটেন্ট reload করা যায়। অন্য কেউ এর মধ্যে publish করলে 409 conflict হবে; publish চলাকালে করা নতুন সম্পাদনা লোকাল draft থাকে; discard করতে সার্ভার থেকে নতুন করে content লোড হতে হবে; ড্রাফট export করুন, server content reload করে পরিবর্তন পুনরায় প্রয়োগ করুন।
- ইন্টারনেট বিচ্ছিন্ন হওয়ার আগে অ্যাডমিন খোলা এবং authenticated থাকলে কাজের ড্রাফট ব্রাউজারে রাখা সম্ভব। এটি PWA/service-worker offline app নয়; offline অবস্থায় নতুন করে অ্যাপ লোড বা লগইন করা যাবে এমন নিশ্চয়তা নেই। localStorage গোপনীয় নয়, তাই সেখানে আর্থিক বা ব্যক্তিগত তথ্য রাখবেন না।
- লোগোর ফাইলপাথ `assets/` বা `uploads/`-এর বিদ্যমান ফাইল হতে হবে। নতুন ফাইল deploy করে তবে path ব্যবহার করুন; dashboard-এ upload ফিচার নেই।

## গুরুত্বপূর্ণ সীমাবদ্ধতা

- মূল সাইটের লগইনের ভেতরের পেজ, admin source, API ও database পাওয়া যায়নি; সেসবের সম্পূর্ণ clone নয়। Public login/register দেখা গেছে, কিন্তু মূল backend পাওয়া যায়নি। নতুন staging-only user auth এই প্রজেক্টের নিজস্ব বাস্তবায়ন; মূল সাইটের clone নয়। Forgot password, policy, support এবং গোপন মেনুগুলোর জন্য কার্যকর backend এখানে নেই।
- Deposit-এর method/amount selection, নির্দিষ্ট demo পরিমাণে next step, history filter, account modal, theme toggle ও notification read কেবল ব্রাউজারের demo interaction। কোনো টাকা, payment account, ticket, profile বা password-change submit/save হয় না। কেবল flag চালু থাকা staging registration-এ test account ও hashed password সংরক্ষিত হয়। VIP rate ও limit দেওয়া HTML-এর নমুনা; যাচাই করা হয়নি।
- Payment, wallet ledger, balance, transaction, KYC, agent accounts, support chat, এবং gateway integrations **বাস্তব নয়**। সংখ্যা ও লেনদেন নমুনা। Fake activity polling বাদ দেওয়া হয়েছে।
- উৎসের লেখা/পরিসংখ্যান/পার্টনারশিপ/সিকিউরিটি দাবি এবং ব্র্যান্ড-লোগো যাচাই করা হয়নি; প্রকাশের আগে অধিকার ও তথ্য যাচাই করে প্রয়োজনমতো সরিয়ে বা বদলে দিন। Font Awesome ও Google Fonts বাহ্যিক CDN থেকে লোড হয়।
- এটি একটি prototype, production financial system নয়। JSON store, single admin password এবং in-memory session একাধিক সার্ভার বা উচ্চ নিরাপত্তার জন্য যথেষ্ট নয়। অর্থ বা ব্যক্তিগত তথ্য ব্যবহারের আগে নিরাপদ multi-user authentication, RBAC, database/transactional ledger, auditing, encrypted storage, backups, security review ও প্রযোজ্য আইনগত অনুমোদন লাগবে।

## Staging user authentication

`STAGING_USER_AUTH=true` কেবল Vercel Preview/development বা `NODE_ENV=test`-এ কার্যকর; `VERCEL_ENV=production`-এ বন্ধ। Registration-এ কৃত্রিম নাম, ইউনিক test username, `.invalid` email ও ১২+ অক্ষরের test password ব্যবহার করুন। ফোন ফরম্যাট যাচাই আছে; এটি যাচাইকৃত ফোন নয়। User password per-user salt দিয়ে scrypt hash হয়, session token-এর hash ডাটাবেসে রাখা হয়, cookie HttpOnly/SameSite এবং HTTPS-এ Secure। ইমেইল/ফোন যাচাই, recovery, user MFA, verified identity, consent, data retention এবং অনেক নিরাপত্তা নিয়ন্ত্রণ নেই। Global rate limit পরীক্ষামূলক; একাধিক tester একে অপরকে আটকে দিতে পারে। কখনো customer credentials বা PII দিয়ে পরীক্ষা করবেন না।

`npm run test:user-postgres` কেবল `MFS_TEST_DATABASE_URL`-এ চিহ্নিত **সম্পূর্ণ disposable test database**-এ চালান। এটি test user যোগ/মুছে এবং staging throttle rows মুছে ফেলে। প্রথমে একই test DB-তে `npm run db:init` চালান।

## Synthetic flow lab

কৃত্রিম test unit দিয়ে registration → demo deposit → admin review → demo withdrawal পরীক্ষার জন্য `/sandbox.html` যোগ করা হয়েছে। এটি default বন্ধ, Vercel Preview/development এবং `STAGING_USER_AUTH=true`, `STAGING_FLOW=true` থাকলেই চালু; production নয়। বিস্তারিত `SANDBOX_FLOW_BN.md`। বাস্তব অর্থ বা ব্যক্তিগত তথ্য দেবেন না।
