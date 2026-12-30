## [1.16.4](https://github.com/disane87/scrape-dojo/compare/v1.16.3...v1.16.4) (2026-12-30)

### 🛠️ Fixes

- **🐳 docker:** build a native arm64 image (#220) ([d9b1637](https://github.com/disane87/scrape-dojo/commit/d9b1637c5df2a30394170ff23bd1aaa57b111167)), closes [#220](https://github.com/disane87/scrape-dojo/issues/220)

## [1.16.3](https://github.com/disane87/scrape-dojo/compare/v1.16.2...v1.16.3) (2026-12-30)

### 🛠️ Fixes

- **🎨 ui:** keep an empty number variable empty in the run dialog (#218) ([51b74a0](https://github.com/disane87/scrape-dojo/commit/51b74a01704bf07a5faa8bb033f8b9eb792377d4)), closes [#218](https://github.com/disane87/scrape-dojo/issues/218)

## [1.16.2](https://github.com/disane87/scrape-dojo/compare/v1.16.1...v1.16.2) (2026-12-28)

### 🛠️ Fixes

- **🕷️ scrape:** keep passkey dialogs from blocking the login (#215) ([8be83e1](https://github.com/disane87/scrape-dojo/commit/8be83e16942a3a5ab4c9b3e019966e865052c6e3)), closes [#215](https://github.com/disane87/scrape-dojo/issues/215) [#137](https://github.com/disane87/scrape-dojo/issues/137)

## [1.16.1](https://github.com/disane87/scrape-dojo/compare/v1.16.0...v1.16.1) (2026-12-25)

### 🛠️ Fixes

- **🐳 docker:** build the release image although puppeteer dropped other platforms (#214) ([28dd509](https://github.com/disane87/scrape-dojo/commit/28dd5099c3ee9a171efa1290bb3e33149ca8618d)), closes [#214](https://github.com/disane87/scrape-dojo/issues/214)

## [1.16.0](https://github.com/disane87/scrape-dojo/compare/v1.15.1...v1.16.0) (2026-12-24)

### 🚀 Features

- add a visual workflow editor, REST and MCP access and a rebuilt UI (#213) ([e70833b](https://github.com/disane87/scrape-dojo/commit/e70833b133f2a5a2c1d528556a049aeb5236db5b)), closes [#213](https://github.com/disane87/scrape-dojo/issues/213) [#160](https://github.com/disane87/scrape-dojo/issues/160) [#169](https://github.com/disane87/scrape-dojo/issues/169) [#164](https://github.com/disane87/scrape-dojo/issues/164) [#165](https://github.com/disane87/scrape-dojo/issues/165)

### 📔 Docs

- add Subthiel footer to README (#192) ([1c06c74](https://github.com/disane87/scrape-dojo/commit/1c06c740a14ee3bf7e2e001a9d756de272fbdce6)), closes [#192](https://github.com/disane87/scrape-dojo/issues/192)

## [1.15.1](https://github.com/disane87/scrape-dojo/compare/v1.15.0...v1.15.1) (2026-06-16)

### 🛠️ Fixes

- **🎨 ui:** align @angular packages to 21.2 to fix production build (#115) ([e2c98a5](https://github.com/disane87/scrape-dojo/commit/e2c98a554e8e23008b32c45ee9f06159581c8194)), closes [#115](https://github.com/disane87/scrape-dojo/issues/115)

## [1.15.0](https://github.com/disane87/scrape-dojo/compare/v1.14.1...v1.15.0) (2026-06-16)

### 🚀 Features

- **🗄️ db:** bundle pg and mysql2 drivers + fix docker build (#114) ([f8b33f4](https://github.com/disane87/scrape-dojo/commit/f8b33f403a5c061860e2f438e5d60370b5abb9e0)), closes [#114](https://github.com/disane87/scrape-dojo/issues/114)

## [1.14.1](https://github.com/disane87/scrape-dojo/compare/v1.14.0...v1.14.1) (2026-06-16)

### 🛠️ Fixes

- **🔐 auth:** make Quick Start usable with MFA enabled by default ([ca6726a](https://github.com/disane87/scrape-dojo/commit/ca6726af0b8131823c9e8880c90c84d0f34b7d99)), closes [#112](https://github.com/disane87/scrape-dojo/issues/112)
- **🕷️ scrape:** write example Amazon downloads to mounted ./downloads volume (#106) ([668fe95](https://github.com/disane87/scrape-dojo/commit/668fe959754d2e6490b7ebd880991676a46ef2ff)), closes [#106](https://github.com/disane87/scrape-dojo/issues/106)

## [1.14.0](https://github.com/disane87/scrape-dojo/compare/v1.13.2...v1.14.0) (2026-03-12)

### 🚀 Features

- **🎨 ui:** replace raw debug view with artifacts-only panel ([8d358d1](https://github.com/disane87/scrape-dojo/commit/8d358d17b9eea25e9dfaf2d507283b851fdaa00f))

### 🛠️ Fixes

- **🎨 ui:** enable scrolling in live logs panel ([a03d8ab](https://github.com/disane87/scrape-dojo/commit/a03d8ab58363479b1c0b3e87ebcbe5f279373482))
- **🎨 ui:** fix live logs scrollbar by constraining height chain ([1e8b9a6](https://github.com/disane87/scrape-dojo/commit/1e8b9a656cedceecc6ab032e6728b2bbdc6ccc39))
- **🎨 ui:** render card artifacts per item and fix download button ([b0587bc](https://github.com/disane87/scrape-dojo/commit/b0587bcc4c4cda91aeecd23fd611c9ce6a2c4fbb))
- **🕷️ scrape:** accumulate invoice artifacts across loop iterations ([b4cc383](https://github.com/disane87/scrape-dojo/commit/b4cc38376bfa3da6544413f85c57248677e1ce6e))
- **🕷️ scrape:** add missing actions to JSON schema ([b1e3277](https://github.com/disane87/scrape-dojo/commit/b1e3277421647dee2aa7c9e245cda359aeefb83c))
- **🕷️ scrape:** fix duplicate amazon/ in invoice download path ([313fd60](https://github.com/disane87/scrape-dojo/commit/313fd60cb1c4524b65aed754778288019c1fec9b))
- **🕷️ scrape:** remove month subdirectory from Amazon invoice path ([4d4b1c6](https://github.com/disane87/scrape-dojo/commit/4d4b1c631b6ffebff6440377510ce80350724745))
- **🕷️ scrape:** save Amazon invoices flat in ./documents/amazon/ ([17ca2be](https://github.com/disane87/scrape-dojo/commit/17ca2be1cfa345c86d01d6a2c785fee60c70ac33))
- **🖥️ api:** redact secrets from SSE event stream ([5859336](https://github.com/disane87/scrape-dojo/commit/5859336bbef7220d311e45743b35da9809f4aafd)), closes [#72](https://github.com/disane87/scrape-dojo/issues/72)

### 📔 Docs

- **📔 docs:** document download path folder structure with scrapeId ([cf4f105](https://github.com/disane87/scrape-dojo/commit/cf4f10564a12ea118bb061025a8a760cfa1a8283))

## [1.13.2](https://github.com/disane87/scrape-dojo/compare/v1.13.1...v1.13.2) (2026-03-12)

### 🛠️ Fixes

- **🕷️ scrape:** add date to invoice filenames and fix stale orderId bug ([f2c0d35](https://github.com/disane87/scrape-dojo/commit/f2c0d354ac98acbba3d02ec675b8e7809e224d6c))
- **🕷️ scrape:** handle boolean conditions in action params and fix Amazon login flow ([e0e78ba](https://github.com/disane87/scrape-dojo/commit/e0e78ba277c2a93c78200183b55c8cfd1c8fa764))
- **🕷️ scrape:** reset invoice links before extractAll to prevent stale data ([2d79575](https://github.com/disane87/scrape-dojo/commit/2d79575bb7ac57599170110c2ab4c135d82fc762)), closes [#56](https://github.com/disane87/scrape-dojo/issues/56)
- **🕷️ scrape:** wait for actual download links before extractAll ([72dfb4a](https://github.com/disane87/scrape-dojo/commit/72dfb4a253becb260a4b2df5a80395cedf065437))
- **🖥️ api:** redact secrets from logs and SSE events ([f02dc06](https://github.com/disane87/scrape-dojo/commit/f02dc067ea9d39269a180f051bce2785e757726f)), closes [#72](https://github.com/disane87/scrape-dojo/issues/72)

## [1.13.1](https://github.com/disane87/scrape-dojo/compare/v1.13.0...v1.13.1) (2026-03-11)

### 🛠️ Fixes

- **📌 deps:** update Angular to 21.1.6 and NestJS to 11.1.16 for security fixes ([2270c21](https://github.com/disane87/scrape-dojo/commit/2270c21bbdb875f1d9f6e5e6d4fa6d32c65b61af)), closes [#84](https://github.com/disane87/scrape-dojo/issues/84) [#85](https://github.com/disane87/scrape-dojo/issues/85) [#89](https://github.com/disane87/scrape-dojo/issues/89) [#90](https://github.com/disane87/scrape-dojo/issues/90) [#97](https://github.com/disane87/scrape-dojo/issues/97) [#37](https://github.com/disane87/scrape-dojo/issues/37)

### 🤖 CI

- **📌 deps:** add Dependabot auto-merge workflow for minor updates ([95b79ad](https://github.com/disane87/scrape-dojo/commit/95b79ad7a65456879235a91c4c3f6940551a70fe))
- migrate GitHub Actions to Node.js 24 and fix CI annotations ([648fbb7](https://github.com/disane87/scrape-dojo/commit/648fbb7b14e150ec46761a54361a77eb2ff8aa8d))

## [1.13.0](https://github.com/disane87/scrape-dojo/compare/v1.12.0...v1.13.0) (2026-03-11)

### 🚀 Features

- **🕷️ scrape:** add initial scrape configuration for testing and remove obsolete order PDF scraper ([14bab2d](https://github.com/disane87/scrape-dojo/commit/14bab2d03c53ae78e653dbd43a1af2fe7e214f7b))

### 🛠️ Fixes

- **🐳 docker:** copy scripts directory into builder stage ([0116629](https://github.com/disane87/scrape-dojo/commit/0116629f586008acdf97d334112c023d7b322da7))
- **🗄️ db:** handle null loopData when parsing run action details ([ce80865](https://github.com/disane87/scrape-dojo/commit/ce8086599e0926b1c62ab4dd5b78c8baf9f779d0))

## [1.12.0](https://github.com/disane87/scrape-dojo/compare/v1.11.2...v1.12.0) (2026-03-11)

### 🚀 Features

- **🕷️ scrape:** recursively load config files from subdirectories ([ba1e050](https://github.com/disane87/scrape-dojo/commit/ba1e0503d952be54a4eceb2cbfb756454c0e29bb))

## [1.11.2](https://github.com/disane87/scrape-dojo/compare/v1.11.1...v1.11.2) (2026-03-11)

### 🛠️ Fixes

- **🎨 ui:** center timeline node on vertical line in workflow history ([c93235f](https://github.com/disane87/scrape-dojo/commit/c93235fb7de0c379acb47f02b435a01652de6efb))
- **🎨 ui:** fix template rendering bugs in secrets manager and run dialog ([6f1373a](https://github.com/disane87/scrape-dojo/commit/6f1373a6b6456e1d832b473edfbdd4a3eff7c11c))
- **🎨 ui:** use single route definition to prevent component recreation on tab/run switch ([be8d4c9](https://github.com/disane87/scrape-dojo/commit/be8d4c99288e1863c890b411515bc1f6ce63d967)), closes [#55](https://github.com/disane87/scrape-dojo/issues/55) [#70](https://github.com/disane87/scrape-dojo/issues/70)
- **🐳 docker:** run update-version before UI build to fix stale version display ([f0217ae](https://github.com/disane87/scrape-dojo/commit/f0217ae0341454a82967c240cb7fd9eca5f2a5d6))
- **🖥️ api:** add @Public() to SSE events endpoint to fix 401 errors ([811ae80](https://github.com/disane87/scrape-dojo/commit/811ae80db66c96e68dac92085585deeffcf89a0a)), closes [#55](https://github.com/disane87/scrape-dojo/issues/55) [#70](https://github.com/disane87/scrape-dojo/issues/70)

### 📔 Docs

- add documentation requirements for user-facing features and environment variables ([e7eabda](https://github.com/disane87/scrape-dojo/commit/e7eabdacdeb49718dde53f5305594dd135857fe2))
- update README and user guide with icon formats and webhook trigger status ([60ab489](https://github.com/disane87/scrape-dojo/commit/60ab489547bdac0dcab61b826b43b892317684cb))

## [1.11.1](https://github.com/disane87/scrape-dojo/compare/v1.11.0...v1.11.1) (2026-03-10)

### 🛠️ Fixes

- improve language detection and storage logic in index page ([6cf0885](https://github.com/disane87/scrape-dojo/commit/6cf08852178d611b82f032184a7199823dafd3b2))
- update overflow styles in auth components and global styles for better scrolling behavior ([b81ba34](https://github.com/disane87/scrape-dojo/commit/b81ba349042548c147a3c9f39e005603cbbe7edd)), closes [#69](https://github.com/disane87/scrape-dojo/issues/69)

### 📔 Docs

- **📔 docs:** add required env vars to Docker deployment examples ([b768ab5](https://github.com/disane87/scrape-dojo/commit/b768ab5771f42dc75b1b1381444a592a198ac5c0)), closes [#68](https://github.com/disane87/scrape-dojo/issues/68)
- add required env vars to quickstart guide and README ([190742a](https://github.com/disane87/scrape-dojo/commit/190742a1332e3538a0d872020bf4c7c51305940e)), closes [#68](https://github.com/disane87/scrape-dojo/issues/68)
- update artifacts documentation to include links and file support in descriptions ([97283d8](https://github.com/disane87/scrape-dojo/commit/97283d8309c24c633af5072128ef5d5fec7ddc09))

## [1.11.0](https://github.com/disane87/scrape-dojo/compare/v1.10.1...v1.11.0) (2026-03-09)

### 🚀 Features

- **🖥️ api:** add browser proxy support via SCRAPE_DOJO_PROXY_URL ([0841545](https://github.com/disane87/scrape-dojo/commit/08415455a63dd1ebd1c5c32e5eab86830a350f3a)), closes [#32](https://github.com/disane87/scrape-dojo/issues/32)

### 🛠️ Fixes

- **🎨 ui:** remove bypassSecurityTrustHtml to prevent XSS in card artifacts ([da3b2aa](https://github.com/disane87/scrape-dojo/commit/da3b2aaaaa013eeefc0301ef0fe2494cc1fbcd88)), closes [#25](https://github.com/disane87/scrape-dojo/issues/25)
- **🖥️ api:** use hash-based dedup key for artifact extraction ([d0aa063](https://github.com/disane87/scrape-dojo/commit/d0aa0636db37efc359582afd01472376c18591dc)), closes [#29](https://github.com/disane87/scrape-dojo/issues/29)
- **🖥️ api:** use one-time SSE tickets instead of JWT in query params ([17081d6](https://github.com/disane87/scrape-dojo/commit/17081d631c22d3ec3467a6fbc8b244de6f776132)), closes [#55](https://github.com/disane87/scrape-dojo/issues/55)

### ♻️ Refactor

- **🎨 ui:** remove debug console.log calls from services and components ([3c5e570](https://github.com/disane87/scrape-dojo/commit/3c5e57047d7ffdf9c1930648e8ee499161f8c0da)), closes [#28](https://github.com/disane87/scrape-dojo/issues/28)
- **🖥️ api:** replace string-based BreakLoop with typed BreakLoopError ([b3d6cfe](https://github.com/disane87/scrape-dojo/commit/b3d6cfee80ca3e0110af18d4c7a2df78f6ae192a)), closes [#30](https://github.com/disane87/scrape-dojo/issues/30)

## [1.10.1](https://github.com/disane87/scrape-dojo/compare/v1.10.0...v1.10.1) (2026-03-09)

### 🛠️ Fixes

- **🖥️ api:** redact variable values in debug log output ([3d2f121](https://github.com/disane87/scrape-dojo/commit/3d2f1217452b63f53cd8abd5834f16b75ea9e096)), closes [#54](https://github.com/disane87/scrape-dojo/issues/54)
- **🖥️ api:** respect SCRAPE_DOJO_NODE_ENV for puppeteer headless mode ([670eb2e](https://github.com/disane87/scrape-dojo/commit/670eb2e1d6d930bca97dc01d39be980f01e24cc8)), closes [#33](https://github.com/disane87/scrape-dojo/issues/33)

### ♻️ Refactor

- **🎨 ui:** replace deprecated toPromise with firstValueFrom ([8f14a36](https://github.com/disane87/scrape-dojo/commit/8f14a36eb64bafbd909d19e1aaf2f48f081778d1)), closes [#26](https://github.com/disane87/scrape-dojo/issues/26)
- **🖥️ api:** replace console.log with NestJS Logger in action registry ([c64785b](https://github.com/disane87/scrape-dojo/commit/c64785bceeaaf7328e45211c103471ba4a4d10f8)), closes [#31](https://github.com/disane87/scrape-dojo/issues/31)

## [1.10.0](https://github.com/disane87/scrape-dojo/compare/v1.9.0...v1.10.0) (2026-03-09)

### 🚀 Features

- **🎨 ui:** add docs link to sidebar version footer ([0e3ad82](https://github.com/disane87/scrape-dojo/commit/0e3ad82ee4df836f985d58e71559347da279cf90)), closes [#56](https://github.com/disane87/scrape-dojo/issues/56)
- **🎨 ui:** add docs link to user menu and status modal footer ([76471f3](https://github.com/disane87/scrape-dojo/commit/76471f37d8ae3ee22b6ea1795af6147d81d06dfc)), closes [#56](https://github.com/disane87/scrape-dojo/issues/56)
- **🎨 ui:** show version, commit hash and docs link in status modal footer ([5a5bc7d](https://github.com/disane87/scrape-dojo/commit/5a5bc7d7d6f5b5d036e8b7ba4f6ddccb87f338ef)), closes [#56](https://github.com/disane87/scrape-dojo/issues/56)

## [1.9.0](https://github.com/disane87/scrape-dojo/compare/v1.8.0...v1.9.0) (2026-03-09)

### 🚀 Features

- **🎨 ui:** add separate changelog modal with markdown rendering ([fe4dac3](https://github.com/disane87/scrape-dojo/commit/fe4dac33c2a2c377ca8b4b94d70597bb3fdb10c4)), closes [#56](https://github.com/disane87/scrape-dojo/issues/56)

### 🛠️ Fixes

- **🏷️ release:** restore section emojis and commit hash in changelog ([3e0ddb3](https://github.com/disane87/scrape-dojo/commit/3e0ddb33fb7eb0bf238d0908745a5ed9017f0eb3)), closes [#56](https://github.com/disane87/scrape-dojo/issues/56)

## [1.8.0](https://github.com/disane87/scrape-dojo/compare/v1.7.2...v1.8.0) (2026-03-09)

### feat

- **🎨 ui:** add version injection and changelog display (#56) ([](https://github.com/disane87/scrape-dojo/commit/f4643d620800cba67c4a7d47ce568d5a83104e4b)), closes [#56](https://github.com/disane87/scrape-dojo/issues/56)

## [1.7.2](https://github.com/disane87/scrape-dojo/compare/v1.7.1...v1.7.2) (2026-03-08)

### fix

- **🐳 docker:** use env vars for Docker sandbox detection (#53) ([](https://github.com/disane87/scrape-dojo/commit/48593b542a482ce58b6c272bf7d22d0fa64fff9a)), closes [#53](https://github.com/disane87/scrape-dojo/issues/53)

## [1.7.1](https://github.com/disane87/scrape-dojo/compare/v1.7.0...v1.7.1) (2026-03-08)

### fix

- **🐳 docker:** resolve Chrome lock file and headless issues in containers (#53) ([](https://github.com/disane87/scrape-dojo/commit/a0b34b3f174c72cca8ea97f71865a7a5ea5bedd9)), closes [#53](https://github.com/disane87/scrape-dojo/issues/53)

## [1.7.0](https://github.com/disane87/scrape-dojo/compare/v1.6.0...v1.7.0) (2026-03-08)

- Delete config/.secrets.key ([](https://github.com/disane87/scrape-dojo/commit/5ce4bc0031dc67efd123839182a07c38cd9de43f))

### feat

- **📔 docs:** add robots.txt with sitemap reference ([](https://github.com/disane87/scrape-dojo/commit/7cc70890cf55de2218e42f96d4a67b7743f01b89))

## [1.6.0](https://github.com/disane87/scrape-dojo/compare/v1.5.2...v1.6.0) (2026-03-07)

### fix

- **🏷️ release:** clone commit object to fix immutable object error ([](https://github.com/disane87/scrape-dojo/commit/9f7725f83bd9dbf8176d5b883836f94c456f8fbd))
- **🐳 docker:** resolve EACCES and startup issues with custom PUID/PGID #52 ([](https://github.com/disane87/scrape-dojo/commit/6ce3bc276feccd45670bf25aeb698e5fdacd22b3)), closes [#52](https://github.com/disane87/scrape-dojo/issues/52) [#52](https://github.com/disane87/scrape-dojo/issues/52)

### feat

- **📔 docs:** add health check and initial setup documentation ([](https://github.com/disane87/scrape-dojo/commit/b24cc8cd00575377d6d760744a24aaf1a3d475be))
- **📔 docs:** add SEO, OG image, changelog pages, and contributor avatars to landing page ([](https://github.com/disane87/scrape-dojo/commit/9dbaafca30dd67939f49a7d3d66802fd60d8fe37))
- **📔 docs:** improve landing page OG metadata and contributors ([](https://github.com/disane87/scrape-dojo/commit/1e2923a15bd052ce9ce9b464618f9e41160a5bc6))

### chore

- **🏷️ release:** migrate release config to JS and enforce commit scopes ([](https://github.com/disane87/scrape-dojo/commit/7d2717893550dd7443a33b9fc6aaca515d1d79e6))

- Merge branch 'main' of https://github.com/Disane87/scrape-dojo ([](https://github.com/disane87/scrape-dojo/commit/1280132916a2b0881c4c673f0edbe096c1a9356c))

## [1.5.2](https://github.com/disane87/scrape-dojo/compare/v1.5.1...v1.5.2) (2026-03-07)

### 🛠️ Fixes

- **docker:** resolve EACCES and startup issues with custom PUID/PGID [#52](https://github.com/disane87/scrape-dojo/issues/52) ([6d2584a](https://github.com/disane87/scrape-dojo/commit/6d2584ad53d4dcbeabde6b7b3f9faab2afd8b89b))

## [1.5.1](https://github.com/disane87/scrape-dojo/compare/v1.5.0...v1.5.1) (2026-03-07)

### 🛠️ Fixes

- **docker:** resolve EACCES permission errors with custom PUID/PGID [#52](https://github.com/disane87/scrape-dojo/issues/52) ([8219f17](https://github.com/disane87/scrape-dojo/commit/8219f176920b2d26d54107762c7238bee1c9b7e5))

## [1.5.0](https://github.com/disane87/scrape-dojo/compare/v1.4.0...v1.5.0) (2026-03-07)

### 🚀 Features

- add sponsor button and styles to navigation and footer ([799da34](https://github.com/disane87/scrape-dojo/commit/799da34b3d2849576bc9b776f04cc32312337c17))

### 🛠️ Fixes

- update supervisord configuration for log file path and user setting ([d672fa3](https://github.com/disane87/scrape-dojo/commit/d672fa3573772d3d4f150ad6c33969963406e90a))

### 📔 Docs

- add sponsor buttons and dynamic version to docs ([4f10aa8](https://github.com/disane87/scrape-dojo/commit/4f10aa848c3013685af5ffbc176187657335ef5f))

## [1.4.0](https://github.com/disane87/scrape-dojo/compare/v1.3.0...v1.4.0) (2026-03-07)

### 🚀 Features

- enforce conventional commits and fix CI paths-ignore ([cbb9015](https://github.com/disane87/scrape-dojo/commit/cbb901561af24f332e354ddf5064fb54044749fd))

### 📔 Docs

- add AI-Aided Development note to README and documentation ([67d0f9b](https://github.com/disane87/scrape-dojo/commit/67d0f9b80a08881337e197f58cc3981cdab1f107))

## [1.3.0](https://github.com/disane87/scrape-dojo/compare/v1.2.0...v1.3.0) (2026-03-07)

### 🚀 Features

- add website workflow request template for scraping configurations ([36989f0](https://github.com/disane87/scrape-dojo/commit/36989f079c2ca564e98fa257fac5b9aabba42941))

### 🛠️ Fixes

- replace defunct contrib-rocks/action with akhilmhdh/contributors-readme-action ([e77945d](https://github.com/disane87/scrape-dojo/commit/e77945d5cfe7ec7324b3b73ed4e53203748f90b6))

## [1.2.0](https://github.com/disane87/scrape-dojo/compare/v1.1.0...v1.2.0) (2026-03-07)

### 🚀 Features

- add Umami analytics tracking (production only) ([84ae0cf](https://github.com/disane87/scrape-dojo/commit/84ae0cf791816ed36e31bbaac65711f44b4bd169))

### 🛠️ Fixes

- enable DB_SYNCHRONIZE by default for first-start table creation ([05851fe](https://github.com/disane87/scrape-dojo/commit/05851fe545eb527e4cb9555774485e70f65eb1a6))
- log synchronize state on startup for better debugging ([bd8434c](https://github.com/disane87/scrape-dojo/commit/bd8434c593626efbfc84d9bde604c7a0eeeab0b0))
- re-enable GitHub badges (repo now public) and fix edit link path ([e0cac65](https://github.com/disane87/scrape-dojo/commit/e0cac65f1786e36fbb01f2599dc77ae341e36494))
- trigger release for DB_SYNCHRONIZE fix and Umami tracking ([f3a506d](https://github.com/disane87/scrape-dojo/commit/f3a506d46f3f6e0c735f7a61db658f9a76249338))
- use RELEASE_TOKEN for semantic-release to bypass branch protection ([807ed8f](https://github.com/disane87/scrape-dojo/commit/807ed8ffdff276815fc57d057531bd25e3fde037))

### 📔 Docs

- add DB_SYNCHRONIZE to quickstart env vars table (DE + EN) ([bd9cc69](https://github.com/disane87/scrape-dojo/commit/bd9cc694c2d876ec5d2e78fb6620acca81dc76c3))
- add emojis to community health files ([#46](https://github.com/disane87/scrape-dojo/issues/46)) ([ee94218](https://github.com/disane87/scrape-dojo/commit/ee9421886be13ac47ddeec1e46b48d1d7948d096))
- overhaul README and improve docs navigation ([6bd94b5](https://github.com/disane87/scrape-dojo/commit/6bd94b5185c4db40febce8bef59f8f43ec9b7ee1))

## [1.1.0](https://github.com/disane87/scrape-dojo/compare/v1.0.23...v1.1.0) (2026-03-07)

### 🚀 Features

- enhance changelog functionality with modal display and version tracking ([8e256c3](https://github.com/disane87/scrape-dojo/commit/8e256c33b7936cb0fe08c2ae2208fac53713d241))

### 🛠️ Fixes

- remove redundant builds from release, add pnpm mount cache to Dockerfile ([4b57181](https://github.com/disane87/scrape-dojo/commit/4b57181ea1f82239d47d963e7945501ac9410d08))

## [1.0.23](https://github.com/disane87/scrape-dojo/compare/v1.0.22...v1.0.23) (2026-03-07)

### Bug Fixes

- add contents:read permission to Docker workflow for checkout ([687003e](https://github.com/disane87/scrape-dojo/commit/687003e4d188c6c09c0a847d45fefbb25b73a0df))

## [1.0.22](https://github.com/disane87/scrape-dojo/compare/v1.0.21...v1.0.22) (2026-03-07)

### Bug Fixes

- modular CI pipeline with test → release → docker chain ([80724d1](https://github.com/disane87/scrape-dojo/commit/80724d13230c2e5f955d0fcd15f8d06e8dfd5856))

## [1.0.21](https://github.com/disane87/scrape-dojo/compare/v1.0.20...v1.0.21) (2026-03-06)

### Bug Fixes

- replace pnpm prune with separate prod-deps Docker stage ([6dc0b40](https://github.com/disane87/scrape-dojo/commit/6dc0b409a68ed87bdbd3439f6224e011667fb0d0))

## [1.0.20](https://github.com/disane87/scrape-dojo/compare/v1.0.19...v1.0.20) (2026-03-06)

### Bug Fixes

- integrate Docker build into Release workflow ([88a3edf](https://github.com/disane87/scrape-dojo/commit/88a3edf24f61047cc250b40380b1f0ddf2843408))

## [1.0.19](https://github.com/disane87/scrape-dojo/compare/v1.0.18...v1.0.19) (2026-03-06)

### Bug Fixes

- trigger Docker workflow on release event instead of tag push ([5879d0c](https://github.com/disane87/scrape-dojo/commit/5879d0c4063f1ad35dd35df48cd8443d8bdbf813))

## [1.0.18](https://github.com/disane87/scrape-dojo/compare/v1.0.17...v1.0.18) (2026-03-06)

### Bug Fixes

- force test file isolation to prevent stale DOCUMENT in TestBed ([85fc887](https://github.com/disane87/scrape-dojo/commit/85fc887d0892af27bf034d4c051dec8792974dc7))

## [1.0.17](https://github.com/disane87/scrape-dojo/compare/v1.0.16...v1.0.17) (2026-03-06)

### Bug Fixes

- force resetTestEnvironment to rebind DOCUMENT token per test file ([06f51bf](https://github.com/disane87/scrape-dojo/commit/06f51bff14db412164013d21fbcb404d3ce309fc))

## [1.0.16](https://github.com/disane87/scrape-dojo/compare/v1.0.15...v1.0.16) (2026-03-06)

### Bug Fixes

- switch to happy-dom for Angular TestBed component test compat ([122c181](https://github.com/disane87/scrape-dojo/commit/122c18178001ff64a9a1aee975fd39de72c69005))

## [1.0.15](https://github.com/disane87/scrape-dojo/compare/v1.0.14...v1.0.15) (2026-03-06)

### Bug Fixes

- use vmThreads pool for proper jsdom document scope in CI ([f57ef5f](https://github.com/disane87/scrape-dojo/commit/f57ef5f7cf7f4c66243c1b22d582b2f966d94ef1))

## [1.0.14](https://github.com/disane87/scrape-dojo/compare/v1.0.13...v1.0.14) (2026-03-06)

### Bug Fixes

- use resetTestEnvironment for clean init + minimal afterEach cleanup ([59ffd93](https://github.com/disane87/scrape-dojo/commit/59ffd935427c05c4cf784317e1eb88fdfef8c1b2))

## [1.0.13](https://github.com/disane87/scrape-dojo/compare/v1.0.12...v1.0.13) (2026-03-06)

### Bug Fixes

- remove Object.defineProperty polyfills that corrupt JSDOM on Linux ([371c53c](https://github.com/disane87/scrape-dojo/commit/371c53cdfe52992798ae0727d508f1809ee1d30b))

## [1.0.12](https://github.com/disane87/scrape-dojo/compare/v1.0.11...v1.0.12) (2026-03-06)

### Bug Fixes

- reset TestBed \_testModuleRef directly to avoid DOM root destruction ([c226eb2](https://github.com/disane87/scrape-dojo/commit/c226eb273891bd589a97db5eccce7fb276123877))

## [1.0.11](https://github.com/disane87/scrape-dojo/compare/v1.0.10...v1.0.11) (2026-03-06)

### Bug Fixes

- bridge vitest globals to globalThis before Angular import ([050c110](https://github.com/disane87/scrape-dojo/commit/050c110b2123a8ac874848c98f652f63688835e0))

## [1.0.10](https://github.com/disane87/scrape-dojo/compare/v1.0.9...v1.0.10) (2026-03-06)

### Bug Fixes

- expose vitest globals to globalThis for Angular TestBed cleanup ([9924cef](https://github.com/disane87/scrape-dojo/commit/9924cefd4ca4d3079c17df940f440caf9cdd7576))

## [1.0.9](https://github.com/disane87/scrape-dojo/compare/v1.0.8...v1.0.9) (2026-03-06)

### Bug Fixes

- use try/catch init + afterEach reset for TestBed CI compat ([8436b12](https://github.com/disane87/scrape-dojo/commit/8436b129cd467434d980bc3f0c2c1eac57636705))

## [1.0.8](https://github.com/disane87/scrape-dojo/compare/v1.0.7...v1.0.8) (2026-03-06)

### Bug Fixes

- add afterEach resetTestingModule to fix TestBed state on Linux CI ([e65f666](https://github.com/disane87/scrape-dojo/commit/e65f6662fc558cbd86817c805d902fb817b36201))

## [1.0.7](https://github.com/disane87/scrape-dojo/compare/v1.0.6...v1.0.7) (2026-03-06)

### Bug Fixes

- reset TestBed environment before init to fix CI compatibility ([2b4c66e](https://github.com/disane87/scrape-dojo/commit/2b4c66e56313ecf105e5932b63457ba1ecc5e212))

## [1.0.6](https://github.com/disane87/scrape-dojo/compare/v1.0.5...v1.0.6) (2026-03-06)

### Bug Fixes

- guard style.transform defineProperty for Linux CI environments ([2850134](https://github.com/disane87/scrape-dojo/commit/28501347915aafba861eb018ad25feb0964d6552))

## [1.0.5](https://github.com/disane87/scrape-dojo/compare/v1.0.4...v1.0.5) (2026-03-06)

### Bug Fixes

- guard TestBed initialization to prevent double-init in CI ([f4b0142](https://github.com/disane87/scrape-dojo/commit/f4b01428799b57d81b40707e96a91f2ef3c0aede))

## [1.0.4](https://github.com/disane87/scrape-dojo/compare/v1.0.3...v1.0.4) (2026-03-06)

### Bug Fixes

- use npx vitest with --root for UI tests in CI ([ee513f7](https://github.com/disane87/scrape-dojo/commit/ee513f7809ff55ea46816007b504a5a3711610cb))

## [1.0.3](https://github.com/disane87/scrape-dojo/compare/v1.0.2...v1.0.3) (2026-03-06)

### Bug Fixes

- run vitest directly with --root for UI tests in CI ([79d5e42](https://github.com/disane87/scrape-dojo/commit/79d5e4245f23d5f79f91cf905abb7b3b4b534548))

## [1.0.2](https://github.com/disane87/scrape-dojo/compare/v1.0.1...v1.0.2) (2026-03-06)

### Bug Fixes

- use Nx runner for UI tests with NX_NO_CLOUD=true ([75fbd91](https://github.com/disane87/scrape-dojo/commit/75fbd9106f7737c86e5bd819824e4cae9c63e532))

## [1.0.1](https://github.com/disane87/scrape-dojo/compare/v1.0.0...v1.0.1) (2026-03-06)

### Bug Fixes

- use npx vitest for UI CI tests instead of pnpm exec ([bb00181](https://github.com/disane87/scrape-dojo/commit/bb00181eaced5be679de37005cf2b89666a72b01))

## 1.0.0 (2026-03-06)

### Features

- added astro etc. ([e8fbc07](https://github.com/disane87/scrape-dojo/commit/e8fbc07817044e0203ec9f43634a76794c351121))
- **auth:** Add MFA and trusted device functionality ([e068a32](https://github.com/disane87/scrape-dojo/commit/e068a32e8ea976e933598184b1613633299c2371))
- **docs:** add user guide for automated scrapes with scheduler and secrets management ([571b794](https://github.com/disane87/scrape-dojo/commit/571b79460298f18b39afc0366a40b69680ca8f51))
- enhance Amazon scraper with optional parameters and wait actions for popover handling ([bf3acbe](https://github.com/disane87/scrape-dojo/commit/bf3acbec2c5199dbd2106036ac47124023817489))
- enhance documentation with emojis for better readability and organization ([7c3f8be](https://github.com/disane87/scrape-dojo/commit/7c3f8be761685552ae9e59c1008ad6b54423ae8e))
- enhance error handling and reconnection logic in ScrapeEventsService; update Amazon scrape configuration for improved delays and new actions ([6643841](https://github.com/disane87/scrape-dojo/commit/66438411c1dd1c4fc2db14d486fbf16f473dbe82))
- enhance settings modal with action buttons and update localization for password change ([e560bac](https://github.com/disane87/scrape-dojo/commit/e560bac2ecf3c566ce0b6c556107a114c709899b))
- implement OTP alternative actions and enhance navigation handling; update Amazon scrape configuration ([9fcf978](https://github.com/disane87/scrape-dojo/commit/9fcf9786a43c5d8eef107956bf1827405b3552d7))
- refactor top navigation to use router for modal navigation ([0b2345a](https://github.com/disane87/scrape-dojo/commit/0b2345aad0adb520407302c9833b2155cce21004))
- remove landing page and its associated styles and scripts ([f44bcde](https://github.com/disane87/scrape-dojo/commit/f44bcde04905ad1f3264257abec9b6c9977ae223))
- replace inline SVG logos with separate logo files for better maintainability ([5b411ea](https://github.com/disane87/scrape-dojo/commit/5b411eaab738156a277ef98ba65fdac34e158e00))
- replace local logos with Simple Icons CDN and add professional syntax highlighting ([6b79f62](https://github.com/disane87/scrape-dojo/commit/6b79f62e4a0518bc3bff78c7f68e7169045e1782))
- single combined Docker image with multi-arch GHCR publishing ([cc5f132](https://github.com/disane87/scrape-dojo/commit/cc5f13210888fb75da649e398929528036b17ca4))
- update .gitignore to include new directories and enhance astro.config with edit link for documentation ([7613d40](https://github.com/disane87/scrape-dojo/commit/7613d409c5de498a272d5d15edd02464b6a760d3))

### Bug Fixes

- add conventional-changelog-conventionalcommits and fix UI CI tests ([e28f5b0](https://github.com/disane87/scrape-dojo/commit/e28f5b00b760bfb7bc4afd90a8b260b216815b83))
- add PNG favicon to Starlight config ([8c814d6](https://github.com/disane87/scrape-dojo/commit/8c814d6fe3c90c55f82e9587505223bfae95f156))
- add solid background to step circles and replace placeholder icons with real SVG logos ([ccf533b](https://github.com/disane87/scrape-dojo/commit/ccf533bdbdeb96642dac70b523422f9fc4f54ac2))
- change pnpm install to use --no-frozen-lockfile for dependency installation ([ffda569](https://github.com/disane87/scrape-dojo/commit/ffda569fd03d2ebc8bf5cd6d1f1f0e1971281b24))
- correct build output path for docs deployment ([7b153c4](https://github.com/disane87/scrape-dojo/commit/7b153c49239274c53614031663b479d1591e0186))
- correct nth-child selectors for step circles ([8ce1742](https://github.com/disane87/scrape-dojo/commit/8ce1742fe9006c2a49e2c52c0841eb7b9c9188de))
- correct timeline vertical alignment on landing page ([d55595b](https://github.com/disane87/scrape-dojo/commit/d55595b4cceb3fb1c1a2ff0108de1ab3b99c7f94))
- **docs:** fix broken links in footer navigation ([5fe0bd4](https://github.com/disane87/scrape-dojo/commit/5fe0bd4186474df22afd7d2aa658b4e0bb68e96b))
- ensure step circles appear above timeline ([dc3f112](https://github.com/disane87/scrape-dojo/commit/dc3f112173703adcdcaf85a8f0678b5a9854fe86))
- exclude \_test dir from tsconfig.app.json and increase CI memory ([4ec46c9](https://github.com/disane87/scrape-dojo/commit/4ec46c929866b6284cd5c4f8ff3ceebc1bed88a8))
- exclude test utils from build and add verbose CI output ([0bef906](https://github.com/disane87/scrape-dojo/commit/0bef9064432b28696db76aefb5fafa1112066a8a))
- GitHub Workflows mit pnpm Store-Caching optimiert ([e2b8b01](https://github.com/disane87/scrape-dojo/commit/e2b8b015b9125fadbc09e1d41716de057fc5c34a))
- remove /scrape-dojo/ base path from all internal links ([b63a573](https://github.com/disane87/scrape-dojo/commit/b63a573798702a5808b272d2129adedf89fdb5dc))
- resolve ESLint errors in UI source files ([172ff6f](https://github.com/disane87/scrape-dojo/commit/172ff6f769239ab708066a7cb2e0223a7280e716))
- restore logo file and update logo path after logos directory cleanup ([fc46b80](https://github.com/disane87/scrape-dojo/commit/fc46b809eaf3666ca7fe8b3aa9c912e56de4fed8))
- update dependency installation and build steps in GitHub Actions workflow ([5f3508c](https://github.com/disane87/scrape-dojo/commit/5f3508c97cb19c325dcfa93d6e80ad37aef14eeb))
- update dependency installation command in GitHub Actions workflow ([4a213d1](https://github.com/disane87/scrape-dojo/commit/4a213d1dc72ea2ea46832a0840151f75052fc4f7))
- update site URL from GitHub Pages to scrape-dojo.com ([8e614c6](https://github.com/disane87/scrape-dojo/commit/8e614c65a32209f8b0613c55ec1ba3bdbc18c0fc))
- use PNG app icon as favicon instead of SVG ([fe97fa6](https://github.com/disane87/scrape-dojo/commit/fe97fa68a76b6c693866c1920892a4ecd1b66d2c))

# Changelog

> Dieses Changelog wird automatisch via Semantic Release generiert.
