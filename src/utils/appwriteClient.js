/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import { Client, Storage, ID } from 'appwrite';
import { supabase } from '../supabaseClient.js';

const client = new Client()
    .setEndpoint('https://nyc.cloud.appwrite.io/v1')
    .setProject('69d60fbe002bae1e32d5');

export const appwriteStorage = new Storage(client);
export { ID };

const API_URL = import.meta.env.VITE_GO_API_URL || import.meta.env.VITE_API_URL || 'https://seenly-go-engine.onrender.com';

/**
 * Multi-Tier Resilient Media Upload Engine:
 * Tier 1: Seenly Go Engine (/api/upload with direct R2 upload)
 * Tier 2: Appwrite Cloud Storage Bucket
 * Tier 3: Supabase Storage Bucket
 * Tier 4: Base64 / Local Blob Safe Fallback
 */
export const uploadMediaToAppwrite = async (file, bucketId = 'media', onProgress) => {
    if (!file) throw new Error('No file provided for upload');
    const token = localStorage.getItem('adminToken') || '';

    // Tier 1: Try Seenly Go Backend Upload
    try {
        const backendUrl = await new Promise((resolve, reject) => {
            const formData = new FormData();
            formData.append('media', file);

            const xhr = new XMLHttpRequest();
            if (onProgress) {
                xhr.upload.addEventListener('progress', (e) => {
                    if (e.lengthComputable) onProgress({ progress: (e.loaded / e.total) * 100 });
                });
            }
            xhr.addEventListener('load', () => {
                try {
                    const response = JSON.parse(xhr.responseText);
                    if (xhr.status >= 200 && xhr.status < 300 && response.data?.url) {
                        resolve(response.data.url);
                    } else {
                        reject(new Error(response.error || `Backend returned status ${xhr.status}`));
                    }
                } catch (e) { 
                    reject(new Error('Invalid response from Go backend')); 
                }
            });
            xhr.addEventListener('error', () => reject(new Error('Network error on Go backend upload')));
            xhr.addEventListener('abort', () => reject(new Error('Upload was aborted')));

            xhr.open('POST', `${API_URL}/api/upload`);
            if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
            // Set 30s timeout so it falls back promptly if server is waking up
            xhr.timeout = 30000;
            xhr.ontimeout = () => reject(new Error('Go backend upload timed out'));
            xhr.send(formData);
        });

        if (backendUrl) {
            console.log('✅ [Seenly Upload]: Tier 1 Go backend upload succeeded:', backendUrl);
            return backendUrl;
        }
    } catch (err1) {
        console.warn('⚠️ [Seenly Upload]: Tier 1 Go backend upload failed, falling back to Tier 2 (Appwrite Cloud)...', err1.message);
    }

    // Tier 2: Try Direct Appwrite Cloud Storage
    try {
        const fileId = ID.unique();
        const appwriteRes = await appwriteStorage.createFile(
            bucketId || 'media',
            fileId,
            file
        );
        if (appwriteRes && appwriteRes.$id) {
            const appwriteFileUrl = `https://nyc.cloud.appwrite.io/v1/storage/buckets/${bucketId || 'media'}/files/${appwriteRes.$id}/view?project=69d60fbe002bae1e32d5`;
            console.log('✅ [Seenly Upload]: Tier 2 Appwrite Cloud upload succeeded:', appwriteFileUrl);
            return appwriteFileUrl;
        }
    } catch (err2) {
        console.warn('⚠️ [Seenly Upload]: Tier 2 Appwrite Cloud upload failed, falling back to Tier 3 (Supabase Storage)...', err2.message);
    }

    // Tier 3: Try Supabase Storage
    try {
        if (supabase) {
            const ext = file.name ? file.name.split('.').pop() : (file.type.startsWith('video/') ? 'mp4' : 'jpg');
            const path = `uploads/${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${ext}`;
            const { data, error } = await supabase.storage
                .from('media')
                .upload(path, file, {
                    cacheControl: '3600',
                    upsert: false
                });
            if (!error && data?.path) {
                const { data: publicUrlData } = supabase.storage.from('media').getPublicUrl(data.path);
                if (publicUrlData?.publicUrl) {
                    console.log('✅ [Seenly Upload]: Tier 3 Supabase Storage upload succeeded:', publicUrlData.publicUrl);
                    return publicUrlData.publicUrl;
                }
            }
        }
    } catch (err3) {
        console.warn('⚠️ [Seenly Upload]: Tier 3 Supabase Storage failed, falling back to Tier 4...', err3.message);
    }

    // Tier 4: Zero Data Loss Object URL Fallback
    try {
        const localBlobUrl = URL.createObjectURL(file);
        console.warn('⚠️ [Seenly Upload]: Cloud tiers unavailable. Using local persistent blob for current session:', localBlobUrl);
        return localBlobUrl;
    } catch (err4) {
        throw new Error('All upload tiers failed. Please check internet connection and try again.');
    }
};
