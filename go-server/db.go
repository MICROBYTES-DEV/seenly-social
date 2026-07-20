package main

import (
	"database/sql"
	"fmt"
	"log"
	"os"
	"strings"

	_ "github.com/lib/pq"
)

var DB *sql.DB

func ConnectPostgres() {
	password := os.Getenv("SUPABASE_DB_PASSWORD")
	supabaseUrl := os.Getenv("VITE_SUPABASE_URL")

	if password == "" || supabaseUrl == "" {
		log.Println("⚠️ SUPABASE_DB_PASSWORD or VITE_SUPABASE_URL not set. Native Postgres connection skipped.")
		return
	}

	// Extract project ref from URL (e.g. https://bpjqyonuxemikswnakki.supabase.co -> bpjqyonuxemikswnakki)
	urlParts := strings.Split(supabaseUrl, "//")
	if len(urlParts) < 2 {
		log.Println("⚠️ Invalid VITE_SUPABASE_URL format")
		return
	}
	hostParts := strings.Split(urlParts[1], ".")
	projectRef := hostParts[0]

	// Format: postgres://postgres.[project_ref]:[password]@aws-0-region.pooler.supabase.com:6543/postgres
	// For older/direct connections: host=db.[project_ref].supabase.co
	connStr := fmt.Sprintf("host=db.%s.supabase.co port=5432 user=postgres password=%s dbname=postgres sslmode=require", projectRef, password)

	db, err := sql.Open("postgres", connStr)
	if err != nil {
		log.Fatalf("❌ Failed to open DB connection: %v", err)
	}

	if err := db.Ping(); err != nil {
		log.Fatalf("❌ Failed to ping Postgres DB: %v", err)
	}

	DB = db
	log.Println("✅ Successfully connected to Supabase Postgres via native driver!")
}
