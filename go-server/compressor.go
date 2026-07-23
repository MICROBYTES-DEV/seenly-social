package main

import (
	"log"
	"os"
	"os/exec"
	"path/filepath"
)

// CompressVideoAsync compresses a video using FFmpeg in the background
// and overwrites the original file on R2.
func CompressVideoAsync(tempFilePath string, videoKey string, contentType string) {
	defer os.Remove(tempFilePath) // Ensure we clean up the original temp file

	log.Printf("🎥 Starting background video compression for: %s", videoKey)

	// Create a temp output file for the compressed video
	outputFile := filepath.Join(filepath.Dir(tempFilePath), "compressed_"+filepath.Base(tempFilePath))
	defer os.Remove(outputFile)

	// Run FFmpeg: libx264, crf 28 (visually lossless but max compression), veryfast preset
	cmd := exec.Command("./ffmpeg", "-i", tempFilePath, "-vcodec", "libx264", "-crf", "28", "-preset", "veryfast", "-y", outputFile)
	
	output, err := cmd.CombinedOutput()
	if err != nil {
		log.Printf("❌ FFmpeg compression failed for %s: %v\nOutput: %s", videoKey, err, string(output))
		return
	}

	log.Printf("✅ Compression successful for %s. Uploading to R2...", videoKey)

	// Open the compressed file
	compressedFile, err := os.Open(outputFile)
	if err != nil {
		log.Printf("❌ Failed to open compressed file for %s: %v", videoKey, err)
		return
	}
	defer compressedFile.Close()

	// Upload back to R2 (overwrites the existing uncompressed file at the same URL)
	_, err = UploadToR2(compressedFile, videoKey, contentType)
	if err != nil {
		log.Printf("❌ Failed to upload compressed video to R2 for %s: %v", videoKey, err)
		return
	}

	log.Printf("🚀 Successfully replaced %s with compressed version on R2!", videoKey)
}
