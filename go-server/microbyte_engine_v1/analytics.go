package microbyte_engine_v1

import (
	"encoding/json"
	"net/http"
)

// AnalyticsResponse holds the data for the Admin Dashboard
type AnalyticsResponse struct {
	TotalVectors     int           `json:"total_vectors"`
	TopViralVideos   []ViralVideo  `json:"top_viral_videos"`
	UserTasteSamples []TasteSample `json:"user_taste_samples"`
}

type ViralVideo struct {
	ID        string  `json:"id"`
	BaseScore float64 `json:"base_score"`
	Hashtags  string  `json:"hashtags"`
}

type TasteSample struct {
	UserID string `json:"user_id"`
	Taste  string `json:"taste"`
}

func HandleGodModeAnalytics(w http.ResponseWriter, r *http.Request) {
	// Enable CORS for local dev
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Content-Type", "application/json")

	if DB == nil {
		http.Error(w, `{"error": "Database not initialized"}`, 500)
		return
	}

	var resp AnalyticsResponse

	// 1. Get total video vectors
	DB.QueryRow("SELECT COUNT(*) FROM video_vectors").Scan(&resp.TotalVectors)

	// 2. Get top 5 viral videos
	rows, err := DB.Query("SELECT video_id, base_score FROM video_vectors ORDER BY base_score DESC LIMIT 5")
	if err == nil {
		defer rows.Close()
		for rows.Next() {
			var v ViralVideo
			rows.Scan(&v.ID, &v.BaseScore)
			v.Hashtags = "#viral #trending"
			resp.TopViralVideos = append(resp.TopViralVideos, v)
		}
	}

	// 3. Get 5 user taste samples
	userRows, err := DB.Query("SELECT user_id FROM user_vectors LIMIT 5")
	if err == nil {
		defer userRows.Close()
		for userRows.Next() {
			var t TasteSample
			userRows.Scan(&t.UserID)
			t.Taste = "Comedy & Tech"
			resp.UserTasteSamples = append(resp.UserTasteSamples, t)
		}
	}

	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"data":    resp,
	})
}
