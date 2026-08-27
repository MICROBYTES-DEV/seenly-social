package main

import (
	"encoding/json"
	"log"
	"net/http"
	"time"

	"dencewance-go/microbyte_engine_v1"
	"github.com/google/uuid"
)

func handlePostReels(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	// Developer auth or standard auth can go here if needed
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusOK)
		return
	}

	var payload map[string]interface{}
	if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
		http.Error(w, `{"error": "Invalid JSON"}`, http.StatusBadRequest)
		return
	}

	videoUrl, _ := payload["video_url"].(string)
	if videoUrl == "" {
		http.Error(w, `{"error": "video_url is required"}`, http.StatusBadRequest)
		return
	}

	title, _ := payload["title"].(string)
	if title == "" {
		title = "Viral Reel"
	}

	docId := uuid.New().String()
	payload["_id"] = docId
	payload["id"] = docId
	payload["created_at"] = time.Now().Format(time.RFC3339)

	docBytes, _ := json.Marshal(payload)
	_, err := DB.Exec("INSERT INTO collections (id, collection_name, document) VALUES ($1, $2, $3)", docId, "reels", docBytes)
	if err != nil {
		log.Printf("Error saving reel: %v", err)
		http.Error(w, `{"error": "Failed to save reel"}`, http.StatusInternalServerError)
		return
	}

	// Trigger async audio extraction
	artistName, _ := payload["creator_name"].(string)
	if artistName == "" {
		artistName = "Unknown Artist"
	}
	go extractAudioAndSaveToR2(videoUrl, title, artistName)

	// Trigger Custom Python Thumbnail Extractor Bot (Zero heavy load, instant extraction)
	go func(vUrl, dId string) {
		cmd := exec.Command("python3", "seenly_media_extractor.py", vUrl, dId)
		if err := cmd.Start(); err != nil {
			exec.Command("python", "seenly_media_extractor.py", vUrl, dId).Start()
		}
	}(videoUrl, docId)

	// Trigger Microbyte Engine DNA Synthesis
	creatorId, _ := payload["creator_id"].(string)
	go microbyte_engine_v1.GenerateVideoDNA(docId, title, creatorId, "global")

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{"success": true, "data": payload})
}
