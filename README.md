# App Launcher

Windows 桌面 App Launcher，類似 Win10 磁貼牆。可排列常用軟體、分組管理、調整磁貼大小，並透過全域快捷鍵快速叫出浮動視窗啟動程式。

---

## Tech Stack

| 層次 | 技術 |
|------|------|
| Frontend | React 18, TypeScript, Tailwind CSS, Zustand |
| Drag & Drop | @dnd-kit/core + @dnd-kit/sortable |
| Desktop | Tauri v2 (Rust) |
| Build | Vite |
| Target | Windows only |

---

## 功能說明

- **磁貼牆**：拖移排列、跨群組移動、右鍵選單（改名/刪除/改大小）
- **磁貼大小**：Small (80×80)、Medium (168×80)、Large (168×168)
- **群組管理**：新增/刪除群組，雙擊標題改名
- **全域快捷鍵**：`Ctrl+Space` 叫出浮動啟動視窗
- **圖示擷取**：自動從 .exe 擷取 icon（Windows API）
- **持久化**：設定自動儲存至 `%APPDATA%\app-launcher\config.json`

---

## 專案結構

```
app-launcher/
├── src/
│   ├── components/
│   │   ├── Tile.tsx            # 單一磁貼（拖移、右鍵選單）
│   │   ├── TileGroup.tsx       # 群組容器（SortableContext）
│   │   ├── TileGrid.tsx        # 主磁貼牆（DndContext）
│   │   ├── LauncherWindow.tsx  # 快捷鍵浮動視窗
│   │   ├── AddAppDialog.tsx    # 新增 App 對話框
│   │   └── MoveToGroupDialog.tsx # 移動至群組對話框
│   ├── pages/
│   │   └── MainPage.tsx        # 主視窗頁面
│   ├── store/
│   │   └── launcherStore.ts    # Zustand 全域狀態
│   ├── types/
│   │   └── index.ts            # AppTile, TileGroup, TileSize 型別
│   └── App.tsx                 # 依 window label 路由至對應頁面
├── src-tauri/
│   ├── src/
│   │   ├── main.rs             # 入口
│   │   ├── lib.rs              # Plugin 初始化、全域快捷鍵
│   │   └── commands.rs         # Tauri commands (Rust)
│   ├── capabilities/
│   │   ├── default.json        # main 視窗權限
│   │   └── launcher.json       # launcher 視窗權限
│   ├── Cargo.toml
│   └── tauri.conf.json
├── .cargo/
│   └── config.toml             # MSVC linker 路徑設定（Git Bash 衝突修正）
└── package.json
```

---

## 資料模型

```typescript
type TileSize = "small" | "medium" | "large";

interface AppTile {
  id: string;
  name: string;
  exePath: string;
  iconBase64?: string;   // 從 .exe 擷取的 icon（base64 PNG）
  size: TileSize;
  groupId: string;
}

interface TileGroup {
  id: string;
  name: string;
  order: number;
  tiles: AppTile[];
}

interface LauncherConfig {
  groups: TileGroup[];
  hotkey: string;        // 預設 "ctrl+space"
  windowSize: { width: number; height: number };
}
```

### 磁貼尺寸

| Size | Grid | 實際像素 |
|------|------|---------|
| small | 1×1 | 80×80 |
| medium | 2×1 | 168×80 |
| large | 2×2 | 168×168 |

Grid 間距：8px，欄寬：80px

---

## 視窗架構

兩個獨立的 Tauri WebviewWindow：

| Label | 用途 | 特性 |
|-------|------|------|
| `main` | 完整編輯器 | 標準視窗，可縮放 |
| `launcher` | 快速啟動浮動視窗 | 無邊框、透明、alwaysOnTop、預設隱藏 |

`App.tsx` 在 runtime 讀取 `getCurrentWindow().label` 決定渲染哪個頁面。

---

## Rust Commands

| Command | 說明 |
|---------|------|
| `get_app_icon(exe_path)` | 呼叫 Windows `SHGetFileInfoW` 擷取 icon → base64 PNG |
| `launch_app(exe_path)` | `std::process::Command::new` 啟動 .exe |
| `save_config(config)` | 儲存 JSON 至 `%APPDATA%\app-launcher\config.json` |
| `load_config()` | 讀取 config JSON，不存在回傳空字串 |
| `toggle_launcher_window(app)` | show/hide launcher 視窗 |

---

## 環境需求

### 必要工具

| 工具 | 版本 | 安裝方式 |
|------|------|---------|
| Node.js | >= 20 | https://nodejs.org |
| Rust | stable | `winget install Rustlang.Rustup` |
| VS 2022 Build Tools | 含 C++ 工作負載 | `winget install Microsoft.VisualStudio.2022.BuildTools` |
| WebView2 | 通常 Win11 已內建 | https://developer.microsoft.com/microsoft-edge/webview2 |

