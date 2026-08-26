package main

import (
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"time"

	"github.com/google/uuid"
)

func extractAudioAndSaveToR2(videoUrl, title, artist string) {
	tempDir, err := os.MkdirTemp("", "ffmpeg-*")
	if err != nil {
		log.Printf("Error creating temp dir: %v", err)
		return
	}
	defer os.RemoveAll(tempDir)

	videoPath := filepath.Join(tempDir, "video.mp4")
	audioPath := filepath.Join(tempDir, "audio.mp3")

	resp, err := http.Get(videoUrl)
	if err != nil {
		log.Printf("Error downloading video: %v", err)
		return
	}
	defer resp.Body.Close()

	f, err := os.Create(videoPath)
	if err != nil {
		log.Printf("Error creating video file: %v", err)
		return
	}
	io.Copy(f, resp.Body)
	f.Close()

	cmd := exec.Command("ffmpeg", "-i", videoPath, "-q:a", "0", "-map", "a", audioPath, "-y")
	output, err := cmd.CombinedOutput()
	if err != nil {
		log.Printf("Error running ffmpeg: %v, output: %s", err, string(output))
		return
	}

	audioFile, err := os.Open(audioPath)
	if err != nil {
		log.Printf("Error opening audio file: %v", err)
		return
	}
	defer audioFile.Close()

	audioKey := fmt.Sprintf("music/audio/%d-%s.mp3", time.Now().Unix(), uuid.New().String()[:8])
	audioUrl, err := UploadToR2(audioFile, audioKey, "audio/mpeg")
	if err != nil {
		log.Printf("Error uploading extracted audio: %v", err)
		return
	}

	docId := uuid.New().String()
	trackDoc := map[string]interface{}{
		"_id":        docId,
		"id":         docId,
		"title":      title,
		"artist":     artist,
		"audio_url":  audioUrl,
		"cover_url":  "",
		"is_active":  true,
		"created_at": time.Now().Format(time.RFC3339),
	}
	docBytes, _ := json.Marshal(trackDoc)
	_, err = DB.Exec("INSERT INTO collections (id, collection_name, document) VALUES ($1, $2, $3)", docId, "music", docBytes)
	if err != nil {
		log.Printf("Error saving extracted music to DB: %v", err)
	}
}

// Merge Video and Audio using FFmpeg and upload to Cloudflare R2
func mergeVideoAndAudioSync(videoUrl, audioUrl string, startTime float64, videoVol, audioVol float64) (string, error) {
	tempDir, err := os.MkdirTemp("", "ffmpeg-mux-*")
	if err != nil {
		return "", err
	}
	defer os.RemoveAll(tempDir)

	videoPath := filepath.Join(tempDir, "input_video.mp4")
	audioPath := filepath.Join(tempDir, "input_audio.mp3")
	outputPath := filepath.Join(tempDir, "output_merged.mp4")

	// 1. Download Video
	vResp, err := http.Get(videoUrl)
	if err != nil {
		return "", fmt.Errorf("failed to download video: %v", err)
	}
	defer vResp.Body.Close()
	vFile, err := os.Create(videoPath)
	if err != nil {
		return "", err
	}
	io.Copy(vFile, vResp.Body)
	vFile.Close()

	// 2. Download Audio
	aResp, err := http.Get(audioUrl)
	if err != nil {
		return "", fmt.Errorf("failed to download audio: %v", err)
	}
	defer aResp.Body.Close()
	aFile, err := os.Create(audioPath)
	if err != nil {
		return "", err
	}
	io.Copy(aFile, aResp.Body)
	aFile.Close()

	if videoVol <= 0 {
		videoVol = 1.0
	}
	if audioVol <= 0 {
		audioVol = 1.0
	}

	// 3. Run FFmpeg to overlay audio on video starting from startTime
	filterStr := fmt.Sprintf("[0:a]volume=%.2f[a0];[1:a]volume=%.2f[a1];[a0][a1]amix=inputs=2:duration=first[aout]", videoVol, audioVol)
	startStr := fmt.Sprintf("%.2f", startTime)

	cmd := exec.Command("ffmpeg",
		"-i", videoPath,
		"-ss", startStr,
		"-i", audioPath,
		"-filter_complex", filterStr,
		"-map", "0:v",
		"-map", "[aout]",
		"-c:v", "copy",
		"-c:a", "aac",
		"-shortest",
		"-y", outputPath,
	)

	output, err := cmd.CombinedOutput()
	if err != nil {
		// Fallback: If original video has no audio stream, mix only the added audio
		log.Printf("FFmpeg complex mix notice: %v, attempting single audio stream replace...", err)
		cmdFallback := exec.Command("ffmpeg",
			"-i", videoPath,
			"-ss", startStr,
			"-i", audioPath,
			"-map", "0:v",
			"-map", "1:a",
			"-c:v", "copy",
			"-c:a", "aac",
			"-shortest",
			"-y", outputPath,
		)
		fallbackOutput, fallbackErr := cmdFallback.CombinedOutput()
		if fallbackErr != nil {
			log.Printf("FFmpeg merge fallback error: %v, output: %s", fallbackErr, string(fallbackOutput))
			return "", fmt.Errorf("ffmpeg merge error: %v", fallbackErr)
		}
	} else {
		log.Printf("FFmpeg video-audio merge successful for %s, output: %s", videoUrl, string(output))
	}

	// 4. Upload merged MP4 to Cloudflare R2
	mergedFile, err := os.Open(outputPath)
	if err != nil {
		return "", err
	}
	defer mergedFile.Close()

	mergedKey := fmt.Sprintf("reels/merged/%d-%s.mp4", time.Now().Unix(), uuid.New().String()[:8])
	mergedUrl, err := UploadToR2(mergedFile, mergedKey, "video/mp4")
	if err != nil {
		return "", err
	}

	return mergedUrl, nil
}

// HTTP Handler for /api/video/merge-audio
func handleMergeVideoAudio(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusOK)
		return
	}

	var req struct {
		VideoUrl       string  `json:"video_url"`
		AudioUrl       string  `json:"audio_url"`
		MusicStartTime float64 `json:"music_start_time"`
		VideoVolume    float64 `json:"video_volume"`
		AudioVolume    float64 `json:"audio_volume"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, `{"error": "Invalid request body"}`, http.StatusBadRequest)
		return
	}

	if req.VideoUrl == "" || req.AudioUrl == "" {
		http.Error(w, `{"error": "video_url and audio_url are required"}`, http.StatusBadRequest)
		return
	}

	mergedUrl, err := mergeVideoAndAudioSync(req.VideoUrl, req.AudioUrl, req.MusicStartTime, req.VideoVolume, req.AudioVolume)
	if err != nil {
		log.Printf("Error merging video and audio: %v", err)
		http.Error(w, fmt.Sprintf(`{"error": "%s"}`, err.Error()), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success":    true,
		"merged_url": mergedUrl,
	})
}
