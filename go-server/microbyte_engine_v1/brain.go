package microbyte_engine_v1

import (
	"log"
	"time"
)

// startVelocityProcessor runs a background loop to constantly calculate viral velocity and decay
func startVelocityProcessor() {
	ticker := time.NewTicker(5 * time.Minute)
	defer ticker.Stop()

	for {
		<-ticker.C
		// 1. Decay the base score of older videos (e.g., -1% every hour)
		// 2. Calculate viral velocity (number of likes/views in the last 15 minutes)
		// 3. Update the `video_vectors` table with the new scores

		if DB == nil {
			continue
		}

		// Example Query to calculate velocity: 
		// UPDATE video_vectors SET viral_velocity = (SELECT count(*) FROM telemetry_logs WHERE video_id = video_vectors.id AND created_at > NOW() - INTERVAL '15 minutes')
		
		_, err := DB.Exec(`
			UPDATE video_vectors 
			SET viral_velocity = (
				SELECT count(*) 
				FROM telemetry_logs 
				WHERE telemetry_logs.video_id = video_vectors.id 
				AND action_type IN ('like', 'share') 
				AND created_at > NOW() - INTERVAL '1 hour'
			),
			base_score = GREATEST(0.1, base_score * 0.99) -- 1% decay per run
		`)
		if err != nil {
			log.Printf("Error processing viral velocity: %v", err)
		} else {
			log.Println("♻️ Processed viral velocity & decay for all videos")
		}
	}
}

// bumpViralVelocity increments velocity for a specific video instantly on high-value actions
func bumpViralVelocity(videoID string, actionType string) {
	weight := 1.0
	if actionType == "share" {
		weight = 5.0
	} else if actionType == "like" {
		weight = 2.0
	}

	if DB == nil {
		return
	}

	_, err := DB.Exec(`
		UPDATE video_vectors 
		SET viral_velocity = viral_velocity + $1 
		WHERE id = $2
	`, weight, videoID)
	if err != nil {
		log.Printf("Error bumping viral velocity for %s: %v", videoID, err)
	}
}

// ExtractHashtags extracts keywords from a caption to form a basic vector (Mock for now)
func ExtractHashtags(caption string) []string {
	// Simple mock: we'd use regex or NLP to extract #tags here
	return []string{"#trending", "#viral"}
}
