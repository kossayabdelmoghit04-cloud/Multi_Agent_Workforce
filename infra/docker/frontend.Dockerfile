# syntax=docker/dockerfile:1

FROM node:22-alpine

WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN --mount=type=secret,id=npm_extra_ca,required=false \
    if [ -f /run/secrets/npm_extra_ca ]; then \
        NODE_EXTRA_CA_CERTS=/run/secrets/npm_extra_ca npm ci; \
    else \
        npm ci; \
    fi
COPY docs/design/branding/logo-reference.png /docs/design/branding/logo-reference.png
COPY frontend/ ./

EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
