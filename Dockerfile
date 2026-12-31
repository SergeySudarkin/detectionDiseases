FROM node:24-alpine AS base
WORKDIR /site
COPY package*.json ./
RUN npm ci --no-fund --no-audit
FROM base AS web
COPY index.html vite.config.js eslint.config.js ./
COPY public public
COPY src src
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--strictPort"]

FROM base AS checks
RUN apk add --no-cache chromium
RUN apk add --no-cache poppler-utils || apk add --no-cache poppler-utils
ENV BROWSER_PATH=/usr/bin/chromium PDF_TO_TEXT=/usr/bin/pdftotext
COPY --from=web /site/src src
COPY --from=web /site/public public
COPY index.html vite.config.js eslint.config.js ./
COPY tests tests
CMD ["sh", "-ec", "npm run lint && npm run build && npm run test:e2e"]
