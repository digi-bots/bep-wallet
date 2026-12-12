# Production readiness যাচাই ও ৭ দিনের টেস্ট পরিকল্পনা

**যাচাইয়ের তারিখ:** ১ ডিসেম্বর ২০২৬  
**পরিধি:** workspace-এর MFS Freelance ডেমো প্রজেক্টের কোড পর্যালোচনা ও বিচ্ছিন্ন লোকাল API পরীক্ষা। কোনো hosting, domain, live gateway, production database বা ৭ দিনের পর্যবেক্ষণ যাচাই করা হয়নি।

## সিদ্ধান্ত: প্রকৃত production-এর জন্য NO-GO

এই সংস্করণ একটি UI ও content-management **ডেমো**। প্রকৃত টাকা, গ্রাহক অ্যাকাউন্ট, পাসওয়ার্ড, পরিচয়পত্র বা অন্য ব্যক্তিগত তথ্য নিয়ে production test চালাবেন না। সীমিত ৭ দিনের **private staging/UAT** কেবল কৃত্রিম তথ্য ব্যবহার করে চালানো যেতে পারে, যদি আলাদা access-controlled environment এবং নিচের শর্তগুলো থাকে।

## এখন পর্যন্ত যা পরীক্ষা করা হয়েছে

- `npm test`: ৬টি automated test পাস। এর মধ্যে public pages, admin login, অনুমতি ছাড়া content update প্রত্যাখ্যান, revision conflict, logout ও demo route পরীক্ষা আছে।
- `node --check`: server, admin JS, dashboard JS ও dashboard views-এর syntax পাস।
- বিচ্ছিন্ন অস্থায়ী সার্ভারে: CSRF header ছাড়া admin content write → 403; পাঁচটি ভুল password-এর পরে ষষ্ঠ প্রচেষ্টা → 429; cookie-তে HttpOnly ও SameSite=Strict আছে।
- একই পরীক্ষায়: default configuration-এ admin cookie-তে Secure flag নেই। `SECURE_COOKIE=true` সেট করতে হয়; সেটি অবশ্যই HTTPS-এ যাচাই করতে হবে। App নিজে HTTPS দেয় না।
- Response-এ X-Frame-Options এবং X-Content-Type-Options আছে; app নিজে CSP বা HSTS পাঠায় না। Proxy বা hosting দেয় কি না তা যাচাই করা হয়নি।
- এসব পরীক্ষা পুরো security audit, browser/device compatibility, load, penetration, backup restore কিংবা সাত দিনের uptime পরীক্ষার বিকল্প নয়।

## প্রধান বাধা

1. **অর্থ ও ব্যবহারকারীর কাজ চালু নয়।** User login/register, wallet ledger, payment, deposit/withdraw, KYC, accounts, notification backend, support ও gateway integration বাস্তবায়িত নয়; ফর্ম নিষ্ক্রিয় বা ডেমো। ডেমো ডেটা ও VIP হিসাব বাস্তব অর্থের ফলাফল নয়।
2. **Admin production-grade নয়।** একটিমাত্র পরিবেশে দেওয়া পাসওয়ার্ড; individual accounts, MFA, role-based access এবং security audit trail নেই। Sessions ও rate limits process memory-তে; restart-এ হারায় এবং একাধিক instance-এ সমন্বিত নয়। Reverse proxy-র পেছনে IP শনাক্তকরণও যাচাই হয়নি। Synchronous password hashing অনুরোধের সময় event loop ব্লক করতে পারে।
3. **Data durability/scale অপর্যাপ্ত।** Content একটি JSON ফাইলে; single instance-এর জন্য, transactional DB নয়। Persistent disk, offsite backup এবং restore পরীক্ষা ছাড়া restart/redeploy-এ তথ্য হারাতে পারে। Offline draft শুধু browser localStorage-এ; একে অন্য ডিভাইসে sync বা আর্থিক ডেটা হিসেবে ব্যবহার করা যাবে না।
4. **Deployment security অসম্পূর্ণ।** HTTPS app নিজে চালায় না। `SECURE_COOKIE=true`, TLS ও hosting/reverse proxy configuration প্রয়োজন। CSP/HSTS, secret management, monitoring, error alerting, security review ও incident response প্রতিষ্ঠিত নয়। Public internet-এ admin দেওয়ার আগে বাইরের authentication/IP access control এবং স্বাধীন নিরাপত্তা পরীক্ষা প্রয়োজন।
5. **Marketing ও compliance।** উৎসের পরিসংখ্যান, partnership, security claim, VIP terms ও লোগোগুলোর সত্যতা/অধিকার যাচাই করা হয়নি। Public release-এর আগে ভুল দাবি সরাতে বা যাচাই করতে হবে এবং প্রযোজ্য আইন, পেমেন্ট-provider ও লাইসেন্স বিষয়ক পরামর্শ নিতে হবে।

