# GoldenNugget Mobile 三語版編譯包

此編譯包為 GoldenNugget Mobile 加入英文、簡體中文及繁體中文，透過 GitHub Actions 的 macOS 環境產生未簽名 IPA。你可以在 Windows 上完成上傳與下載，再使用手機上的簽名工具簽名安裝。

原始應用程式來自 GoldensHQ／GoldenNugget 開發團隊，主要作者為 awesomenull。工作流程會下載完整上游原始碼及預編譯相依元件，再套用本包內的語言修改。[上游專案](https://github.com/GoldensHQ/GoldenNugget-mobile)

修改日期為 2026-12-02，基於上游提交 `2837e48d964db0ddc4d736165d73b6a57b22bb36`。固定版本可讓後續上游更新與這份翻譯分別驗證。

## 在 Windows 啟動編譯

1. 在 GitHub 登入後建立一個空白倉庫。公開倉庫可使用免費的標準 GitHub Actions runner。
2. 解壓本包，將 `.github` 資料夾、`overlay` 資料夾、`README.md` 和 `LICENSE` 上傳到新倉庫的根目錄。網頁上可用 **Add file → Upload files**，把這些資料夾與檔案拖進頁面，然後按 **Commit changes**。
3. 確認倉庫根目錄直接顯示 `overlay`，並能找到 `.github/workflows/build.yml`。整個外層 `GoldenNugget-trilingual-build-kit` 資料夾若多包了一層，Actions 會找不到工作流程。
4. 提交後會自動執行編譯。也可到 **Actions → Build three-language unsigned IPA → Run workflow** 手動執行。若首次使用 Actions 顯示啟用按鈕，先啟用。
5. 工作流程成功後，開啟該次執行，在 **Artifacts** 下載 `GoldenNuggetMobile-trilingual-unsigned`。GitHub 下載的是 ZIP，解壓後即可取得 `GoldenNuggetMobile.ipa`。產物保留 14 天，過期後可以重新執行編譯。
6. 將 IPA 傳到 iPhone，匯入你的簽名工具，使用有效的憑證和描述檔簽名後安裝。

GitHub 的登入、倉庫建立和雲端執行需使用你的帳號。本地產生編譯包時尚未完成實際 Xcode 編譯或真機測試，成功下載 IPA 的確認依據是 Actions 工作流程全部通過。[GitHub 手動執行說明](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow)

## 手機上切換語言

安裝後，開啟 iOS **設定 → App → GoldenNugget → 語言**，選擇英文、簡體中文或繁體中文，再重新開啟 App。如果系統尚未提供 App 語言選單，先到 **設定 → 一般 → 語言與地區** 加入所需語言。

同一個 IPA 包含三種語言，並依照 iOS 的 App 語言設定載入翻譯。

## 修改內容與驗證

- 翻譯共 1,562 條介面與調整項文字，另含 6 條權限和檔案類型說明。每個字串均包含 `en`、`zh-Hans`、`zh-Hant`。
- 調整項標題、描述、警告、背景服務分組及桌布欄位標籤均接入語言目錄。搜尋會同時比對原文名稱與中文名稱。
- 所有語言的格式參數已核對，並使用上游 `compile-localizations.py` 產生及核對三種語言資源。
- 輸入格式、資料 ID、plist 路徑與設定值沿用上游資料。外部下載內容、使用者自訂文字和部分執行日誌會以原內容顯示。
- 工作流程使用 `xcode-27` runner、Xcode 27.1 和 XcodeGen 2.46.0，呼叫上游 `scripts/build-ipa.sh` 產生未簽名 IPA。雲端會再次核對翻譯完整性、目錄與原始碼同步，以及 IPA 內的執行檔、EMProxy 相依元件和三語資源。

原始 App 的最低系統版本由上游設定為 iOS 26.0。各功能的系統及裝置限制仍以 App 內的相容性判斷為準。

如果 Actions 出現紅色失敗狀態，可開啟失敗步驟查看錯誤。將該步驟的錯誤內容貼回此聊天，即可針對該次編譯繼續修正。

## 上游授權與貢獻者

此包包含上游 AGPL-3.0 授權原文 `LICENSE`，並公開提供所修改的原始檔案。上游原有的 README、著作權標示及 Credits 會隨固定提交的原始碼保留。

上游 Credits 包含 awesomenull、Wind0ws11Aero、kik4311、mak5er、skadz108、rooootdev、neonmodder123、LeminLimez、0xjohnnydev、iTechExpert、Mikasa-san、MiniVoidyy、Snoolie、mattisklein 與 Prognosticate-X。完整貢獻內容見上游 README。[原始 Credits](https://github.com/GoldensHQ/GoldenNugget-mobile/tree/2837e48d964db0ddc4d736165d73b6a57b22bb36#credits)

GitHub runner 與 Xcode 映像依 GitHub 提供的版本運行。[runner 映像說明](https://github.com/actions/runner-images/blob/main/images/macos/xcode-27-arm64-Readme.md)
