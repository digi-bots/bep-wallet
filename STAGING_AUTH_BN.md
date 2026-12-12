# User authentication — staging উন্নয়ন

## যুক্ত হয়েছে
- PostgreSQL-এ পরীক্ষামূলক user registration, username/email/phone দিয়ে login, session এবং logout।
- Per-user salted scrypt password hash, random token-এর শুধু SHA-256 hash database-এ, HttpOnly/SameSite cookie, logout-এ CSRF যাচাই, server-side input validation ও basic global throttling।
- Login ও registration UI ডিফল্টে বন্ধ; শুধু `STAGING_USER_AUTH=true` এবং Vercel Preview/development-এ সক্রিয়। Vercel production-এ ফিচারটি বন্ধ। Dashboard এখনও demo; signed-in staging user-এর নামই কেবল দেখায়, balance বাস্তব নয়।
- PostgreSQL 17-এর অস্থায়ী test database-এ নিবন্ধন, hash, login, duplicate, session, CSRF logout, cross-site check ও production gate পরীক্ষা হয়েছে। প্রকৃত Vercel deployment পরীক্ষা হয়নি।

## চালু করা (শুধু কৃত্রিম টেস্ট ডেটা)
1. আলাদা disposable staging PostgreSQL তৈরি করুন, `DATABASE_URL` ব্যবহার করে `npm run db:init` চালান; আগে `npm ci` চালাতে হবে।
2. Vercel Preview environment-এ `DATABASE_URL`, `STAGING_USER_AUTH=true`, `SECURE_COOKIE=true` এবং admin-এর জন্য শক্তিশালী `ADMIN_PASSWORD` রাখুন। বাস্তব secret শুধু Vercel settings-এ, চ্যাট বা Git-এ নয়।
3. Preview deploy করে test registration ও login পরীক্ষা করুন। Production database বা বাস্তব ব্যবহারকারীর তথ্য নয়।

## এখনো অসম্পূর্ণ
এটি production authentication নয়: email/phone verification, password reset, account recovery, MFA, সুনির্দিষ্ট per-user rate limits, session/device management, audit logs, privacy/consent, account deletion flows এবং independent security review নেই। Global rate limiting-এ সব tester সাময়িকভাবে আটকে যেতে পারে। User dashboard-এর payment, wallet, KYC, VIP, agent ও support backend এখনো ডেমো। বাস্তব অর্থ বা ব্যক্তিগত তথ্য ব্যবহার নয়।
