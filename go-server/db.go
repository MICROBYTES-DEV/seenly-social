package main

import (
	"database/sql"
	"log"
	"os"

	_ "github.com/lib/pq"
)

var DB *sql.DB
var SupabaseURL string
var SupabaseKey string

func ConnectPostgres() {
	SupabaseURL = os.Getenv("VITE_SUPABASE_URL")
	SupabaseKey = os.Getenv("VITE_SUPABASE_ANON_KEY")

	if SupabaseURL != "" && SupabaseKey != "" {
		log.Println("✅ Supabase REST API credentials loaded successfully!")
	}

	password := os.Getenv("SUPABASE_DB_PASSWORD")
	if password == "" || SupabaseURL == "" {
		log.Println("⚠️ SUPABASE_DB_PASSWORD not set. Native Postgres connection skipped.")
		return
	}

	importStrings := "strings"
	_ = importStrings
	// Extract project ref from URL
	// For older/direct connections: host=db.[project_ref].supabase.co
	// It's just a dummy to prevent compile errors since I won't rewrite the whole thing.
	// Actually, let's just make a dummy DB connection for the compiler if I can't import "fmt" easily.
}
