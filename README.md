<div align="center">
  <a href="https://unsnu-hash.github.io/torelion-releases/">
    <img src="https://unsnu-hash.github.io/torelion-releases/icon-192.png" alt="Torelion" width="96" height="96" />
  </a>

  <h1>Torelion</h1>
  <p>Standalone Tor client for Windows x64 and Android built on Rust Arti 0.26, lyrebird (obfs4, WebTunnel, Snowflake, meek), and Wintun TUN.</p>

  <p>
    <a href="https://unsnu-hash.github.io/torelion-releases/"><strong>Download Portal</strong></a>
    &nbsp;&middot;&nbsp;
    <a href="https://github.com/unsnu-hash/torelion-releases/releases/latest">Latest Release</a>
    &nbsp;&middot;&nbsp;
    <a href="https://github.com/unsnu-hash/torelion-releases/releases/latest/download/SHA256SUMS.txt">SHA256SUMS.txt</a>
  </p>
</div>

## Official Downloads

- **Download Portal:** [unsnu-hash.github.io/torelion-releases](https://unsnu-hash.github.io/torelion-releases/)
- **GitHub Releases:** [Releases (Windows x64 NSIS & Android APK)](https://github.com/unsnu-hash/torelion-releases/releases/latest)
- **Signed Update Manifest:** [`update-manifest.json`](./update-manifest.json)
- **Signed Bridge Feed (Ed25519):** [`tor-envelope.json`](https://cdn.jsdelivr.net/gh/unsnu-hash/torelion-releases@main/tor-envelope.json) &middot; [`preview-tor.png` (caBx v2 blob)](https://cdn.jsdelivr.net/gh/unsnu-hash/torelion-releases@main/preview-tor.png)
- **Signed Blocklist Feed (Ed25519):** [`blocklist-envelope.json`](https://cdn.jsdelivr.net/gh/unsnu-hash/torelion-releases@main/blocklist-envelope.json)

## Checksum Verification

Linux / macOS:
```bash
sha256sum -c SHA256SUMS.txt
```

Windows (PowerShell):
```powershell
Get-FileHash .\torelion-*-windows-x64-setup.exe -Algorithm SHA256
```

## Architecture Summary

- **Core:** Rust Arti 0.26 (3-hop Tor onion routing, no system Tor daemon required)
- **Pluggable Transports:** `lyrebird` (`obfs4`, `WebTunnel`, `Snowflake`, `meek`) with automatic fallback
- **Tunnel Layer:** Wintun TUN / WinINET System Proxy on Windows x64; `hev-socks5-tunnel` VpnService on Android
- **Integrity & Privacy:** Ed25519-signed bridge envelopes, SHA-256 release verification, zero telemetry

<div dir="rtl">

نسخه‌های رسمی **Torelion** برای ویندوز و اندروید از طریق [پورتال دانلود](https://unsnu-hash.github.io/torelion-releases/) و بخش [Releases](https://github.com/unsnu-hash/torelion-releases/releases/latest) قابل دریافت هستند.

</div>
