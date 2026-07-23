# ---- Build Stage ----
FROM golang:alpine AS builder

WORKDIR /app
COPY go-server/ .
RUN go build -o main .

# ---- Runtime Stage ----
FROM alpine:3.20

RUN apk add --no-cache ca-certificates ffmpeg

WORKDIR /app
COPY --from=builder /app/main .
COPY server/.env /server/.env

EXPOSE 8081

CMD ["./main"]
