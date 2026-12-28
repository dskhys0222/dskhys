FROM node:26.15.1-bookworm-slim@sha256:91800df00693b328158b9ed5ed77eb28d63afdba500fed37789eed57dc17e214

ARG MF_SCRAPER_VERSION=0.1.0
ENV TZ=Asia/Tokyo

# mf-scraper と、同梱の Playwright を使って Google Chrome（と必要なライブラリ・フォント）を入れる
RUN npm install -g @dskhys/mf-scraper@${MF_SCRAPER_VERSION} \
 && node /usr/local/lib/node_modules/@dskhys/mf-scraper/node_modules/playwright/cli.js install --with-deps chrome \
 && rm -rf /var/lib/apt/lists/*

RUN mkdir -p /home/node/.config/mf-scraper \
 && chown -R node:node /home/node/.config

# root ではなく node ユーザー（UID 1000）で動かす
USER node
WORKDIR /home/node
ENTRYPOINT ["mf-scraper"]
