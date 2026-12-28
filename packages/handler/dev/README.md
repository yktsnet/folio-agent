# dev harness

`createChatHandler` を実際の D1 / Gemini API に対して手動検証するための使い捨てハーネス（npm には配布しない）。
サイトとAPIが同一デプロイになるv1の設計（[設計判断](../../../docs/design-decisions.ja.md)の「知識の配送を v1 で同一デプロイに同梱する理由」）に合わせて、`public/` を静的アセットとして同梱している。

```sh
# ウィジェットのビルド成果物を同梱（コミットしない、都度再生成）
rm -rf public/widget && cp -r ../../widget/dist public/widget

# マイグレーション適用（足りない分だけ当たる。migrations を足したら再実行する）
npx wrangler d1 migrations apply DB --local --config "$(pwd)/wrangler.jsonc"

# 起動
npx wrangler dev --config "$(pwd)/wrangler.jsonc" --port 8799
```
