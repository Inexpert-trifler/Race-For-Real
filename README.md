<div align="center">

<!-- HERO BANNER -->
<h1>🏎️ RACE FOR REAL</h1>

<p>
  <strong>Open-Source Browser-Based Motorsport Simulator · 500 Hz Vehicle Dynamics · Zero Downloads</strong>
</p>

<!-- LIVE PLAY CTA BUTTON -->
<p>
  <a href="https://race-for-real.saranshh-yadav.workers.dev">
    <img src="https://img.shields.io/badge/▶%20PLAY%20LIVE%20NOW-CCFF00?style=for-the-badge&logo=vercel&logoColor=000000&labelColor=11131A" alt="Play Live Now" height="42" />
  </a>
  &nbsp;
  <a href="https://race-for-real.saranshh-yadav.workers.dev/play?car=mod:rfr.f1-grid/rb22&track=test_pad">
    <img src="https://img.shields.io/badge/🏁%20QUICK%20RACE%20(RB22)-FF1E1E?style=for-the-badge&labelColor=11131A" alt="Quick Race RB22" height="42" />
  </a>
</p>

<!-- STATUS & TECH BADGES / STICKERS -->
<p>
  <img src="https://img.shields.io/badge/Status-LIVE%20ON%20EDGE-00E676?style=flat-square&logo=cloudflareworkers&logoColor=white" alt="Live on Cloudflare Workers" />
  <img src="https://img.shields.io/badge/Physics-500%20Hz-FF6D00?style=flat-square" alt="500 Hz Physics" />
  <img src="https://img.shields.io/badge/Cars-10%20Playable-2979FF?style=flat-square" alt="10 Playable Cars" />
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Three.js-0.187-000000?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/License-AGPL--3.0-A31F34?style=flat-square" alt="AGPL-3.0 License" />
</p>

<br/>

<!-- FEATURED CARS STRIP -->
<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://race-for-real.saranshh-yadav.workers.dev/play?car=mod:rfr.f1-grid/rb22&track=test_pad">
        <img src="https://race-for-real.saranshh-yadav.workers.dev/mods/rfr.f1-grid/cars/rb22/thumb.webp" alt="Red Bull RB22" width="240" />
      </a>
      <br/><sub><b>Red Bull RB22 (2026)</b></sub>
    </td>
    <td align="center" width="33%">
      <a href="https://race-for-real.saranshh-yadav.workers.dev/play?car=mod:rfr.f1-grid/sf26&track=test_pad">
        <img src="https://race-for-real.saranshh-yadav.workers.dev/mods/rfr.f1-grid/cars/sf26/thumb.webp" alt="Ferrari SF-26" width="240" />
      </a>
      <br/><sub><b>Ferrari SF-26 (2026)</b></sub>
    </td>
    <td align="center" width="33%">
      <a href="https://race-for-real.saranshh-yadav.workers.dev/play?car=mod:rfr.f1-grid/w17&track=test_pad">
        <img src="https://race-for-real.saranshh-yadav.workers.dev/mods/rfr.f1-grid/cars/w17/thumb.webp" alt="Mercedes W17" width="240" />
      </a>
      <br/><sub><b>Mercedes W17 (2026)</b></sub>
    </td>
  </tr>
</table>

<p>
  <a href="#-the-garage-10-playable-cars"><b>Garage</b></a> •
  <a href="#-features"><b>Features</b></a> •
  <a href="#-controls"><b>Controls</b></a> •
  <a href="#-tech-stack"><b>Tech Stack</b></a> •
  <a href="#-run-locally"><b>Run Locally</b></a> •
  <a href="#-credits--licenses"><b>Credits</b></a>
</p>

</div>

---

## 🌐 Play Live

> **No install. No sign-up. Just click and drive straight from your browser.**
>
> 🔗 **Main App:** https://race-for-real.saranshh-yadav.workers.dev  
> 🏁 **Jump straight onto the track:** https://race-for-real.saranshh-yadav.workers.dev/play?car=mod:rfr.f1-grid/rb22&track=test_pad

---

## ⚡ Features

<table>
  <tr>
    <td width="50%">
      <h3>🧠 500 Hz Vehicle Dynamics</h3>
      Real-time tyre deformation, suspension geometry, active aero, DRS/MGU-H energy systems, brake temps, fuel load, and setup tuning running smoothly in the browser.
    </td>
    <td width="50%">
      <h3>🎨 Next-Gen WebGL / WebGPU Rendering</h3>
      Powered by <b>Three.js</b>, atmospheric sky &amp; volumetric clouds (<code>@takram/three-atmosphere</code>, <code>@takram/three-clouds</code>), dynamic lighting, wheel blur, and custom HUD layouts.
    </td>
  </tr>
  <tr>
    <td width="50%">
      <h3>🔊 Immersive Motorsport Audio</h3>
      Synthesized &amp; sample-driven engine sound banks across RPM bands, gear shifts, overrun pops, spotter callouts, and tyre/kerb feedback.
    </td>
    <td width="50%">
      <h3>🎮 Multi-Input &amp; Multiplayer Ready</h3>
      Supports <b>Keyboard</b>, <b>Gamepad / Controller</b>, <b>Steering Wheels + FFB bridge</b>, AI opponents, ghost racing, replays, and private room pairing via Cloudflare Durable Objects.
    </td>
  </tr>
  <tr>
    <td width="50%">
      <h3>🌍 Global &amp; Offline-First</h3>
      Built-in i18n across <b>13 languages</b>, static export with service worker offline caching, plus desktop (Go launcher), Android, and Apple wrappers.
    </td>
    <td width="50%">
      <h3>🧩 Plug-and-Play Mod System</h3>
      Supports custom cars, liveries, and circuits via <code>mod.json</code> packages with optimized <b>WebP + meshopt</b> <code>.glb</code> assets.
    </td>
  </tr>
