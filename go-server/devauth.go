package main

import (
	"net/http"
	"os"
)

func isDeveloperAuthorized(r *http.Request) bool {
	secret := r.Header.Get("x-developer-secret")
	if secret == "" {
		secret = r.FormValue("developer_secret")
	}

	envSecret := os.Getenv("DEVELOPER_SECRET")
	if envSecret != "" && secret == envSecret {
		return true
	}

	// For now, if no DEVELOPER_SECRET is configured, we deny access
	// We can add JWT verification here later if needed
	return false
}