### 安裝 VS Build Tools C++ 工作負載

Build Tools 安裝後需額外加入 C++ 工作負載：

```powershell
& "C:\Program Files (x86)\Microsoft Visual Studio\Installer\vs_installer.exe" `
  modify --productId Microsoft.VisualStudio.Product.BuildTools `
  --channelId VisualStudio.17.Release `
  --add Microsoft.VisualStudio.Workload.VCTools `
  --includeRecommended --quiet --norestart
```

### Git Bash linker 衝突說明

Git Bash 內建的 `/usr/bin/link.exe` 會干擾 MSVC 的 `link.exe`。
已透過 `.cargo/config.toml` 明確指定 MSVC linker 路徑解決，無需額外操作。

---

## 啟動開發模式

```bash
cd /c/app-launcher
export PATH="$HOME/.cargo/bin:$PATH"
npm run tauri dev
```

> 首次執行需 cargo 編譯所有依賴，約需 3-5 分鐘。後續執行約 10-30 秒。

開發模式下 Hot Reload 適用於 React 前端（Vite HMR）；修改 Rust 程式碼後需重新編譯。

---

## 打包發布

```bash
cd /c/app-launcher
export PATH="$HOME/.cargo/bin:$PATH"
npm run tauri build
```

產出物：
- `src-tauri/target/release/bundle/msi/*.msi` — Windows 安裝檔
- `src-tauri/target/release/bundle/nsis/*.exe` — NSIS 安裝檔

---

## 測試方式

### 1. 前端 TypeScript 型別檢查

```bash
cd /c/app-launcher
npx tsc --noEmit
```

通過無輸出；有錯誤會列出檔案與行號。

### 2. Rust 編譯檢查

```bash
cd /c/app-launcher
export PATH="$HOME/.cargo/bin:$PATH"
cargo check --manifest-path src-tauri/Cargo.toml
```

### 3. Rust 完整測試

```bash
export PATH="$HOME/.cargo/bin:$PATH"
cargo test --manifest-path src-tauri/Cargo.toml
```

### 4. 功能測試清單（手動）

開發模式啟動後依序驗證：

#### 基本功能

- [ ] 主視窗開啟，顯示預設群組 "General"
- [ ] 點擊 "+ App" → 開啟 AddAppDialog
- [ ] Browse 選取 .exe（如 `C:\Windows\System32\notepad.exe`）
- [ ] 確認自動填入名稱、擷取 icon 預覽
- [ ] 點擊 Add → 磁貼出現在群組中
- [ ] 右鍵磁貼 → 可改名、刪除、改大小（Small/Medium/Large）

#### 拖移排列

- [ ] 在同一群組內拖移磁貼，順序正確更新
- [ ] 右鍵 → "Move to Group..." → 移動至另一群組

#### 群組管理

- [ ] 點擊 "+ Add Group" → 新群組出現
- [ ] 雙擊群組標題 → 可改名，Enter/失焦後儲存
- [ ] 點擊 "Remove Group" → 群組連同磁貼一起刪除

#### 快捷鍵與啟動

- [ ] 按 `Ctrl+Space` → 浮動 Launcher 視窗彈出
- [ ] 按 `Esc` → Launcher 視窗關閉
- [ ] 在 Launcher 點擊磁貼 → 對應程式啟動，視窗自動隱藏
- [ ] 再按 `Ctrl+Space` → Launcher 重新彈出

#### 持久化

- [ ] 關閉主視窗，重新啟動 App
- [ ] 確認群組、磁貼、icon 全部正確還原
- [ ] Config 檔位置：`%APPDATA%\app-launcher\config.json`

#### Icon 擷取（進階）

- [ ] 標準 Win32 exe（Notepad、Calculator）→ icon 顯示正確
- [ ] 無 icon 的 exe → 顯示首字母 fallback
- [ ] icon 在主視窗與 Launcher 視窗均正確顯示

---

## 常見問題

**Q: `cargo check` 報 link.exe 錯誤**
A: 確認 `.cargo/config.toml` 中的 MSVC linker 路徑正確。若 VS Build Tools 升級，需更新版本號（目前：`14.44.35207`）。

**Q: Ctrl+Space 快捷鍵沒反應**
A: 確認沒有其他程式佔用此快捷鍵（如 IME 切換）。可在 `lib.rs` 修改快捷鍵。

**Q: Launcher 視窗位置不對**
A: `tauri.conf.json` 中 launcher 設有 `center: true`，若需固定位置可改為 `x`/`y` 座標。

**Q: WebView2 未安裝**
A: Windows 11 通常已內建。若無，至 [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2) 下載安裝。
