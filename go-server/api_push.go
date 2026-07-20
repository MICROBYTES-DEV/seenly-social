package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"
	"sync"

	webpush "github.com/SherClockHolmes/webpush-go"
)

// PushSubscription represents a browser push subscription
type PushSubscription struct {
	Endpoint string `json:"endpoint"`
	Keys     struct {
		P256dh string `json:"p256dh"`
		Auth   string `json:"auth"`
	} `json:"keys"`
}

// In-memory store for push subscriptions (keyed by userId)
var pushSubscriptions = struct {
	sync.RWMutex
	store map[string][]PushSubscription
}{store: make(map[string][]PushSubscription)}

// handlePushSubscribe saves a user's push subscription
func handlePushSubscribe(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusOK)
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var payload struct {
		UserID       string           `json:"user_id"`
		Subscription PushSubscription `json:"subscription"`
	}
	if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
		http.Error(w, "Invalid JSON", http.StatusBadRequest)
		return
	}

	if payload.UserID == "" || payload.Subscription.Endpoint == "" {
		http.Error(w, "Missing user_id or subscription", http.StatusBadRequest)
		return
	}

	pushSubscriptions.Lock()
	// Remove duplicates before adding
	existing := pushSubscriptions.store[payload.UserID]
	deduplicated := []PushSubscription{}
	for _, sub := range existing {
		if sub.Endpoint != payload.Subscription.Endpoint {
			deduplicated = append(deduplicated, sub)
		}
	}
	deduplicated = append(deduplicated, payload.Subscription)
	pushSubscriptions.store[payload.UserID] = deduplicated
	pushSubscriptions.Unlock()

	log.Printf("📱 Push subscription saved for user %s (total: %d devices)", payload.UserID, len(deduplicated))
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]bool{"success": true})
}

// handleVapidPublicKey returns the VAPID public key for frontend subscription
func handleVapidPublicKey(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusOK)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	pubKey := os.Getenv("VAPID_PUBLIC_KEY")
	if pubKey == "" {
		pubKey = "bRoP0H4oc7NOpTFp3Axy55xagBvO0c54eqeBOICpF0tBC2ssEV30vXuysthIRUV30mij9m8DKmjOBQljzFJX2A"
	}
	json.NewEncoder(w).Encode(map[string]string{"publicKey": pubKey})
}

// SendPushToUser sends a push notification to all devices registered for a user
func SendPushToUser(targetUserID string, title string, body string, chatID string) {
	pushSubscriptions.RLock()
	subs, exists := pushSubscriptions.store[targetUserID]
	pushSubscriptions.RUnlock()

	if !exists || len(subs) == 0 {
		return
	}

	vapidPrivate := os.Getenv("VAPID_PRIVATE_KEY")
	vapidPublic := os.Getenv("VAPID_PUBLIC_KEY")
	if vapidPublic == "" || vapidPrivate == "" {
		vapidPublic = "bRoP0H4oc7NOpTFp3Axy55xagBvO0c54eqeBOICpF0tBC2ssEV30vXuysthIRUV30mij9m8DKmjOBQljzFJX2A"
		vapidPrivate = "ilwFPJPAo5madWAWlp1OLqbSbJ8MqRsOlpHwd4pIXgc"
	}
	vapidEmail := "mailto:admin@seenly.app"

	notifPayload, _ := json.Marshal(map[string]string{
		"title":  title,
		"body":   body,
		"chatId": chatID,
	})

	for _, sub := range subs {
		go func(s PushSubscription) {
			resp, err := webpush.SendNotification(notifPayload, &webpush.Subscription{
				Endpoint: s.Endpoint,
				Keys: webpush.Keys{
					P256dh: s.Keys.P256dh,
					Auth:   s.Keys.Auth,
				},
			}, &webpush.Options{
				Subscriber:      vapidEmail,
				VAPIDPublicKey:  vapidPublic,
				VAPIDPrivateKey: vapidPrivate,
				TTL:             60,
			})
			if err != nil {
				log.Printf("❌ Push notification failed: %v", err)
				return
			}
			defer resp.Body.Close()
			log.Printf("📲 Push sent to %s (status: %d)", s.Endpoint[:40], resp.StatusCode)
		}(sub)
	}
}
