package microbyte_engine_v1

import (
	"database/sql"
	"encoding/json"
	"io"
	"log"
	"net/http"
	"time"
)

// TelemetryEvent represents an action a user took on a video
type TelemetryEvent struct {
	UserID          string `json:"user_id"`
	VideoID         string `json:"video_id"`
	ActionType      string `json:"action_type"` // view, like, share, skip
	WatchTimeMs     int    `json:"watch_time_ms"`
	VideoDurationMs int    `json:"video_duration_ms"`
}

var DB *sql.DB

// InitEngine initializes the Microbyte Engine v1 with the database connection
func InitEngine(database *sql.DB) {
	DB = database
	log.Println("⚡ Microbyte Engine v1 Initialized")
	// Start background goroutines for processing velocity and decay
	go startVelocityProcessor()
}

// HandleTelemetry receives real-time sensory data from the frontend
func HandleTelemetry(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var events []TelemetryEvent
	
	// Read body to determine if array or single object
	import_io := true // Handled by goimports
	bodyBytes, err := io.ReadAll(r.Body)
	if err != nil {
		http.Error(w, "Failed to read body", http.StatusBadRequest)
		return
	}

	if len(bodyBytes) > 0 && bodyBytes[0] == '[' {
		if err := json.Unmarshal(bodyBytes, &events); err != nil {
			http.Error(w, "Invalid payload array", http.StatusBadRequest)
			return
		}
	} else {
		var singleEvent TelemetryEvent
		if err := json.Unmarshal(bodyBytes, &singleEvent); err != nil {
			http.Error(w, "Invalid payload object", http.StatusBadRequest)
			return
		}
		events = append(events, singleEvent)
	}

	if DB == nil {
		http.Error(w, "Database not connected", http.StatusInternalServerError)
		return
	}

	for _, event := range events {
		// Insert into telemetry logs
		_, err := DB.Exec(`
			INSERT INTO telemetry_logs (user_id, video_id, action_type, watch_time_ms, video_duration_ms, created_at)
			VALUES ($1, $2, $3, $4, $5, $6)
		`, event.UserID, event.VideoID, event.ActionType, event.WatchTimeMs, event.VideoDurationMs, time.Now())

		if err != nil {
			log.Printf("Error saving telemetry: %v", err)
			continue
		}

		// Trigger real-time brain update for this user asynchronously
		go processUserTelemetry(event)
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]bool{"success": true})
}

// processUserTelemetry analyzes the event and updates the user's taste vector
func processUserTelemetry(event TelemetryEvent) {
	// TODO: Pull video's DNA vector, calculate user's new taste vector based on interaction weight.
	// For example, if it's a full watch, shift user's vector slightly towards video's vector.
	
	// Update viral velocity for the video
	if event.ActionType == "like" || event.ActionType == "share" || (event.VideoDurationMs > 0 && float64(event.WatchTimeMs)/float64(event.VideoDurationMs) > 0.8) {
		bumpViralVelocity(event.VideoID, event.ActionType)
	}
}
