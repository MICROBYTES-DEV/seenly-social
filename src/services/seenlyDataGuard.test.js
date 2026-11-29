import { describe, it, expect } from 'vitest';
import {
  isFakeOrSyntheticId,
  isFakeOrSyntheticHandle,
  isBannedDisplayName,
  assertCanonicalUserId,
  CanonicalHandleSchema,
  PersistentMediaUrlSchema,
  normalizeRenderAuthor,
} from './seenlyDataGuard';

describe('Seenly Lifetime Canonical Data Guard', () => {
  it('blocks every synthetic, fake, anonymous, and reserved user ID', () => {
    const badIds = [
      '',
      ' ',
      'seenly',
      'anonymous',
      'anon_ckr9ozle',
      'anon_2baua6c7',
      'custom_7cncly',
      'custom_mbrgrx',
      'dev_u8ffvq',
      'usr_1785076451596',
      'creator_abc123',
      'guest',
      'test_author',
      'demo_user',
      'temp_123456',
      'abc',
      'bad id spaces',
    ];
    for (const id of badIds) {
      expect(isFakeOrSyntheticId(id)).toBe(true);
      expect(() => assertCanonicalUserId(id)).toThrow();
    }
  });

  it('accepts all valid Seenly & Firebase canonical user IDs', () => {
    const validIds = [
      '69d663c300013ae31bb4',
      'k42r5gy2tmhnsy9udlx9',
      'ApLuEe0IHceHYx4muPmOgvAAdd42',
      'gU3cizs786as2fu5oR54Jxe4Gja2',
      '01kypr4nws3pxtzk6sgn4t83a9',
      'superadmin_preetam_vidrohi',
      'nws0l1eqy099oszhar',
    ];
    for (const id of validIds) {
      expect(isFakeOrSyntheticId(id)).toBe(false);
      expect(assertCanonicalUserId(id)).toBe(id);
    }
  });

  it('blocks fake creator display names', () => {
    expect(isBannedDisplayName('Seenly Creator')).toBe(true);
    expect(isBannedDisplayName('Scholarly Creator')).toBe(true);
    expect(isBannedDisplayName('Anonymous')).toBe(true);
    expect(isBannedDisplayName('Loading...')).toBe(true);
    expect(isBannedDisplayName('Preetam Yadav')).toBe(false);
  });

  it('rejects reserved or synthetic handles cleanly', () => {
    expect(CanonicalHandleSchema.safeParse('@anon-ckr9ozle').success).toBe(false);
    expect(CanonicalHandleSchema.safeParse('custom_abc').success).toBe(false);
    expect(CanonicalHandleSchema.safeParse('anonymous').success).toBe(false);
    expect(CanonicalHandleSchema.safeParse('@seenly').success).toBe(true);
    expect(CanonicalHandleSchema.safeParse('preetam638863').success).toBe(true);
    expect(CanonicalHandleSchema.safeParse('devansh_yadav').success).toBe(true);
    expect(isFakeOrSyntheticHandle('seenly')).toBe(false);
    expect(isFakeOrSyntheticHandle('anon_123')).toBe(true);
  });

  it('rejects ephemeral blob URLs and unsafe URIs', () => {
    expect(PersistentMediaUrlSchema.safeParse('blob:https://seenly.social/1234').success).toBe(false);
    expect(PersistentMediaUrlSchema.safeParse('javascript:alert(1)').success).toBe(false);
    expect(
      PersistentMediaUrlSchema.safeParse('https://pub-f318f227f2464969905ca4cee570d998.r2.dev/a.mp4').success
    ).toBe(true);
  });

  it('normalizes legacy alias IDs & scrubs fake display names cleanly', () => {
    const res = normalizeRenderAuthor({
      author_id: 'zhacat7eusvwqumvid7n',
      author_name: 'Seenly Creator',
      author_handle: '@seenly',
    });
    expect(res.authorId).toBe('69d663c300013ae31bb4');
    expect(res.name).toBe('seenly');
    expect(res.username).toBe('seenly');
  });
});
