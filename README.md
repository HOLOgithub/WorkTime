# Work Time Tracker

シンプルな時間管理アプリケーション（Next.js + Supabase）

## セットアップ

1. 依存関係のインストール:
```bash
npm install
```

2. Supabaseプロジェクトの作成:
- [Supabase](https://supabase.com)でプロジェクトを作成
- プロジェクトURLとanon keyを取得

3. 環境変数の設定:
```bash
cp .env.example .env
```
`.env`ファイルを編集してSupabaseの認証情報を設定

4. データベーススキーマの作成:
- Supabase SQL Editorで`supabase/schema.sql`の内容を実行

5. 開発サーバーの起動:
```bash
npm run dev
```

ブラウザで`http://localhost:3000`にアクセス

## 機能

- **ホーム**: タスクの開始・停止
- **固定業務登録**: タスクの追加・削除
- **一覧**: 日次記録の表示・編集
- **集計**: 日次・週次・月次・年次の集計表示
