package main

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"path/filepath"
	"strings"
	"time"

	"github.com/google/uuid"
)

func handleGetMusic(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Content-Type", "application/json")

	if DB == nil {
		http.Error(w, "Database not connected", http.StatusInternalServerError)
		return
	}

	rows, err := DB.Query("SELECT document FROM collections WHERE collection_name = 'music' ORDER BY created_at DESC")
	if err != nil {
		http.Error(w, "Failed to fetch music", http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var tracks []map[string]interface{}
	for rows.Next() {
		var docBytes []byte
		if err := rows.Scan(&docBytes); err == nil {
			var track map[string]interface{}
			if json.Unmarshal(docBytes, &track) == nil {
				tracks = append(tracks, track)
			}
		}
	}

	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"data":    tracks,
	})
}

func handlePostMusic(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")

	if !isDeveloperAuthorized(r) {
		http.Error(w, `{"error": "Forbidden. Admin access required."}`, http.StatusForbidden)
		return
	}

	err := r.ParseMultipartForm(100 << 20) // 100 MB max
	if err != nil {
		http.Error(w, `{"error": "Failed to parse form"}`, http.StatusBadRequest)
		return
	}

	title := r.FormValue("title")
	artist := r.FormValue("artist")

	if title == "" {
		http.Error(w, `{"error": "Title is required"}`, http.StatusBadRequest)
		return
	}

	audioFile, audioHeader, err := r.FormFile("audio")
	if err != nil {
		http.Error(w, `{"error": "Audio file is required"}`, http.StatusBadRequest)
		return
	}
	defer audioFile.Close()

	audioExt := filepath.Ext(audioHeader.Filename)
	audioKey := fmt.Sprintf("music/audio/%d-%s%s", time.Now().Unix(), uuid.New().String()[:8], audioExt)
	
	audioUrl, err := UploadToR2(audioFile, audioKey, audioHeader.Header.Get("Content-Type"))
	if err != nil {
		log.Printf("R2 Upload Error (Audio): %v", err)
		http.Error(w, `{"error": "Failed to upload audio"}`, http.StatusInternalServerError)
		return
	}

	var coverUrl string
	coverFile, coverHeader, err := r.FormFile("cover")
	if err == nil {
		defer coverFile.Close()
		coverExt := filepath.Ext(coverHeader.Filename)
		coverKey := fmt.Sprintf("music/covers/%d-%s%s", time.Now().Unix(), uuid.New().String()[:8], coverExt)
		coverUrl, err = UploadToR2(coverFile, coverKey, coverHeader.Header.Get("Content-Type"))
		if err != nil {
			log.Printf("R2 Upload Error (Cover): %v", err)
		}
	}

	docId := uuid.New().String()
	trackDoc := map[string]interface{}{
		"_id":        docId,
		"id":         docId,
		"title":      title,
		"artist":     artist,
		"audio_url":  audioUrl,
		"cover_url":  coverUrl,
		"is_active":  true,
		"created_at": time.Now().Format(time.RFC3339),
	}

	docBytes, _ := json.Marshal(trackDoc)
	_, err = DB.Exec("INSERT INTO collections (id, collection_name, document) VALUES ($1, $2, $3)", docId, "music", docBytes)
	if err != nil {
		log.Printf("DB Insert Error: %v", err)
		http.Error(w, `{"error": "Failed to save track in DB"}`, http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"data":    trackDoc,
	})
}

func handleDeleteMusic(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")

	if !isDeveloperAuthorized(r) {
		http.Error(w, `{"error": "Forbidden. Admin access required."}`, http.StatusForbidden)
		return
	}

	parts := strings.Split(r.URL.Path, "/")
	trackId := parts[len(parts)-1]

	_, err := DB.Exec("DELETE FROM collections WHERE id = $1 AND collection_name = 'music'", trackId)
	if err != nil {
		http.Error(w, `{"error": "Failed to delete track from DB"}`, http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
	})
}
