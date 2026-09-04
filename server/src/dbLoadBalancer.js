/**
 * @file dbLoadBalancer.js
 * @description Intelligent Dual-Database Load Balancer & Real-Time Sync Engine
 * Orchestrates traffic between Supabase and Appwrite Cloud with automatic failover,
 * latency-based read balancing, dual-write replication, and periodic data synchronization.
 */

import { supabase } from './supabaseClient.js';
import { databases, APPWRITE_DB_ID, Query } from './appwrite.js';

class DatabaseLoadBalancer {
  constructor() {
    this.nodes = {
      supabase: {
        name: 'supabase',
        type: 'PostgreSQL / REST',
        healthy: true,
        latencyMs: 0,
        consecutiveErrors: 0,
        reads: 0,
        writes: 0,
        lastHealthCheck: null,
        lastError: null,
      },
      appwrite: {
        name: 'appwrite',
        type: 'Appwrite Cloud Databases',
        healthy: Boolean(process.env.APPWRITE_API_KEY),
        latencyMs: 0,
        consecutiveErrors: 0,
        reads: 0,
        writes: 0,
        lastHealthCheck: null,
        lastError: null,
      }
    };

    // Configuration
    this.strategy = process.env.DB_LOAD_BALANCER_STRATEGY || 'least-latency'; // 'least-latency' | 'round-robin'
    this.roundRobinCounter = 0;
    this.syncQueue = [];
    this.errorLogs = [];
    this.lastMirrorStats = null;
    this.syncStats = {
      lastSyncAt: null,
      syncedDocuments: 0,
      syncErrors: 0,
      inFlightSync: false,
      status: 'idle'
    };

    // Start background health monitor & sync worker
    this.startHealthMonitor();
    this.startBackgroundSyncWorker();
  }

