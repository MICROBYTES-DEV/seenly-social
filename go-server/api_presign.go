
package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"time"

	"github.com/google/uuid"
)

func handleApiPresign(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	contentType := r.URL.Query().Get("contentType")
	if contentType == "" {
		contentType = "video/mp4"
	}

	videoKey := fmt.Sprintf("reels/videos/%d-%s.mp4", time.Now().Unix(), uuid.New().String()[:8])
	
	presignedUrl, err := GeneratePresignedURL(videoKey, contentType)
	if err != nil {
		http.Error(w, "Failed to generate presigned URL", http.StatusInternalServerError)
		return
	}

	publicUrlBase := os.Getenv("R2_PUBLIC_URL")
	publicUrl := fmt.Sprintf("%s/%s", publicUrlBase, videoKey)

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success":    true,
		"uploadUrl": presignedUrl,
		"publicUrl": publicUrl,
	})
}

