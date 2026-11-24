package microbyte_engine_v1

import (
	"encoding/json"
	"log"
	"net/http"
)

// HandleFeedInjector is the GET /api/feed/godmode endpoint
func HandleFeedInjector(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusOK)
		return
	}

	userID := r.URL.Query().Get("userId")
	userGeo := r.URL.Query().Get("geo") // Passed from frontend or IP extraction

	if DB == nil {
		http.Error(w, "Database not connected", http.StatusInternalServerError)
		return
	}

	// The Mix Strategy:
	// 60% Highly Matched Videos (Cosine Similarity on vectors)
	// 20% Viral Velocity (High viral_velocity score)
	// 10% Local/Geo (Matching geo_location)
	// 10% Exploration (Random new videos with 0 velocity)

	var feed []map[string]interface{}

	// TODO: Replace with actual Supabase `pgvector` queries once enabled
	// For now, we mock the SQL query logic
	
	/* Actual SQL logic for FYP (60%) when pgvector is active:
	SELECT id, document FROM collections c
	JOIN video_vectors v ON c.id = v.id
	ORDER BY v.dna_vector <=> (SELECT taste_vector FROM user_vectors WHERE user_id = $1)
	LIMIT 6
	*/

	/* Actual SQL logic for Viral (20%):
	SELECT id, document FROM collections c
	JOIN video_vectors v ON c.id = v.id
	ORDER BY v.viral_velocity DESC
	LIMIT 2
	*/

	// Mock response until DB is populated
	log.Printf("💉 Injector generating feed for User: %s (Geo: %s)", userID, userGeo)
	
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"data":    feed,
		"strategy": "60_fyp_20_viral_10_geo_10_new",
	})
}
