# What-Is-Life-Incremental
An incremental game that is a life simulator.

- Design: [DESIGN.md](DESIGN.md)
- Game: `www/` (plain HTML/CSS/JS, no build step; open `www/index.html` in a browser)
- Android: `android/` wraps `www/` in a WebView. GitHub Actions builds an APK on every push to `main`.

**Install on Android:** [WhatIsLife.apk (latest)](https://github.com/shradertw/What-Is-Life-Incremental/releases/latest/download/WhatIsLife.apk). Allow installs from your browser when prompted. New builds install over the old one and keep your save.

`android/app/debug.keystore` is a throwaway signing key (password `android`) so every build carries the same signature. Not for store releases.

Dev: `node test/sim.js [minutes] [soc,org,cre] [seed]` runs a bot through a life; `python3 test/shots.py` takes phone-size screenshots with Playwright. Add `?speed=20` to the URL to fast-forward time.
