# インストールガイド

[English](installation.md) | [中文](installation.zh-CN.md) | **日本語** | [العربية](installation.ar.md)

## 動作要件

- **CLI コア**: Node.js `>= 18.0.0`
- **Ospec 3.0 Web ワークベンチ (`ospec server`)**: Node.js `>= 22.5.0`（組み込み `node:sqlite` を使用するためネイティブコンパイル不要）
- 対応 OS: **macOS**（Apple Silicon / Intel）、**Windows**、**Linux**

## グローバルインストール

```bash
npm install -g @clawplays/ospec-cli@3.0.0
ospec skill install --all
ospec --version
```

ローカル Web ワークベンチを起動する場合：

```bash
ospec server start
ospec server status
```
