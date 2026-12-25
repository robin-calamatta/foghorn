FROM node:22-alpine
WORKDIR /app
COPY . .
USER node
EXPOSE 1001
CMD ["node", "server.js"]
