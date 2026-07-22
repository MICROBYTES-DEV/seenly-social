package main

import (
	"log"
	"os"
)

var SupabaseURL string
var SupabaseKey string

func ConnectPostgres() {
	SupabaseURL = os.Getenv("VITE_SUPABASE_URL")
	SupabaseKey = os.Getenv("VITE_SUPABASE_ANON_KEY")

	if SupabaseURL == "" || SupabaseKey == "" {
		log.Println("⚠️ VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY not set. Cannot use Supabase REST API.")
		return
	}

	log.Println("✅ Supabase REST API credentials loaded successfully!")
}
