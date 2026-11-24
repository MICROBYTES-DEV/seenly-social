package main

import (
	"context"
	"fmt"
	"io"
	"log"
	"os"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/s3"
)

var S3Client *s3.Client

func InitS3() {
	r2AccountId := os.Getenv("R2_ACCOUNT_ID")
	r2AccessKey := os.Getenv("R2_ACCESS_KEY_ID")
	r2SecretKey := os.Getenv("R2_SECRET_ACCESS_KEY")

	if r2AccountId == "" || r2AccessKey == "" || r2SecretKey == "" {
		log.Println("⚠️ Cloudflare R2 variables not set. S3 Uploads disabled.")
		return
	}

	r2Resolver := aws.EndpointResolverWithOptionsFunc(func(service, region string, options ...interface{}) (aws.Endpoint, error) {
		return aws.Endpoint{
			URL: fmt.Sprintf("https://%s.r2.cloudflarestorage.com", r2AccountId),
		}, nil
	})

	cfg, err := config.LoadDefaultConfig(context.TODO(),
		config.WithEndpointResolverWithOptions(r2Resolver),
		config.WithCredentialsProvider(credentials.NewStaticCredentialsProvider(r2AccessKey, r2SecretKey, "")),
		config.WithRegion("auto"),
	)

	if err != nil {
		log.Fatalf("❌ Failed to load S3/R2 config: %v", err)
	}

	S3Client = s3.NewFromConfig(cfg)
	log.Println("✅ Successfully connected to Cloudflare R2")
}

// UploadToR2 uploads a file stream to R2 and returns the public URL
func UploadToR2(file io.Reader, key string, contentType string) (string, error) {
	if S3Client == nil {
		return "", fmt.Errorf("S3Client is not initialized. R2 variables may be missing.")
	}

	bucketName := os.Getenv("R2_BUCKET_NAME")
	if bucketName == "" {
		bucketName = "modebook"
	}
	publicUrlBase := os.Getenv("R2_PUBLIC_URL")

	_, err := S3Client.PutObject(context.TODO(), &s3.PutObjectInput{
		Bucket:      aws.String(bucketName),
		Key:         aws.String(key),
		Body:        file,
		ContentType: aws.String(contentType),
	})

	if err != nil {
		return "", err
	}

	return fmt.Sprintf("%s/%s", publicUrlBase, key), nil
}

// GeneratePresignedURL generates a presigned URL for direct client upload
func GeneratePresignedURL(key string, contentType string) (string, error) {
	bucketName := os.Getenv("R2_BUCKET_NAME")
	if bucketName == "" {
		bucketName = "modebook"
	}

	presignClient := s3.NewPresignClient(S3Client)
	presignResult, err := presignClient.PresignPutObject(context.TODO(), &s3.PutObjectInput{
		Bucket:      aws.String(bucketName),
		Key:         aws.String(key),
		ContentType: aws.String(contentType),
	})
	if err != nil {
		return "", err
	}

	return presignResult.URL, nil
}
