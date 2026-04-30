# Hackathon Theme Slot Machine

ハッカソンのテーマをスロットマシン風に決められるWebアプリです。ブレストタイマー付き。

**Demo:** https://yuki332.github.io/Hackathon-slot/

## Features

- スロットを回してハッカソンのお題をランダム生成（Target User / What の2軸）
- ブレインストーミングタイマー（時間クリックで自由に編集可能）
- お題リストのカスタマイズ（追加・編集・削除、localStorageに保存）

## Run Locally

**Prerequisites:** Node.js

```bash
npm install
npm run dev
```

## Deploy

GitHub Pages で自動デプロイされます。`main` ブランチに push すると GitHub Actions が走り、ビルド結果が公開されます。

### GitHub Pages の設定

1. リポジトリの **Settings > Pages** を開く
2. **Source** を **GitHub Actions** に変更
3. `main` ブランチに push すると自動デプロイ

## Tech Stack

- React 19 + TypeScript
- Vite
- Tailwind CSS v4
- Motion (Framer Motion)
- Lucide React Icons
