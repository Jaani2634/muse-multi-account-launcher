# Muse Multi Account Launcher

Halka phulka Windows app, Tauri v2 se bana hua. Electron nahi hai, is liye laptop ki RAM aur disk kam use hoti hai. Ye app system WebView2 use karta hai.

## Download (installer, Rust install kiye baghair)

1. Is repo ke **Actions** tab me jayein: https://github.com/Jaani2634/muse-multi-account-launcher/actions
2. Sab se upar wala green **Build Windows installer** run kholein.
3. Neeche **Artifacts** me se `windows-msi` ya `windows-exe` download karein.
4. Download ki hui file par double click karke install karein, phir app Start menu se kholein.

GitHub par sign in hona zaroori hai, warna Artifacts download nahi honge. Har naye push par naya build banta hai, hamesha sab se upar wala run use karein.

Ye app Muse ko copy nahi karti aur Muse ka login bypass nahi karti. Ye sirf muse.ai ko har account ke liye alag alag profile wali window me kholti hai. Login hamesha Muse ki apni site par hota hai, aur password is app me kabhi save nahi hota.

## Abhi ka VPN

- Server IP: 3.25.170.197
- Endpoint: 3.25.170.197:51820
- Location: Sydney, Australia
- Tunnel: windows-laptop (WireGuard)

Ye IP Australia ka hai, Canada ka nahi. Canada IP abhi bhi chahiye, wo alag kaam hai. Muse kholne se pehle WireGuard me tunnel Active rakhna zaroori hai, warna IP Pakistan wala hoga.

AWS ka $100 credit 182 din ke liye tha, 28 Nov 2026 se shuru hua. Credit khatam hone se pehle server band ya delete kar dein, warna charge aa sakta hai.

## Laptop par build karne ke steps

### 1. Rust install karein

1. https://rustup.rs kholein.
2. `rustup-init.exe` download karke chalyein, phir laptop restart karein ya naya terminal kholein.
3. Check karein: terminal me `rustc --version` likhein, version dikhna chahiye.

Node.js ki zaroorat nahi hai, kyunke frontend plain HTML/CSS/JS hai.

### 2. Tauri CLI install karein

Terminal me ye likhein:

```text
cargo install tauri-cli --version "^2"
```

Pehli dafa ye thora time le sakta hai.

### 3. WebView2 check karein

Windows 10 ya 11 par WebView2 pehle se hota hai. Agar app khulte hi WebView2 ka error de to Microsoft ki site se WebView2 Runtime download karke install karein.

### 4. Project kholein aur test karein

1. Is project ka folder laptop par copy karein.
2. Us folder me terminal kholein.
3. Test ke liye likhein:

```text
cargo tauri dev
```

App khul jayegi. Band karne ke liye terminal me Ctrl+C dabayein.

### 5. Installer banayein

```text
cargo tauri build
```

Installer yahan milega:

```text
src-tauri\target\release\bundle\msi\Muse Multi Account Launcher_0.1.0_x64_en-US.msi
```

Aur NSIS installer yahan:

```text
src-tauri\target\release\bundle\nsis\Muse Multi Account Launcher_0.1.0_x64-setup.exe
```

Installer chalyein, phir app Start menu se kholein.

## Pehla account kaise jodein

1. Pehle WireGuard kholein aur `windows-laptop` tunnel Active karein.
2. Launcher me IP check dabayein, IP 3.25.170.197 Sydney dikhna chahiye.
3. Launcher me account ka naam likhein, jaise "Account 1", phir Add account dabayein.
4. Us account ke samne Kholein dabayein, Muse ki window khul jayegi.
5. Us window me apne us account se login karein, sirf pehli dafa.
6. Window band kar dein. Login usi profile me save rehta hai, dobara kholne par login nahi manga jayega.
7. Doosra account jodne ke liye wahi steps dohrayein. Pehla account logout nahi hoga, kyunke har account ki profile alag hai.

## Cache

- Har profile ki cache limit default 500 MB hai, Settings se badal sakte hain.
- Limit se zyada ho jaye to us account ke samne warning aayegi.
- Cache saaf karne se wo account logout ho jayega aur dobara login karna parega.
- Profiles yahan save hote hain: Windows me `%APPDATA%\com.junaid.muse-launcher\profiles\`

## Kya is me nahi hai

- Koi password save nahi hota.
- Koi private key ya WireGuard config file is project me nahi hai. `windows-laptop.conf` alag se di gayi thi, use kisi ko na bhejein.
- Canada IP ka dawa nahi hai, Sydney IP Australia ka hai.

## Masla aaye to

- `cargo` nahi mil raha: terminal band karke naya kholein, ya Rust dobara install karein.
- WebView2 error: WebView2 Runtime install karein.
- Build pehli dafa slow hai, ye normal hai.
- Muse ki window me login nahi ho raha: pehle WireGuard Active check karein, phir Muse ki site khud khol kar dekhein.

## English summary

Lightweight Windows launcher built with Tauri v2, plain HTML/CSS/JS, system WebView2, no Electron. Each Muse account opens muse.ai in its own WebView window with its own isolated profile folder, so logins do not mix. Add an account by name only, open it, log in once inside the Muse window, and the session persists in that profile. No passwords are stored. Keep WireGuard Active first. Current VPN is Sydney, Australia, IP 3.25.170.197, not Canada.