  /**
   * Log real-time database errors for admin panel diagnostics
   */
  logError(type, node, message, details = null) {
    const errorEntry = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toISOString(),
      type, // 'read' | 'write' | 'delete' | 'probe' | 'sync'
      node, // 'supabase' | 'appwrite' | 'sync_worker'
      message: String(message || 'Unknown database exception'),
      details: details ? (typeof details === 'object' ? JSON.stringify(details).slice(0, 300) : String(details)) : null
    };
    if (this.errorLogs.length >= 30) this.errorLogs.shift();
    this.errorLogs.push(errorEntry);
  }

  /**
   * Health Check & Latency Prober for all database nodes
   */
  async checkHealth() {
    const now = new Date().toISOString();

    // 1. Probe Supabase
    try {
      const start = Date.now();
      const { error } = await supabase
        .from('collections')
        .select('id')
        .limit(1);
      
      const duration = Date.now() - start;
      if (error) throw error;

      this.nodes.supabase.healthy = true;
      this.nodes.supabase.latencyMs = duration;
      this.nodes.supabase.consecutiveErrors = 0;
      this.nodes.supabase.lastHealthCheck = now;
      this.nodes.supabase.lastError = null;
    } catch (err) {
      this.nodes.supabase.healthy = false;
      this.nodes.supabase.consecutiveErrors++;
      this.nodes.supabase.lastHealthCheck = now;
      this.nodes.supabase.lastError = err.message || 'Probe failed';
      console.warn(`[LoadBalancer] Supabase health probe failed: ${err.message}`);
    }

    // 2. Probe Appwrite
    if (process.env.APPWRITE_API_KEY) {
      try {
        const start = Date.now();
        await databases.listCollections(APPWRITE_DB_ID, [Query.limit(1)]);
        const duration = Date.now() - start;

        this.nodes.appwrite.healthy = true;
        this.nodes.appwrite.latencyMs = duration;
        this.nodes.appwrite.consecutiveErrors = 0;
        this.nodes.appwrite.lastHealthCheck = now;
        this.nodes.appwrite.lastError = null;
      } catch (err) {
        this.nodes.appwrite.healthy = false;
        this.nodes.appwrite.consecutiveErrors++;
        this.nodes.appwrite.lastHealthCheck = now;
        this.nodes.appwrite.lastError = err.message || 'Probe failed';
        console.warn(`[LoadBalancer] Appwrite health probe failed: ${err.message}`);
      }
    } else {
      this.nodes.appwrite.healthy = false;
      this.nodes.appwrite.lastError = 'APPWRITE_API_KEY not configured';
      this.nodes.appwrite.lastHealthCheck = now;
    }
  }

  /**
   * Selects the optimal database node for read operations
   */
  selectReadNode() {
    const isSupabaseOk = this.nodes.supabase.healthy;
    const isAppwriteOk = this.nodes.appwrite.healthy;

    // If only one is healthy, route to the healthy one
    if (isSupabaseOk && !isAppwriteOk) return 'supabase';
    if (!isSupabaseOk && isAppwriteOk) return 'appwrite';
    if (!isSupabaseOk && !isAppwriteOk) return 'supabase'; // Fallback attempt

    // Both are healthy: apply load balancing strategy
    if (this.strategy === 'round-robin') {
      this.roundRobinCounter++;
      return this.roundRobinCounter % 2 === 0 ? 'supabase' : 'appwrite';
    }

    // Default: least-latency
    return this.nodes.supabase.latencyMs <= this.nodes.appwrite.latencyMs
      ? 'supabase'
      : 'appwrite';
  }

  /**
   * Load-Balanced Read Dispatcher
   */
  async readDocs(collectionName) {
    const target = this.selectReadNode();
    const fallback = target === 'supabase' ? 'appwrite' : 'supabase';

    try {
      if (target === 'appwrite' && this.nodes.appwrite.healthy) {
        const docs = await this.readFromAppwrite(collectionName);
        this.nodes.appwrite.reads++;
        if (docs && docs.length > 0) return docs;
        // If Appwrite was empty, check Supabase
        return await this.readFromSupabase(collectionName);
      }

      // Default to Supabase
      const docs = await this.readFromSupabase(collectionName);
      this.nodes.supabase.reads++;
      return docs;
    } catch (primaryErr) {
      console.warn(`[LoadBalancer] Read failed on ${target}, initiating immediate failover to ${fallback}: ${primaryErr.message}`);
      
      // Automatic Instant Failover
      try {
        if (fallback === 'appwrite' && this.nodes.appwrite.healthy) {
          const docs = await this.readFromAppwrite(collectionName);
          this.nodes.appwrite.reads++;
          return docs;
        } else {
          const docs = await this.readFromSupabase(collectionName);
          this.nodes.supabase.reads++;
          return docs;
        }
      } catch (fallbackErr) {
        console.error(`[LoadBalancer] Critical: Dual database read failover failed: ${fallbackErr.message}`);
        return [];
      }
    }
  }

  /**
   * Read raw documents from Supabase collections table
   */
  async readFromSupabase(collectionName) {
    const { data, error } = await supabase
      .from('collections')
      .select('document')
      .eq('collection_name', collectionName);

    if (error) throw error;
    return data ? data.map(row => row.document) : [];
  }

  /**
   * Read documents from Appwrite
   */
  async readFromAppwrite(collectionName) {
    try {
      const colId = collectionName.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
      const res = await databases.listDocuments(APPWRITE_DB_ID, colId, [
        Query.limit(100)
      ]);
      return res.documents || [];
    } catch (err) {
      // If collection doesn't exist directly, return null to allow fallback
      return null;
    }
  }

  /**
   * Dual-Write Dispatcher (Replication to both Supabase & Appwrite)
   */
  async writeDoc(id, collectionName, document) {
    const now = new Date().toISOString();
    const docWithId = {
      ...document,
      id: id,
      _id: id,
      $id: id,
      updated_at: now
    };

    // 1. Write to Supabase (Primary)
    const supabasePromise = supabase
      .from('collections')
      .upsert({
        id: id,
        collection_name: collectionName,
        document: docWithId,
        updated_at: now
      })
      .then(() => {
        this.nodes.supabase.writes++;
        return { provider: 'supabase', success: true };
      })
      .catch((err) => {
        console.error(`[LoadBalancer] Supabase write failed for ${collectionName}/${id}:`, err.message);
        this.enqueueSync({ action: 'upsert', id, collectionName, document: docWithId, target: 'supabase' });
        return { provider: 'supabase', success: false, error: err };
      });

    // 2. Replicate to Appwrite (Secondary / Dual-Master)
    const appwritePromise = (async () => {
      if (!this.nodes.appwrite.healthy && !process.env.APPWRITE_API_KEY) {
        return { provider: 'appwrite', skipped: true };
      }
      try {
        const colId = collectionName.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
        
        // Sanitize document fields for Appwrite schema
        const payload = { ...docWithId };
        delete payload._id;
        delete payload.id;

        try {
          await databases.updateDocument(APPWRITE_DB_ID, colId, id, payload);
        } catch (updateErr) {
          if (updateErr.code === 404) {
            await databases.createDocument(APPWRITE_DB_ID, colId, id, payload);
          } else {
            throw updateErr;
          }
        }
        this.nodes.appwrite.writes++;
        return { provider: 'appwrite', success: true };
      } catch (err) {
        // Enqueue background sync without failing client write
        this.enqueueSync({ action: 'upsert', id, collectionName, document: docWithId, target: 'appwrite' });
        return { provider: 'appwrite', success: false, error: err.message };
      }
    })();

    // Run both writes concurrently
    const [sbResult, awResult] = await Promise.allSettled([supabasePromise, appwritePromise]);

    // Ensure at least one database accepted the write
    const anySuccess = (sbResult.status === 'fulfilled' && sbResult.value?.success) ||
                       (awResult.status === 'fulfilled' && awResult.value?.success);

    if (!anySuccess && sbResult.status === 'fulfilled' && sbResult.value?.error) {
      throw sbResult.value.error;
    }

    return docWithId;
  }

  /**
   * Dual-Delete Dispatcher
   */
  async deleteDoc(id, collectionName) {
    // 1. Delete from Supabase
    const sbPromise = supabase
      .from('collections')
      .delete()
      .eq('id', id)
      .then(() => ({ provider: 'supabase', success: true }))
      .catch((err) => {
        console.error(`[LoadBalancer] Supabase delete error for ${id}:`, err.message);
        this.enqueueSync({ action: 'delete', id, collectionName, target: 'supabase' });
        return { provider: 'supabase', success: false, error: err };
      });

    // 2. Delete from Appwrite
    const awPromise = (async () => {
      if (!this.nodes.appwrite.healthy && !process.env.APPWRITE_API_KEY) return { provider: 'appwrite', skipped: true };
      try {
        const colId = collectionName.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
        await databases.deleteDocument(APPWRITE_DB_ID, colId, id);
        return { provider: 'appwrite', success: true };
      } catch (err) {
        if (err.code !== 404) {
          this.enqueueSync({ action: 'delete', id, collectionName, target: 'appwrite' });
        }
        return { provider: 'appwrite', success: false };
      }
    })();

    await Promise.allSettled([sbPromise, awPromise]);
    return true;
  }

  /**
   * Add failed mutation to retry queue
   */
  enqueueSync(item) {
    if (this.syncQueue.length > 500) this.syncQueue.shift(); // Bound memory
    this.syncQueue.push({ ...item, timestamp: Date.now(), retries: 0 });
  }

  /**
   * Two-Way Background Database Synchronization Worker
   */
  async syncDatabases() {
    if (this.syncStats.inFlightSync) {
      return { inFlight: true, message: 'Sync already in progress' };
    }
    const startTime = Date.now();
    this.syncStats.inFlightSync = true;
    this.syncStats.status = 'syncing';
    console.log('[LoadBalancer] 🔄 Starting 2-Way Supabase <-> Appwrite Database Sync...');

    const syncErrors = [];
    let processedQueueCount = 0;
    let reconciledCount = 0;

    try {
      // 1. Process queued retry mutations
      while (this.syncQueue.length > 0) {
        const item = this.syncQueue.shift();
        try {
          if (item.action === 'upsert') {
            if (item.target === 'supabase') {
              await supabase.from('collections').upsert({
                id: item.id,
                collection_name: item.collectionName,
                document: item.document,
                updated_at: new Date().toISOString()
              });
            } else if (item.target === 'appwrite' && process.env.APPWRITE_API_KEY) {
              const colId = item.collectionName.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
              const payload = { ...item.document };
              delete payload._id; delete payload.id;
              try {
                await databases.updateDocument(APPWRITE_DB_ID, colId, item.id, payload);
              } catch (e) {
                if (e.code === 404) await databases.createDocument(APPWRITE_DB_ID, colId, item.id, payload);
                else throw e;
              }
            }
          } else if (item.action === 'delete') {
            if (item.target === 'supabase') {
              await supabase.from('collections').delete().eq('id', item.id);
            } else if (item.target === 'appwrite' && process.env.APPWRITE_API_KEY) {
              const colId = item.collectionName.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
              await databases.deleteDocument(APPWRITE_DB_ID, colId, item.id);
            }
          }
          this.syncStats.syncedDocuments++;
          processedQueueCount++;
        } catch (queueErr) {
          this.logError('sync', item.target, queueErr.message, { item });
          syncErrors.push(`Queue error (${item.target}/${item.id}): ${queueErr.message}`);
          if (item.retries < 3) {
            item.retries++;
            this.syncQueue.push(item);
          } else {
            this.syncStats.syncErrors++;
          }
        }
      }

      // 2. Active collections sync check
      const coreCollections = ['reels', 'news', 'profiles', 'admins', 'settings', 'comments', 'pyq'];
      for (const col of coreCollections) {
        try {
          // Fetch from Supabase
          const { data: sbDocs, error: sbErr } = await supabase
            .from('collections')
            .select('id, document')
            .eq('collection_name', col)
            .limit(100);

          if (sbErr) {
            this.logError('sync', 'supabase', sbErr.message, { collection: col });
            syncErrors.push(`Supabase fetch error for ${col}: ${sbErr.message}`);
            continue;
          }

          if (sbDocs && sbDocs.length > 0 && process.env.APPWRITE_API_KEY) {
            const colId = col.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
            for (const row of sbDocs) {
              try {
                const payload = { ...row.document };
                delete payload._id; delete payload.id;
                await databases.updateDocument(APPWRITE_DB_ID, colId, row.id, payload).catch(async (e) => {
                  if (e.code === 404) await databases.createDocument(APPWRITE_DB_ID, colId, row.id, payload);
                });
                this.syncStats.syncedDocuments++;
                reconciledCount++;
              } catch (e) {
                // Track individual schema warning if needed
              }
            }
          }
        } catch (colSyncErr) {
          this.logError('sync', 'appwrite', colSyncErr.message, { collection: col });
          syncErrors.push(`Collection sync error for ${col}: ${colSyncErr.message}`);
        }
      }

      this.syncStats.lastSyncAt = new Date().toISOString();
      this.syncStats.status = 'synchronized';
      
      // Update mirror stats snapshot
      await this.refreshMirrorStats();

      const durationMs = Date.now() - startTime;
      console.log(`[LoadBalancer] ✅ Sync completed in ${durationMs}ms! Total synced: ${this.syncStats.syncedDocuments}`);

      return {
        success: syncErrors.length === 0,
        durationMs,
        timestamp: this.syncStats.lastSyncAt,
        processedQueueCount,
        reconciledCount,
        totalSyncedDocuments: this.syncStats.syncedDocuments,
        errors: syncErrors,
        mirrorStats: this.lastMirrorStats
      };
    } catch (err) {
      this.logError('sync', 'sync_worker', err.message);
      console.error('[LoadBalancer] Database sync error:', err.message);
      this.syncStats.status = 'error';
      this.syncStats.syncErrors++;
      syncErrors.push(`Fatal sync error: ${err.message}`);
      return {
        success: false,
        durationMs: Date.now() - startTime,
        timestamp: new Date().toISOString(),
        error: err.message,
        errors: syncErrors
      };
    } finally {
      this.syncStats.inFlightSync = false;
    }
  }

  /**
   * Compare collection counts between Supabase and Appwrite
   */
  async refreshMirrorStats() {
    const collections = ['news', 'reels', 'settings', 'admins', 'comments', 'profiles'];
    const mirror = {};

    for (const col of collections) {
      let sbCount = 0;
      let awCount = 0;
      let error = null;

      try {
        const { count, error: sbErr } = await supabase
          .from('collections')
          .select('id', { count: 'exact', head: true })
          .eq('collection_name', col);
        if (!sbErr && count !== null) sbCount = count;
        else if (sbErr) error = `Supabase: ${sbErr.message}`;
      } catch (e) {
        error = `Supabase: ${e.message}`;
      }

      if (process.env.APPWRITE_API_KEY) {
        try {
          const colId = col.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
          const awRes = await databases.listDocuments(APPWRITE_DB_ID, colId, [Query.limit(1)]);
          awCount = awRes.total || 0;
        } catch (e) {
          if (!error) error = `Appwrite: ${e.message}`;
        }
      }

      const diff = Math.abs(sbCount - awCount);
      mirror[col] = {
        name: col,
        supabaseCount: sbCount,
        appwriteCount: awCount,
        synced: diff === 0,
        difference: diff,
        status: diff === 0 ? 'SYNCED' : 'DESYNCED',
        error
      };
    }

    this.lastMirrorStats = mirror;
    return mirror;
  }

  /**
   * Health monitor loop (every 30 seconds)
   */
  startHealthMonitor() {
    setTimeout(() => {
      this.checkHealth();
      this.refreshMirrorStats().catch(() => {});
    }, 3000);
    setInterval(() => {
      this.checkHealth();
      this.refreshMirrorStats().catch(() => {});
    }, 30000);
  }

  /**
   * Background reconciliation loop (every 5 minutes)
   */
  startBackgroundSyncWorker() {
    setTimeout(() => this.syncDatabases(), 15000);
    setInterval(() => this.syncDatabases(), 5 * 60 * 1000);
  }

  /**
   * Export real-time cluster status & metrics
   */
  getStatus() {
    const isSupabaseHealthy = this.nodes.supabase.healthy;
    const isAppwriteHealthy = this.nodes.appwrite.healthy;

    let clusterHealth = 'optimal';
    if (!isSupabaseHealthy && !isAppwriteHealthy) {
      clusterHealth = 'critical';
    } else if (!isSupabaseHealthy || !isAppwriteHealthy) {
      clusterHealth = 'degraded_failover_active';
    }

    return {
      clusterHealth,
      strategy: this.strategy,
      optimalReadTarget: this.selectReadNode(),
      nodes: {
        supabase: { ...this.nodes.supabase },
        appwrite: { ...this.nodes.appwrite }
      },
      sync: {
        status: this.syncStats.status,
        lastSyncAt: this.syncStats.lastSyncAt,
        queuedMutations: this.syncQueue.length,
        totalSyncedDocs: this.syncStats.syncedDocuments,
        syncErrors: this.syncStats.syncErrors,
        inFlight: this.syncStats.inFlightSync
      },
      collectionsMirror: this.lastMirrorStats,
      recentErrors: this.errorLogs.slice(-10),
      timestamp: new Date().toISOString()
    };
  }
}

export const dbLoadBalancer = new DatabaseLoadBalancer();
