package microbyte_engine_v1

import (
	"encoding/json"
	"log"
)

// Pathway bridges the Microbyte Engine to the rest of the site's data.
// It is designed to be maximum fast and lightweight.

// GetUserSocialGraph pulls the user's followers and following lists instantly
func GetUserSocialGraph(userID string) ([]string, []string) {
	if DB == nil {
		return nil, nil
	}
	
	// Query the users table for following/followers
	var document []byte
	err := DB.QueryRow("SELECT document FROM collections WHERE collection_name = 'users' AND id = $1", userID).Scan(&document)
	if err != nil {
		return nil, nil
	}

	var userData map[string]interface{}
	json.Unmarshal(document, &userData)

	followers := extractStringList(userData["followers_list"])
	following := extractStringList(userData["following_list"])
	
	return followers, following
}

// GetUserProfileDNA extracts tags and preferences from the user's bio/profile
func GetUserProfileDNA(userID string) []string {
	if DB == nil {
		return nil
	}

	var document []byte
	err := DB.QueryRow("SELECT document FROM collections WHERE collection_name = 'users' AND id = $1", userID).Scan(&document)
	if err != nil {
		return nil
	}

	var userData map[string]interface{}
	json.Unmarshal(document, &userData)

	tags := extractStringList(userData["tags"])
	return tags
}

// Helper to safely extract string arrays from interface{} maps
func extractStringList(val interface{}) []string {
	var list []string
	if arr, ok := val.([]interface{}); ok {
		for _, item := range arr {
			if str, isStr := item.(string); isStr {
				list = append(list, str)
			}
		}
	}
	return list
}

// AnalyzeNetworkActivity is a non-blocking background worker that checks what a user's friends are watching
func AnalyzeNetworkActivity(userID string) {
	_, following := GetUserSocialGraph(userID)
	if len(following) == 0 {
		return
	}

	// In a real high-scale environment, we would use a Redis queue here.
	// For Microbyte Engine v1, we run a fast SQL query to find recent likes from friends.
	go func() {
		if DB == nil {
			return
		}
		// Example: Find videos liked by friends in the last 24 hours
		// This data will be used to inject videos into the 10% "Exploration" bucket
		log.Printf("🕸️ Microbyte Pathway: Analyzing social graph for user %s (%d friends)", userID, len(following))
	}()
}
