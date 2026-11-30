FROM node:24-alpine AS vendors
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

FROM caddy:2-alpine
COPY deploy/web/Caddyfile /etc/caddy/Caddyfile
COPY public/ /srv/
COPY --from=vendors /app/node_modules/d3/dist/d3.min.js /srv/vendor/d3.min.js
COPY --from=vendors /app/node_modules/topojson-client/dist/topojson-client.min.js /srv/vendor/topojson-client.min.js
COPY --from=vendors /app/node_modules/world-atlas/countries-50m.json /srv/vendor/world-50m.json
COPY --from=vendors /app/node_modules/pretendard/dist/web/variable/ /srv/vendor/pretendard/
COPY --from=vendors /app/node_modules/@fontsource/noto-serif-kr/ /srv/vendor/noto-serif-kr/
COPY --from=vendors /app/node_modules/@fontsource/nanum-pen-script/ /srv/vendor/nanum-pen-script/
COPY --from=vendors /app/node_modules/three/build/ /srv/vendor/three/build/
COPY --from=vendors /app/node_modules/three/examples/jsm/ /srv/vendor/three/addons/