</table>

---

## 🏁 The Garage (10 Playable Cars)

Click any car to jump straight onto the **Test Pad** proving ground (`1.80 km` · `7 turns` · `CC0 1.0`):

### 2026 Formula 1 Era (`lc26` active-aero physics)

| Preview | Car | Year | Spec | Play |
|:---:|---|:---:|---|:---:|
| <img src="https://race-for-real.saranshh-yadav.workers.dev/mods/rfr.f1-grid/cars/rb22/thumb.webp" width="140" /> | **Red Bull RB22** | 2026 | `RBR 26` · Active Aero | [Drive →](https://race-for-real.saranshh-yadav.workers.dev/play?car=mod:rfr.f1-grid/rb22&track=test_pad) |
| <img src="https://race-for-real.saranshh-yadav.workers.dev/mods/rfr.f1-grid/cars/sf26/thumb.webp" width="140" /> | **Ferrari SF-26** | 2026 | `FER 26` · Active Aero | [Drive →](https://race-for-real.saranshh-yadav.workers.dev/play?car=mod:rfr.f1-grid/sf26&track=test_pad) |
| <img src="https://race-for-real.saranshh-yadav.workers.dev/mods/rfr.f1-grid/cars/w17/thumb.webp" width="140" /> | **Mercedes W17** | 2026 | `MER 26` · Active Aero | [Drive →](https://race-for-real.saranshh-yadav.workers.dev/play?car=mod:rfr.f1-grid/w17&track=test_pad) |
| <img src="https://race-for-real.saranshh-yadav.workers.dev/mods/rfr.f1-grid/cars/r26/thumb.webp" width="140" /> | **Audi R26** | 2026 | `AUD 26` · Active Aero | [Drive →](https://race-for-real.saranshh-yadav.workers.dev/play?car=mod:rfr.f1-grid/r26&track=test_pad) |
| <img src="https://race-for-real.saranshh-yadav.workers.dev/mods/rfr.f1-grid/cars/mac26/thumb.webp" width="140" /> | **Cadillac MAC-26** | 2026 | `CAD 26` · Active Aero | [Drive →](https://race-for-real.saranshh-yadav.workers.dev/play?car=mod:rfr.f1-grid/mac26&track=test_pad) |

### Classic V8 Formula 1 Era (`f1-2007` 2.4 L V8 physics)

| Preview | Car | Year | Spec | Play |
|:---:|---|:---:|---|:---:|
| <img src="https://race-for-real.saranshh-yadav.workers.dev/mods/rfr.f1-grid/cars/mp425/thumb.webp" width="140" /> | **McLaren MP4-25** | 2010 | `MCL 10` · 2.4 L V8 | [Drive →](https://race-for-real.saranshh-yadav.workers.dev/play?car=mod:rfr.f1-grid/mp425&track=test_pad) |
| <img src="https://race-for-real.saranshh-yadav.workers.dev/mods/rfr.f1-grid/cars/e20/thumb.webp" width="140" /> | **Lotus E20** | 2012 | `LOT 12` · 2.4 L V8 | [Drive →](https://race-for-real.saranshh-yadav.workers.dev/play?car=mod:rfr.f1-grid/e20&track=test_pad) |
| <img src="https://race-for-real.saranshh-yadav.workers.dev/mods/rfr.f1-grid/cars/vjm05/thumb.webp" width="140" /> | **Force India VJM05** | 2012 | `FIN 12` · 2.4 L V8 | [Drive →](https://race-for-real.saranshh-yadav.workers.dev/play?car=mod:rfr.f1-grid/vjm05&track=test_pad) |
| <img src="https://race-for-real.saranshh-yadav.workers.dev/mods/rfr.f1-grid/cars/f112/thumb.webp" width="140" /> | **HRT F112** | 2012 | `HRT 12` · 2.4 L V8 | [Drive →](https://race-for-real.saranshh-yadav.workers.dev/play?car=mod:rfr.f1-grid/f112&track=test_pad) |

### Classic Road Car

| Preview | Car | Year | Spec | Play |
|:---:|---|:---:|---|:---:|
| <img src="https://race-for-real.saranshh-yadav.workers.dev/mods/test.pontiac-1958/cars/bonneville-58/thumb.webp" width="140" /> | **Pontiac Bonneville FI** | 1958 | 310 hp · RWD · 2 liveries | [Drive →](https://race-for-real.saranshh-yadav.workers.dev/play?car=mod:test.pontiac-1958/bonneville-58&track=test_pad) |

---

## 🕹️ Controls

| Action | Keyboard | Controller / Wheel |
|---|---|---|
| Throttle | `W` / `↑` | Right Trigger / Gas Pedal |
| Brake / Reverse | `S` / `↓` | Left Trigger / Brake Pedal |
| Steer Left / Right | `A` / `D` or `←` / `→` | Left Stick / Steering Axis |
| Shift Up / Down | `E` / `Q` | Paddles / Bumpers |
| Pause / Menu | `Esc` | Menu / Options |

> 💡 All bindings, sensitivity curves, assists, and HUD layouts can be customized inside **Settings**.

---

## 🛠️ Tech Stack

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)
![Go](https://img.shields.io/badge/Go_Launcher-00ADD8?style=for-the-badge&logo=go&logoColor=white)
![WebGL](https://img.shields.io/badge/WebGL_%2F_WebGPU-990000?style=for-the-badge&logo=webgl&logoColor=white)

</div>

- **Frontend:** Next.js 16 (App Router, static export), React 19, TypeScript, Tailwind CSS 4
- **3D Engine & Shaders:** Three.js `0.187`, `postprocessing`, `@takram/three-atmosphere`, `@takram/three-clouds`
- **Asset Pipeline:** `@gltf-transform/core`, `meshoptimizer`, `sharp` (1K WebP + meshopt compression)
- **Edge Hosting & Multiplayer:** Cloudflare Workers, Static Assets, Durable Objects (`RoomServer`, `RaceServer`, `PresenceCounter`)
- **Cross-Platform Wrappers:** `launcher/` (Go), `android/` (Gradle), `apple/` (Xcode)

---

## 📁 Project Structure

```text
Race-For-Real/
├── src/
│   ├── app/              # Next.js routes (/play, /cars, /circuits, /leagues, /stats, ...)
│   ├── components/       # HUD, garage/menu UI, showroom, settings, telemetry
│   ├── lib/
│   │   ├── sim/          # 500 Hz vehicle dynamics, AI, tyres, classic/F1/GT3/proto physics
│   │   ├── render/       # WebGL/WebGPU renderer, sky, shadows, dash, particles
│   │   ├── mods/         # Mod package loader, manifest validator, catalogue
│   │   ├── audio/        # Engine sound synthesis & playback
│   │   ├── input/        # Keyboard, gamepad, and wheel FFB handling
│   │   └── net/          # Multiplayer rooms, sync, stewarding
│   └── i18n/             # 13 language message packs
├── cloudflare/           # Worker entrypoint, Durable Objects & API routes
├── scripts/              # Build, optimization, mod tooling, verification & car/track scripts
├── test-content/         # Open-licensed Test Pad (CC0) & Pontiac Bonneville (CC BY-NC-SA)
├── launcher/             # Desktop launcher (Go)
├── android/              # Android wrapper
└── apple/                # iOS / macOS wrapper
```

---

## 🚀 Run Locally

```bash
# 1. Clone the repository
git clone https://github.com/Inexpert-trifler/Race-For-Real.git
cd Race-For-Real

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev

# 4. Or build & run the standalone Cloudflare Worker locally
npm run build
npx wrangler dev --port 8787 --local
```

### Deploy Your Own Instance

```bash
npm run build
npx wrangler deploy
```

### Helpful Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Next.js dev server with COOP/COEP headers for `/play` |
| `npm run build` | Build static export into `./out` + generate `offline-manifest.json` |
| `npm run typecheck` | Run TypeScript typechecking (`tsc --noEmit`) |
| `npm run mod -- ...` | Inspect, validate, or index mod packages |
| `npm run physics:report` | Generate physics diagnostics report |
| `npm run race:headless` | Run headless race simulation |

---

## 🙏 Credits & Licenses

- **Codebase:** Licensed under **GNU AGPL-3.0-or-later** (built on the open-source LibreCorsa simulator architecture).
- **Test Pad Circuit:** Dedicated to the public domain under **CC0 1.0 Universal**.
- **1958 Pontiac Bonneville:** Port, physics, and engine loops by [Street Corsa Mods](https://streetcorsamods.com/) (`CC BY-NC-SA 4.0`); 3D model by everhard (`CC BY 4.0`).
- **Formula 1 Grid 3D Models (`rfr.f1-grid`):** Community-sourced Sketchfab models (`CC BY 4.0`, including **2026 Red Bull RB22** by Dave Love SketchFab), converted to `.glb`, resized to 1K WebP textures, and `meshopt`-compressed. All team names, logos, and trademarks belong to their respective owners.

---

<div align="center">

### 🏁 Ready to set a lap?

<a href="https://race-for-real.saranshh-yadav.workers.dev">
  <img src="https://img.shields.io/badge/LAUNCH%20RACE%20FOR%20REAL-CCFF00?style=for-the-badge&labelColor=11131A" alt="Launch Race For Real" height="44" />
</a>

<br/><br/>
<sub>Made with ⚡ by <a href="https://github.com/Inexpert-trifler">Inexpert-trifler</a> · Hosted on Cloudflare Workers</sub>

</div>
