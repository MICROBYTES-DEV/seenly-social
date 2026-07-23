package main

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"time"

	"github.com/google/uuid"
)

func handleApiUpload(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
	
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != http.MethodPost {
		http.Error(w, `{"error": "Method not allowed"}`, http.StatusMethodNotAllowed)
		return
	}

	err := r.ParseMultipartForm(500 << 20) // 500 MB max for videos
	if err != nil {
		http.Error(w, `{"error": "Failed to parse form"}`, http.StatusBadRequest)
		return
	}

	file, header, err := r.FormFile("media")
	if err != nil {
		file, header, err = r.FormFile("video") // Fallback
		if err != nil {
			http.Error(w, `{"error": "Video/Media file required"}`, http.StatusBadRequest)
			return
		}
	}
	defer file.Close()

	// 1. Save to temp disk
	tempFile, err := os.CreateTemp("", "upload-*.mp4")
	if err != nil {
		http.Error(w, `{"error": "Failed to create temp file"}`, http.StatusInternalServerError)
		return
	}
	defer tempFile.Close()

	// Copy uploaded file to temp file
	if _, err := io.Copy(tempFile, file); err != nil {
		http.Error(w, `{"error": "Failed to save file"}`, http.StatusInternalServerError)
		return
	}
	tempFile.Seek(0, 0) // Reset pointer to beginning for upload

	videoKey := fmt.Sprintf("reels/videos/%d-%s.mp4", time.Now().Unix(), uuid.New().String()[:8])
	
	// 2. Upload fast raw video instantly
	videoUrl, err := UploadToR2(tempFile, videoKey, header.Header.Get("Content-Type"))
	if err != nil {
		http.Error(w, `{"error": "Failed to upload to storage"}`, http.StatusInternalServerError)
		return
	}

	// 3. Trigger async compression! (It will overwrite the file in R2)
	go CompressVideoAsync(tempFile.Name(), videoKey, header.Header.Get("Content-Type"))

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"data": map[string]interface{}{
			"url": videoUrl,
		},
	})
}
