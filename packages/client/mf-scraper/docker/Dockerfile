FROM node:26.14.0-bookworm-slim@sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c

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
