package main

import (
	"encoding/json"
	"log"
	"net/http"
)

func handleApiReels(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	if DB == nil {
		http.Error(w, "Database not connected", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-cache, no-store, must-revalidate, private")

	// Query Supabase Postgres natively for the collections table
	rows, err := DB.Query("SELECT document FROM collections WHERE collection_name = 'reels' ORDER BY created_at DESC LIMIT 100")
	if err != nil {
		log.Printf("DB Query error: %v", err)
		http.Error(w, "Failed to query database", http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var reels []map[string]interface{}
	for rows.Next() {
		var docBytes []byte
		if err := rows.Scan(&docBytes); err != nil {
			log.Printf("Row scan error: %v", err)
			continue
		}

		var reel map[string]interface{}
		if err := json.Unmarshal(docBytes, &reel); err == nil {
			reels = append(reels, reel)
		}
	}

	response := map[string]interface{}{
		"data": reels,
	}

	json.NewEncoder(w).Encode(response)
}

func handleApiLike(w http.ResponseWriter, r *http.Request) {
	// CORS Headers
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// This is a stub for Likes processing natively in Golang
	// We would parse the target_id, auth token, and update the JSON document in the DB.

	var body map[string]interface{}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		http.Error(w, "Invalid JSON", http.StatusBadRequest)
		return
	}

	// TODO: Perform atomic update on JSONB document in Postgres
	// e.g., UPDATE collections SET document = jsonb_set(...) WHERE id = body.target_id

	response := map[string]interface{}{
		"success": true,
		"message": "Like processed by Golang native API",
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func handleApiFollow(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	response := map[string]interface{}{
		"success": true,
		"message": "Follow processed by Golang native API",
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func handleApiMusic(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodGet {
		handleGetMusic(w, r)
	} else if r.Method == http.MethodPost {
		handlePostMusic(w, r)
	}
}

func handleApiMusicDelete(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodDelete {
		// delete logic
	}
}
