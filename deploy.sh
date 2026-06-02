#!/bin/bash
set -e

PACKAGE_NAME=$(node -p "require('./package.json').name")
VERSION=$(node -p "require('./package.json').version")

echo "==> $PACKAGE_NAME@$VERSION の公開を開始します"

# npm ログイン確認
echo "==> npm ログイン状態を確認..."
if ! npm whoami &>/dev/null; then
  echo "ERROR: npm にログインしていません。'npm login' を実行してください。"
  exit 1
fi
echo "    ログイン済み: $(npm whoami)"

# テスト
echo "==> テストを実行..."
npm test

# ビルド
echo "==> TypeScript をビルド..."
npm run build

# パッケージ内容確認
echo "==> パッケージ内容を確認..."
npm pack --dry-run

# 確認プロンプト
echo ""
read -p "$PACKAGE_NAME@$VERSION を npm に公開しますか？ (y/N): " confirm
if [[ "$confirm" != "y" && "$confirm" != "Y" ]]; then
  echo "公開をキャンセルしました。"
  exit 0
fi

# 公開
echo "==> npm publish..."
npm publish --access public

echo ""
echo "==> 公開完了: $PACKAGE_NAME@$VERSION"
echo "    https://www.npmjs.com/package/$PACKAGE_NAME"
