# উন্নয়ন আপডেট — MFS Freelance

## এই ধাপে সম্পন্ন
- Admin login-এ asynchronous password verification, concurrent hash সীমা, concurrent requests-এর আগেই attempt গণনা, নির্দিষ্ট মেয়াদের rate limit ও expiry cleanup। এগুলো process-local; proxy বা multiple server-এর production security নয়।
- Expired admin session ও পুরোনো login-attempt map পরিষ্কার করার ব্যবস্থা।
- Admin publish চলাকালে করা নতুন সম্পাদনা হারিয়ে না গিয়ে লোকাল draft হিসেবে থাকে। Draft discard করার আগে সর্বশেষ server content সফলভাবে লোড হয়; offline-এ discard ব্যর্থ হলে draft থেকে যায়।
- Server revision এবং পুরোনো draft revision আলাদাভাবে দেখানো ও conflict সতর্কতা।
- CSRF, invalid content, rate limit ও Secure cookie configuration পরীক্ষার পাশাপাশি content restart-এর পর টিকে থাকে কি না তার automated test যুক্ত। `npm test`: ১০টি পাস।

## সীমাবদ্ধতা
- এই পরিবর্তনগুলো staging-এর মান উন্নত করে; real-money production তৈরি করে না। User registration/login, wallet ledger, payment integration, KYC ও support backend বাস্তব নয়।
- JSON storage কেবল এক instance-এর জন্য; persistent disk ছাড়া data হারানোর ঝুঁকি আছে। Backup/restore, production TLS, MFA, RBAC, audit log, monitoring, legal ও independent security review এখনও প্রয়োজন।
- Rate limit server process-এ থাকে এবং socket IP ব্যবহার করে। Reverse proxy-র পেছনে সব request একই address হিসেবে দেখা যেতে পারে; external access control ও rate limiting প্রয়োজন।
- Browser-এ সম্পূর্ণ UI interaction, ৭ দিনের uptime, load test ও penetration test এই ধাপে চালানো হয়নি।
- `PRODUCTION_READINESS_BN.md` একটি আগের পর্যবেক্ষণের রিপোর্ট; সে রিপোর্টের synchronous password hashing মন্তব্য বর্তমান কোডে প্রযোজ্য নয়। তার মূল NO-GO সিদ্ধান্ত এখনো অপরিবর্তিত।
