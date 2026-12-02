/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import { Client, Storage, ID } from 'appwrite';
import { supabase } from '../supabase';

const client = new Client()
    .setEndpoint('https://nyc.cloud.appwrite.io/v1')
    .setProject('69d60fbe002bae1e32d5');

export const appwriteStorage = new Storage(client);
export { ID };

const API_URL = import.meta.env.VITE_GO_API_URL || import.meta.env.VITE_API_URL || 'https://seenly-go-engine.onrender.com';

/**
 * Multi-Tier Resilient Media Upload Engine:
 * Tier 0: Same-Origin Cloudflare R2 (/api/media/upload -> /api/media/file with HTTP 206 Range streaming)
 * Tier 1: Direct Supabase Storage Bucket ('media')
 * Tier 2: Seenly Go Engine (/api/upload with direct R2 upload)
 * Tier 3: Legacy Appwrite Cloud Storage Bucket (fallback only)
 * Note: Never returns ephemeral blob: URLs for cloud persistence.
 */
export const uploadMediaToAppwrite = async (file, bucketId = 'media', onProgress) => {
    if (!file) throw new Error('No file provided for upload');
    const token = localStorage.getItem('adminToken') || '';
    const sizeMb = (file.size || 0) / (1024 * 1024);
    // Adaptive timeout for 30s-120s HD clips so large videos never abort mid-transfer
    const adaptiveTimeoutMs = Math.max(120000, Math.min(360000, Math.round(sizeMb * 8000) + 60000));

    // Tier 0: Same-Origin Cloudflare Pages R2 Upload (Zero CORS, Zero Render Sleep, HTTP 206 Range streaming)
    try {
        const r2Url = await new Promise((resolve, reject) => {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('bucket', 'videostories');
            formData.append('folder', file.type?.startsWith('video/') ? 'videos' : 'images');

            const xhr = new XMLHttpRequest();
            if (onProgress) {
                xhr.upload.addEventListener('progress', (e) => {
                    if (e.lengthComputable) onProgress({ progress: (e.loaded / e.total) * 100 });
                });
            }
            xhr.addEventListener('load', () => {
                try {
                    const response = JSON.parse(xhr.responseText);
                    if (xhr.status >= 200 && xhr.status < 300 && response?.data?.url) {
                        resolve(response.data.url);
                    } else {
                        reject(new Error(response?.error || `Cloudflare R2 returned ${xhr.status}`));
                    }
                } catch {
                    reject(new Error('Invalid response from /api/media/upload'));
                }
            });
            xhr.addEventListener('error', () => reject(new Error('Network error on Cloudflare R2 upload')));
            xhr.addEventListener('abort', () => reject(new Error('Cloudflare R2 upload aborted')));

            xhr.open('POST', '/api/media/upload');
            if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
            xhr.timeout = adaptiveTimeoutMs;
            xhr.ontimeout = () => reject(new Error('Cloudflare R2 upload timed out'));
            xhr.send(formData);
        });

        if (r2Url) {
            console.log('✅ [Seenly Upload]: Tier 0 Cloudflare R2 upload succeeded:', r2Url);
            return r2Url;
        }
    } catch (err0) {
        console.warn('⚠️ [Seenly Upload]: Tier 0 Cloudflare R2 skipped, trying Supabase Storage...', err0.message);
    }

    // Tier 1: Direct Supabase Storage ('media' bucket)
    try {
        if (supabase) {
            const ext = file.name ? file.name.split('.').pop() : (file.type.startsWith('video/') ? 'mp4' : 'jpg');
            const path = `uploads/${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${ext}`;
            const { data, error } = await supabase.storage
                .from('media')
                .upload(path, file, {
                    cacheControl: '31536000',
                    upsert: false
                });
            if (!error && data?.path) {
                const { data: publicUrlData } = supabase.storage.from('media').getPublicUrl(data.path);
                if (publicUrlData?.publicUrl) {
                    console.log('✅ [Seenly Upload]: Tier 1 Supabase Storage upload succeeded:', publicUrlData.publicUrl);
                    return publicUrlData.publicUrl;
                }
            }
        }
    } catch (err1) {
        console.warn('⚠️ [Seenly Upload]: Tier 1 Supabase Storage failed, trying Go backend...', err1.message);
    }

    // Tier 2: Seenly Go Backend Upload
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
            xhr.timeout = adaptiveTimeoutMs;
            xhr.ontimeout = () => reject(new Error('Go backend upload timed out'));
            xhr.send(formData);
        });

        if (backendUrl) {
            console.log('✅ [Seenly Upload]: Tier 2 Go backend upload succeeded:', backendUrl);
            return backendUrl;
        }
    } catch (err2) {
        console.warn('⚠️ [Seenly Upload]: Tier 2 Go backend upload failed, falling back to Appwrite...', err2.message);
    }

    // Tier 3: Legacy Appwrite Cloud Storage
    try {
        const fileId = ID.unique();
        const appwriteRes = await appwriteStorage.createFile(
            bucketId || 'media',
            fileId,
            file
        );
        if (appwriteRes && appwriteRes.$id) {
            const appwriteFileUrl = `https://nyc.cloud.appwrite.io/v1/storage/buckets/${bucketId || 'media'}/files/${appwriteRes.$id}/view?project=69d60fbe002bae1e32d5`;
            console.log('✅ [Seenly Upload]: Tier 3 Appwrite Cloud upload succeeded:', appwriteFileUrl);
            return appwriteFileUrl;
        }
    } catch (err3) {
        console.warn('⚠️ [Seenly Upload]: All cloud upload tiers failed:', err3.message);
    }

    throw new Error('All upload tiers failed. Please check internet connection and try again.');
};
