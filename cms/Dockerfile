FROM node:22-alpine AS build

RUN apk add --no-cache python3 make g++

WORKDIR /opt/app

COPY package*.json ./
RUN npm ci --production

COPY . .
RUN npm run build

FROM node:22-alpine

RUN apk add --no-cache python3 make g++ && addgroup -S strapi && adduser -S strapi -G strapi

WORKDIR /opt/app

COPY --from=build --chown=strapi:strapi /opt/app .

USER strapi

EXPOSE 1337

CMD ["npm", "start"]