## ৭ দিনের নিরাপদ private staging/UAT পরিকল্পনা

**পূর্বশর্ত:** production থেকে আলাদা, অনুমোদিত পরীক্ষকদের জন্য access-controlled staging domain; বাস্তব গ্রাহক ও বাস্তব অর্থ নয়; স্পষ্ট DEMO/STAGING banner; আসল ব্র্যান্ড/পরিসংখ্যান যাচাই না হলে সরান। HTTPS ও `SECURE_COOKIE=true`, environment-এ র‍্যান্ডম unique admin secret, সর্বনিম্ন প্রয়োজনে access, single instance এবং persistent `DATA_DIR`। Admin-কে পাবলিক ইন্টারনেট থেকে রক্ষা করুন। Monitoring, alert ও backup/restore-এর দায়িত্বপ্রাপ্ত ব্যক্তি নির্ধারণ করুন। ডেমো পাসওয়ার্ড ব্যবহার করবেন না।

| দিন | পরীক্ষার উদ্দেশ্য | প্রমাণ/পাসের শর্ত |
|---|---|---|
| ১ | Deploy, HTTPS, access control, cookie ও আলাদা data directory | কেবল অনুমোদিত tester ঢুকতে পারে; admin cookie-তে Secure, HttpOnly, SameSite; banners দেখা যায়। |
| ২ | Mobile/desktop browser ও সব উপলব্ধ menu | নির্বাচিত মোবাইল ও ডেস্কটপ ব্রাউজারে layout, drawer, dark mode, links ঠিক; placeholder নথিবদ্ধ। |
| ৩ | Admin content edit, publish, revision conflict | পরিবর্তন প্রকাশ হয়; দুই concurrent draft থেকে পুরোনো version overwrite না করে conflict দেয়। |
| ৪ | Offline draft ও recovery | ড্রাফট সেই একই browser-এ টিকে; offline-এ publish আটকে থাকে; অনলাইনে ফিরে সঠিক revision থেকে প্রকাশ হয়। এটি offline-first app নয়। |
| ৫ | Backup/restore ও restart | স্বাধীন backup তৈরি, আলাদা environment-এ restore করে content মেলে; restart/redeploy-এর পর data টিকে। |
| ৬ | Availability, error log ও সীমিত load | আগে থেকে নির্ধারিত সীমার মধ্যে test traffic; latency/error/disk মাপা হয়, alert ও rollback যাচাই হয়। অনুমতি ছাড়া third-party site-এ load test নয়। |
| ৭ | Regression, সমস্যা তালিকা, সিদ্ধান্ত | ১–৬ দিনের লগ review, unresolved issues তালিকা ও দায়িত্বপ্রাপ্ত ব্যক্তির sign-off; production decision আলাদাভাবে। |

**Monitoring প্রস্তাব:** host/provider থেকে uptime, HTTP errors, response time, disk space, backups ও restart alerts সেট করুন; checks-এর ব্যবধান ও threshold test traffic অনুযায়ী ঠিক করুন। ৭ দিনের পরীক্ষা শুধু সেই সময়ের পরিমাপ; ভবিষ্যতের uptime বা নিরাপত্তার নিশ্চয়তা নয়।

## Production-এ যাওয়ার আগে

প্রকৃত scope ও আইনগত প্রয়োজন নির্ধারণ; সঠিক user/admin authentication, MFA/RBAC ও audit log; transactional database ও double-entry ledger; অনুমোদিত payment provider sandbox integration ও reconciliation; KYC/privacy নিরাপত্তা; incident response ও disaster recovery; স্বাধীন security review ও আইনগত যাচাই; automated integration, browser, concurrency, load ও recovery পরীক্ষা সম্পন্ন করতে হবে। কোনো real-money flow সক্রিয় করার আগে এসব ও অন্যান্য প্রযোজ্য শর্তে আলাদা sign-off প্রয়োজন।
