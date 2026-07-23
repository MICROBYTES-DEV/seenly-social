package main

import (
	"database/sql"
	"fmt"
	"log"

	_ "github.com/lib/pq"
)

func main() {
	// Using the direct database connection (Session mode) instead of pooler
	connStr := "postgresql://postgres:DbPass_Secure99!x7z@db.bpjqyonuxemikswnakki.supabase.co:5432/postgres?sslmode=require"
	db, err := sql.Open("postgres", connStr)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	query := `
CREATE TABLE IF NOT EXISTS public.atoms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id TEXT NOT NULL,
    parent_id UUID REFERENCES public.atoms(id) ON DELETE CASCADE,
    author_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    author_handle TEXT,
    avatar_url TEXT,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    likes INTEGER DEFAULT 0
);

ALTER TABLE public.atoms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read access to atoms" ON public.atoms FOR SELECT USING (true);
CREATE POLICY "Allow public insert to atoms" ON public.atoms FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update to atoms" ON public.atoms FOR UPDATE USING (true);
`

	_, err = db.Exec(query)
	if err != nil {
		log.Fatalf("Error creating table: %v", err)
	}
	fmt.Println("Successfully created atoms table and policies!")
}
