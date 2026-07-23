package main

import (
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"time"

	"github.com/google/uuid"
)

func extractAudioAndSaveToR2(videoUrl, title, artist string) {
	// Background process to download, extract, and upload
	tempDir, err := os.MkdirTemp("", "ffmpeg-*")
	if err != nil {
		log.Printf("Error creating temp dir: %v", err)
		return
	}
	defer os.RemoveAll(tempDir)

	videoPath := filepath.Join(tempDir, "video.mp4")
	audioPath := filepath.Join(tempDir, "audio.mp3")

	// Download video
	resp, err := http.Get(videoUrl)
	if err != nil {
		log.Printf("Error downloading video: %v", err)
		return
	}
	defer resp.Body.Close()

	f, err := os.Create(videoPath)
	if err != nil {
		log.Printf("Error creating video file: %v", err)
		return
	}
	io.Copy(f, resp.Body)
	f.Close()

	// Extract Audio using FFmpeg
	cmd := exec.Command("ffmpeg", "-i", videoPath, "-q:a", "0", "-map", "a", audioPath, "-y")
	output, err := cmd.CombinedOutput()
	if err != nil {
		log.Printf("Error running ffmpeg: %v, output: %s", err, string(output))
		return
	}

	// Open audio file
	audioFile, err := os.Open(audioPath)
	if err != nil {
		log.Printf("Error opening audio file: %v", err)
		return
	}
	defer audioFile.Close()

	audioKey := fmt.Sprintf("music/audio/%d-%s.mp3", time.Now().Unix(), uuid.New().String()[:8])
	audioUrl, err := UploadToR2(audioFile, audioKey, "audio/mpeg")
	if err != nil {
		log.Printf("Error uploading extracted audio: %v", err)
		return
	}

	// Save to DB
	docId := uuid.New().String()
	trackDoc := map[string]interface{}{
		"_id":        docId,
		"id":         docId,
		"title":      title,
		"artist":     artist,
		"audio_url":  audioUrl,
		"cover_url":  "",
		"is_active":  true,
		"created_at": time.Now().Format(time.RFC3339),
	}
	docBytes, _ := json.Marshal(trackDoc)
	_, err = DB.Exec("INSERT INTO collections (id, collection_name, document) VALUES ($1, $2, $3)", docId, "music", docBytes)
	if err != nil {
		log.Printf("Error saving extracted music to DB: %v", err)
	}
}
