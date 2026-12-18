# Node.js 26 系（package.json の engines.node）のパッチ版をここで固定する（Dependabot の docker エコシステムで更新）
FROM node:26.15.1-bookworm

# Node.js 25 以降は Corepack が同梱されないため入れておく（devcontainer.json の corepack enable で使う）
RUN npm install -g corepack@latest
