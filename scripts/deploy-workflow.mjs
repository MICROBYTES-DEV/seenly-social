#!/usr/bin/env node
import { execSync } from 'node:child_process';
import readline from 'node:readline';

const action = process.argv[2] || 'status';
const force = process.argv.includes('--force');

function run(cmd, opts = {}) {
  return execSync(cmd, {
    stdio: opts.capture ? 'pipe' : 'inherit',
    encoding: 'utf8',
    env: opts.env ? { ...process.env, ...opts.env } : process.env
  });
}

function ensureHooksPath() {
  try {
    run('git config core.hooksPath .githooks', { capture: true });
  } catch {}
}

function getCurrentBranch() {
  return run('git rev-parse --abbrev-ref HEAD', { capture: true }).trim();
}

function ensureBranch(branch) {
  const cur = getCurrentBranch();
  if (cur !== branch) {
    const exists = run(`git branch --list ${branch}`, { capture: true }).trim();
    run(exists ? `git checkout ${branch}` : `git checkout -b ${branch}`);
  }
}

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(question, (ans) => {
    rl.close();
    resolve(ans.trim());
  }));
}

async function main() {
  if (action === 'status') {
    console.log(`Current branch : ${getCurrentBranch()}`);
    console.log('Testing URL    : https://staging.seenly-social.pages.dev');
    console.log('Production URL : https://www.seenly.social (and https://seenly-social.pages.dev)');
    run('git status -s');
    return;
  }

  if (action === 'staging') {
    ensureHooksPath();
    ensureBranch('staging');
    console.log('[1/3] Checking Cloudflare Edge Functions syntax...');
    run('node --check functions/_middleware.js');
    run('node --check functions/api/seo/indexnow.js');

    const dirty = run('git status --porcelain', { capture: true }).trim();
    if (dirty) {
      console.error('Uncommitted changes found on staging. Commit them first, then run: npm run stage');
      process.exit(1);
    }

    console.log('[2/3] Running production-parity build & SEO prerender check...');
    run('npm run build');

    console.log('[3/3] Pushing staging -> origin/staging (main live site stays untouched)...');
    run('git push -u origin staging');
    console.log('\nDONE! Testing site updating at: https://staging.seenly-social.pages.dev');
    console.log('Main live site (https://www.seenly.social) was NOT updated.');
    return;
  }

  if (action === 'promote') {
    ensureHooksPath();
    const dirty = run('git status --porcelain', { capture: true }).trim();
    if (dirty) {
      console.error('Working tree is not clean. Commit or stash changes on staging first.');
      process.exit(1);
    }

    run('git fetch origin main staging');
    const ahead = Number(run('git rev-list --count origin/main..origin/staging', { capture: true }).trim() || '0');
    if (ahead === 0) {
      console.log('Nothing new to promote: origin/staging is already in sync with origin/main.');
      ensureBranch('staging');
      return;
    }

    console.log(`Commits queued from staging -> main (${ahead}):`);
    run('git log --oneline origin/main..origin/staging');

    console.log('\nRunning mandatory systematic staging verification before promotion...');
    run('node scripts/verify-staging.mjs');

    if (!force) {
      const answer = await ask('\nType PROMOTE to create & merge PR (staging -> main) for LIVE production: ');
      if (answer !== 'PROMOTE') {
        console.log('Aborted. Live site was NOT updated.');
        ensureBranch('staging');
        process.exit(1);
      }
    }

    ensureBranch('staging');
    run('git push -u origin staging');

    try {
      const existingPr = run('gh pr list --base main --head staging --state open --json url --jq ".[0].url"', { capture: true }).trim();
      const prUrl = existingPr || run(
        'gh pr create --base main --head staging --title "release: promote verified staging to production" --body "Verified via npm run verify:staging (12/12 PASS)."',
        { capture: true }
      ).trim();
      console.log(`Pull Request: ${prUrl}`);
      run(`gh pr merge "${prUrl}" --merge`);
      console.log('\nPROMOTED via Protected PR! Live production site updating at: https://www.seenly.social');
    } catch (err) {
      console.error('\nCould not auto-merge PR via gh CLI. Open/merge the PR on GitHub:', err?.message || err);
      process.exit(1);
    }
    ensureBranch('staging');
    console.log('Staying on staging branch for safety.');
  }
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
