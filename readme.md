# open-cook-book

## Pre-requisites

- NodeJS (v24+ recommended)

## Install

```sh
cd server
npm i
```

```sh
cd ocb-front
npm i
```

## Run locally

```sh
# Start server
cd server
npm run start:dev
```

```sh
cd ocb-front
npm run dev
```

## Migrations

`npx drizzle-kit generate --config ./drizzle.config.ts`

## Deployment

### Build image

```sh
docker buildx .
```

### Build for other platefomrs

```sh
docker run --privileged --rm tonistiigi/binfmt --install arm64
docker buildx build . --platform linux/arm64 -t open-cook-book:dev --load
docker run open-cook-book -v recettes-data:/data
```

### Deploy with Docker Compose

```yaml
services:
  open-cook-book:
    container_name: open_cook_book
    image: open-cook-book/open-cook-book:dev
    network_mode: host
    volumes:
      - /volume1/Docker/open-cook-book/data:/app/data
    restart: unless-stopped
```

Exposed ports are 8099 for frontend and 8098 for api

## OCR

ocb is using scribe.js for image-to-text recognition

More information [here](https://github.com/scribeocr/scribe.js/blob/master/docs/guide.md)