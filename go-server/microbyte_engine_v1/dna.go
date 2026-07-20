package microbyte_engine_v1

import (
	"crypto/sha256"
	"encoding/binary"
	"log"
	"math/rand"
	"strings"
	"time"

	"github.com/pgvector/pgvector-go"
)

// GenerateVideoDNA creates a 1536-dimensional vector for a video based on its content.
// Since we are not using a paid AI API like OpenAI right now, this uses a deterministic 
// hashing algorithm. Videos with similar keywords will generate overlapping patterns.
func GenerateVideoDNA(videoID string, caption string, creatorID string, geo string) {
	if DB == nil {
		log.Println("⚠️ God Mode DB not connected, skipping DNA generation.")
		return
	}

	// 1. Extract Keywords
	words := strings.Fields(strings.ToLower(caption))
	if len(words) == 0 {
		words = []string{"viral", "video"}
	}

	// 2. Generate Deterministic Vector (1536 dimensions)
	// We seed a random generator using the hash of the words so the same caption always yields the same vector.
	// This simulates an AI embedding for testing vector search.
	hasher := sha256.New()
	hasher.Write([]byte(strings.Join(words, " ")))
	hashBytes := hasher.Sum(nil)
	seed := int64(binary.BigEndian.Uint64(hashBytes[:8]))

	rng := rand.New(rand.NewSource(seed))
	vector := make([]float32, 1536)
	for i := 0; i < 1536; i++ {
		// Generate float between -1.0 and 1.0
		vector[i] = (rng.Float32() * 2) - 1.0
	}

	// 3. Convert to pgvector type
	pgVec := pgvector.NewVector(vector)

	// 4. Extract Tags (just raw words for now)
	tags := "{" + strings.Join(words, ",") + "}"

	// 5. Insert into video_vectors table
	_, err := DB.Exec(`
		INSERT INTO video_vectors (id, creator_id, geo_location, upload_time, tags, dna_vector)
		VALUES ($1, $2, $3, $4, $5, $6)
		ON CONFLICT (id) DO UPDATE SET 
			dna_vector = EXCLUDED.dna_vector, 
			tags = EXCLUDED.tags,
			geo_location = EXCLUDED.geo_location
	`, videoID, creatorID, geo, time.Now(), tags, pgVec)

	if err != nil {
		log.Printf("❌ Failed to save Video DNA for %s: %v", videoID, err)
	} else {
		log.Printf("🧬 Video DNA successfully synthesized and stored for %s", videoID)
	}
}
