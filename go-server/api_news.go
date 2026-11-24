package main

import (
	"encoding/json"
	"log"
	"math/rand"
	"net/http"
	"os"
	"time"
)

func handleApiNews(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	supabaseUrl := os.Getenv("VITE_SUPABASE_URL")
	supabaseKey := os.Getenv("VITE_SUPABASE_ANON_KEY")

	if supabaseUrl == "" || supabaseKey == "" {
		http.Error(w, "Supabase config missing", http.StatusInternalServerError)
		return
	}

	// Fetch up to 100 recent posts
	req, _ := http.NewRequest("GET", supabaseUrl+"/rest/v1/collections?select=document&collection_name=eq.posts&order=created_at.desc&limit=100", nil)
	req.Header.Add("apikey", supabaseKey)
	req.Header.Add("Authorization", "Bearer "+supabaseKey)

	client := &http.Client{}
	resp, err := client.Do(req)

	if err != nil || resp.StatusCode != 200 {
		log.Printf("Failed to fetch posts: %v", err)
		http.Error(w, "Failed to fetch posts from DB", http.StatusInternalServerError)
		return
	}
	defer resp.Body.Close()

	var result []map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		log.Printf("Failed to decode posts: %v", err)
		http.Error(w, "Failed to decode posts", http.StatusInternalServerError)
		return
	}

	var posts []map[string]interface{}
	for _, row := range result {
		doc, ok := row["document"].(map[string]interface{})
		if ok {
			posts = append(posts, doc)
		}
	}

	// SMART ALGORITHM: Rotation & Shuffle
	// The user requested the posts to rotate so they aren't always the exact same static order.
	rng := rand.New(rand.NewSource(time.Now().UnixNano()))
	rng.Shuffle(len(posts), func(i, j int) {
		posts[i], posts[j] = posts[j], posts[i]
	})

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"data":    posts,
		"strategy": "smart_rotation",
	})
}
