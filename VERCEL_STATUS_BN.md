# MFS Freelance — Vercel ভিত্তি ও বর্তমান অবস্থা

## এখন যা করা হয়েছে
- Static demo ও Vercel route mapping।
- PostgreSQL-backed demo CMS content, revision conflict check ও admin session। `npm run db:init` একবার চালিয়ে schema তৈরি করতে হয়।
- আগের local JSON server আলাদা রাখা হয়েছে; local changes স্বয়ংক্রিয়ভাবে Vercel DB-তে যায় না।
- Test data-এর জন্য opt-in PostgreSQL-backed user registration ও login তৈরি হয়েছে; production-এ বন্ধ। বিস্তারিত `STAGING_AUTH_BN.md`।
- ১৩টি automated test পাস। অস্থায়ী স্থানীয় PostgreSQL 17-এ schema initialization দুবার এবং serverless CMS API-এর login, session, CSRF, publish, conflict, logout ও rate limit পরীক্ষা পাস করেছে। এটি প্রকৃত Vercel environment বা managed database deployment পরীক্ষা নয়।

## এখনো যা করা হয়নি
- Vercel/GitHub-এ deploy বা connection হয়নি।
- Production-grade user authentication, wallet ledger, actual deposit/withdrawal, KYC, payment APIs, commission/VIP/referral, support backend ও প্রশাসনিক workflow বাস্তবায়িত হয়নি। আগের UI শুধুই ডেমো।
- bKash/Nagad/Rocket-এর অনুমোদিত merchant agreement, API documentation ও sandbox onboarding প্রয়োজন; credential chat-এ দেবেন না। Pay-in এবং payout-এর অনুমোদন আলাদা হতে পারে।
- Global demo admin password ও global throttle production-grade নয়। MFA, RBAC, auditing, abuse prevention, persistent monitoring এবং নিরাপত্তা পর্যালোচনা প্রয়োজন।
- কোনো বাস্তব টাকা বা ব্যক্তিগত তথ্য ব্যবহার করবেন না। আইন ও লাইসেন্সের যাচাই আমরা করিনি।

## পরবর্তী কাজ
1. Vercel অ্যাপটি এই কথোপকথনে connect করুন। প্রজেক্ট/অ্যাকাউন্ট নির্বাচন করার জন্য তথ্য তখন পাওয়া যাবে। GitHub integration এখানে সরাসরি উপলব্ধ নয়; repository push/import প্রয়োজনে আপনাকে করতে হবে।
2. Hosting-এর জন্য managed PostgreSQL provider নির্বাচন করুন (যেমন Neon বা Supabase) এবং আলাদা test/staging database তৈরি করুন; connection secret কেবল provider/Vercel settings-এ রাখুন।
3. Provider sandbox documentation, ব্যবসার অনুমোদিত workflow ও অপারেটিং নিয়ম সংগ্রহ করুন; চ্যাটে কোনো secret বা বাস্তব customer data নয়।
4. Production-grade user auth ও admin RBAC, transactional ledger ও manual review workflow; এরপর sandbox provider integration ও reconciliation। Production payment চালুর আগে স্বাধীন নিরাপত্তা ও আইনগত যাচাই।
