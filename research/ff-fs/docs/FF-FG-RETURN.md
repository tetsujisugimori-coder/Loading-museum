# FF・FG｜再開条件
## 原証拠
[既存依頼 LM-ER44-20261214](https://github.com/tetsujisugimori-coder/git-preservation-gate/issues/46#issuecomment-7698777881) を継続し、依頼を新設しない。ギャラリアはクラウド側の接続一覧でオフライン。原物・個票が回収できないため新規0/44、FF WAITING_LOCAL。37ログと6 Artifactは旧集計で、Macintosh原ログ候補の帰属・満数はUNKNOWN。第8次サインイン要求と同じ条件の経路を反復していない。認定第1号は既存3点のみ。第2号は分類確定した非機密一般CIの専用範囲。新規の正式受領票・運用保持確定・容量予約・現用EAM反映はいずれもなし。
- 次の接続確認は **2026-12-15 19:30 JST** に設定済みの一度きり。重複なし。
- オンライン後、DN〜ECの元のZIPと個票を読み取り。Run/attempt/job/Artifact ID/実checkoutを原本と結び、一般原ログ・Artifactを分ける。分類、認定先、実効権限、容量、保持を実測し、認定先の受領後、別担当が直接再取得。全バイト・ZIP構造・CRC一致まで暫定コピーは残す。
- 旧Run48236119348のLibrary版31メンバーとGitHub版4メンバーは別来歴。認定先の既存3件は維持。[EAM第26次の独立照合](https://github.com/tetsujisugimori-coder/git-preservation-gate/pull/75#issuecomment-7697176582) 3/3全バイト・CRC60/60を再利用。現用台帳掲載漏れ復旧は独立最新性・更新権限未確認でHOLD。
- 適用根拠：[中央規約 v0.5.0](https://github.com/tetsujisugimori-coder/git-preservation-gate/blob/main/docs/v0.5.0/policy.md)、[運用開始の記録](https://github.com/tetsujisugimori-coder/git-preservation-gate/issues/31#issuecomment-7694393479)、[発効済み共通標準 v1.0.0](https://github.com/tetsujisugimori-coder/git-preservation-gate/blob/2142ba7f5b03d105547d63f206b7d885c83cc3ff/docs/operations/EAM-25-Acquisition-Standard.md)。#75/#76はDraft、隔離試作は正式運用でない。
## 物理iPhone
FG NOT_TESTED。元の Loading-Museum-DN01-DN02-LAN.zip を同じバイトで再取得（SHA-256 4a26c76d6739bdf40243ce19c15161f8cd39e37bd631f7d7745b3218c70afc6f、1,687,978 B、ZIP CRC合格）。入口 START-LOADING-MUSEUM-LAN.cmd。ギャラリアで展開・起動、iPhoneは同じ家庭内Wi-FiのSafariから表示URLへ。
- 旧 #121 3be6d1a20aca20005ce82bf1e8345a1b479ff9cb、候補 #123 b9ce5f5462594a45d1e9ff7784ebed22bbc84ace を各版別に開く。
- DN01 初回タイトルドラッグ：途中の点線と離したあとの移動。DN02 初回の閉じる操作：手前の窓の左上を1回タップして閉鎖。各版・各操作3回、合計12回、再試行で初回を上書きしない。
- 版・機種・iOS/Safari版・時刻・対象・点線・結果をポータル原票に記録しJSON書出し。試験後にWindows側で Ctrl+C。
- 同梱のクラウド検査は正式CI・Windows起動・ホームLAN・実機Safari/VoiceOverを代替しない。
