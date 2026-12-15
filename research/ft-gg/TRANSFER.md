# 既存管理Issue #107の研究移管台帳・初回記録
この文書は #107・ETL #25 の正本を結ぶ研究提出時のスナップショット。新しい独立正本やEAM登録は作らない。
- 研究ID: LM-TRANSFER-001（管理用識別子）｜発祥：Loading MuseumのApple/Macintosh入力前後とITS。表示位置が同じでも、内容・許可・操作先が変わることを観測。
- 移管元固定：FF〜FS #132 `e8e6056e4bd10463ac57e68e0a48b20192efc801` / tree `19bb80f2e9e10d55b53c76f9d84d09ddf2ad58aa`。504試行、合成試験、初回失敗、仕様を保持。旧Draftを変更しない。
- 移管先：[ETL #25（所有者承認の読戻し）](https://github.com/tetsujisugimori-coder/execution-trust-lab/issues/25#issuecomment-7718526895)／[#26 隔離研究](https://github.com/tetsujisugimori-coder/execution-trust-lab/pull/26)。IIEコードの固定照合と隔離接続12/12は管理移管とは別項目。正式技術受入・実運用はHOLD。ETL #13は展示の受入判定に流入させない。
- 分担：ETL＝IIE/III/AIC、実行許可、コミット直前競合、対象・世代・引数の一致。LM＝展示、表示・入力の準備、ローディング、ITS、Selection、Progress、保存の視覚表現。実行エンジンを再実装しない。
- 今回還元したもの：要求・表示・結果読戻しの3段を混ぜない説明と、UI Readinessの合成表示対照。本番の意思決定・実操作は行わない。
- 次の還元条件：ETLの版・結果インターフェースを固定し独立試験に合格、表示要件として読み替え、影響範囲と正式採用条件を所有者が承認。研究中／隔離試作／正式技術受入／展示適用の状態を明記。
