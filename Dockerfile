FROM node:24-alpine AS web
WORKDIR /site
COPY package*.json ./
RUN npm ci --no-fund --no-audit
COPY index.html vite.config.js eslint.config.js ./
COPY public public
COPY src src
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--strictPort"]

FROM web AS checks
RUN apk add --no-cache chromium
ENV BROWSER_PATH=/usr/bin/chromium
COPY tests tests
CMD ["sh", "-ec", "npm run lint && npm run build && npm run test:e2e"]
