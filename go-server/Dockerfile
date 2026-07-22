# ---- Build Stage ----
FROM golang:1.23-alpine AS builder

RUN apk add --no-cache wget xz

WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN go build -o main .

# Download ffmpeg static binary
RUN wget -qO ffmpeg.tar.xz https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz \
    && tar -xf ffmpeg.tar.xz \
    && cp ffmpeg-*-static/ffmpeg ./

# ---- Runtime Stage ----
FROM alpine:3.20

RUN apk add --no-cache ca-certificates

WORKDIR /app
COPY --from=builder /app/main .
COPY --from=builder /app/ffmpeg .

EXPOSE 8081

CMD ["./main"]
