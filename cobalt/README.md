# Cobalt 自架（給 iOS 捷徑用）

## 部署
1. `cp keys.json.example keys.json`，把 key 換成 `uuidgen` 產生的 UUID。
2. 編輯 `docker-compose.yml`，把 `API_URL` 改成你的網域。
3. `docker compose up -d`
4. 用 Caddy / Nginx 把 `https://你的網域` 反向代理到 `127.0.0.1:9000`。

## 測試
```
curl -X POST https://你的網域/ \
  -H "Accept: application/json" -H "Content-Type: application/json" \
  -H "Authorization: Api-Key 你的UUID" \
  -d '{"url":"https://www.youtube.com/watch?v=..."}'
```

捷徑的標頭 `Authorization` 填 `Api-Key 你的UUID`。

## 注意
- `keys.json` 不要 commit（已列入 .gitignore）。
- 映像標籤與環境變數請對照官方文件：https://github.com/imputnet/cobalt/blob/main/docs/run-an-instance.md
