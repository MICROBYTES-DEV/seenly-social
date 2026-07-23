# ---- Build Stage ----
FROM golang:alpine AS builder

WORKDIR /app
COPY go-server/ .
RUN go mod tidy
RUN go build -o main .

# ---- Runtime Stage ----
FROM alpine:3.20

RUN apk add --no-cache ca-certificates ffmpeg

WORKDIR /app
COPY --from=builder /app/main .

EXPOSE 8081

CMD ["./main"]
