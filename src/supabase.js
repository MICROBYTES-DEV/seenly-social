/**
 * @project Seenly Social
 * Canonical Database Client (Powered by Cloudflare D1 via `/api/db` + R2 Media Storage)
 */

import { createD1Client } from './services/d1Client.js';

export const supabase = createD1Client();
export const db = supabase;
export const isD1Configured = true;
export const isSupabaseConfigured = true;

export default supabase;
