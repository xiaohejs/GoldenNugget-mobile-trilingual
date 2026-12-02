# GoldenNugget Mobile 三語版

為 GoldenNugget Mobile 加入英文、簡體中文和繁體中文，並透過 GitHub Actions 編譯未簽名 IPA。原始專案由 GoldensHQ／GoldenNugget 開發團隊開發，主要作者為 awesomenull。翻譯修改固定基於上游提交 `2837e48d964db0ddc4d736165d73b6a57b22bb36`。

[上游專案與完整 Credits](https://github.com/GoldensHQ/GoldenNugget-mobile)

1. 開啟倉庫的 **Actions**，選擇 **Build three-language unsigned IPA**。
2. 按 **Run workflow**，使用 `main` 分支執行。
3. 工作流程成功後，在該次執行的 **Artifacts** 下載 `GoldenNuggetMobile-trilingual-unsigned`，解壓後取得 `GoldenNuggetMobile.ipa`。
4. 將 IPA 傳到 iPhone，交由你的簽名工具簽名安裝。

同一個 IPA 包含三種語言。安裝後可在 iOS **設定 → App → GoldenNugget → 語言** 選擇語言，再重新開啟 App。手機安裝與各項功能仍需真機驗證。

原始碼修改以 Base64 編碼保存於 `source-bundle.b64`。工作流程會還原 ZIP 並核對 SHA-256，再把其中 `overlay` 目錄內的修改套用至固定版本的完整上游原始碼。若要檢視修改，可將該檔案 Base64 解碼並解壓 ZIP。

本地已核對 1,562 條介面文字、6 條權限說明與格式參數。實際 Xcode 建置結果以 Actions 執行狀態為準，部分日誌與外部下載內容會以原文顯示。

沿用上游 AGPL-3.0 授權，授權原文收錄於 `LICENSE` 和來源 ZIP。上游 README、著作權及 Credits 由固定提交的原始碼保留。修改日期為 2026-12-02。
