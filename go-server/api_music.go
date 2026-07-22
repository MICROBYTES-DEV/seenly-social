package main

import (
	"bytes"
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

	if SupabaseURL == "" || SupabaseKey == "" {
		http.Error(w, "Database not connected", http.StatusInternalServerError)
		return
	}

	url := fmt.Sprintf("%s/rest/v1/collections?collection_name=eq.music&select=document&order=created_at.desc", SupabaseURL)
	req, _ := http.NewRequest("GET", url, nil)
	req.Header.Add("apikey", SupabaseKey)
	req.Header.Add("Authorization", "Bearer "+SupabaseKey)

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil || resp.StatusCode >= 400 {
		http.Error(w, "Failed to fetch music", http.StatusInternalServerError)
		return
	}
	defer resp.Body.Close()

	var rows []struct {
		Document map[string]interface{} `json:"document"`
	}
	json.NewDecoder(resp.Body).Decode(&rows)

	var tracks []map[string]interface{}
	for _, row := range rows {
		if row.Document != nil {
			tracks = append(tracks, row.Document)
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

	payload := map[string]interface{}{
		"id":              docId,
		"collection_name": "music",
		"document":        trackDoc,
	}
	payloadBytes, _ := json.Marshal(payload)

	url := fmt.Sprintf("%s/rest/v1/collections", SupabaseURL)
	req, _ := http.NewRequest("POST", url, bytes.NewBuffer(payloadBytes))
	req.Header.Add("apikey", SupabaseKey)
	req.Header.Add("Authorization", "Bearer "+SupabaseKey)
	req.Header.Add("Content-Type", "application/json")

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil || resp.StatusCode >= 400 {
		log.Printf("DB Insert Error: status %d", resp.StatusCode)
		http.Error(w, `{"error": "Failed to save track in DB"}`, http.StatusInternalServerError)
		return
	}
	defer resp.Body.Close()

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

	url := fmt.Sprintf("%s/rest/v1/collections?id=eq.%s&collection_name=eq.music", SupabaseURL, trackId)
	req, _ := http.NewRequest("DELETE", url, nil)
	req.Header.Add("apikey", SupabaseKey)
	req.Header.Add("Authorization", "Bearer "+SupabaseKey)

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil || resp.StatusCode >= 400 {
		http.Error(w, `{"error": "Failed to delete track from DB"}`, http.StatusInternalServerError)
		return
	}
	defer resp.Body.Close()

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
	})
}
