# GoldenNugget Mobile 三語版

為 GoldenNugget Mobile 加入英文、簡體中文和繁體中文，並透過 GitHub Actions 編譯未簽名 IPA。

原始專案由 GoldensHQ／GoldenNugget 開發團隊開發，主要作者為 awesomenull。本倉庫的翻譯修改固定基於上游提交 `2837e48d964db0ddc4d736165d73b6a57b22bb36`。

[上游專案與完整 Credits](https://github.com/GoldensHQ/GoldenNugget-mobile)

原始碼修改和完整說明收錄於 `GoldenNugget-trilingual-build-kit.zip`。工作流程會取得固定版本的上游原始碼，再套用 ZIP 內的翻譯補丁。

完成建置後，可從 Actions 的產物下載 `GoldenNuggetMobile.ipa`，再交由手機簽名工具簽名安裝。同一個 IPA 包含三種語言，依 iOS 的 App 語言設定載入。

本地已核對 1,562 條介面文字、6 條權限說明與格式參數。實際 Xcode 建置結果以 Actions 執行狀態為準，手機安裝和功能尚需真機驗證。

沿用上游 AGPL-3.0 授權，授權原文收錄於 `LICENSE` 和來源 ZIP。修改日期為 2026-12-02。
