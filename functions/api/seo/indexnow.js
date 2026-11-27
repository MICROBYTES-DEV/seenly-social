// Open-source IndexNow submission endpoint to notify Bing, Yandex, Seznam & ChatGPT Search of updated Seenly URLs
export async function onRequestPost(context) {
  const { request } = context;
  try {
    const body = await request.json().catch(() => ({}));
    const rawUrls = Array.isArray(body?.urls) ? body.urls : [body?.url].filter(Boolean);
    const urlList = rawUrls
      .map(u => String(u || '').trim())
      .filter(u => u.startsWith('https://www.seenly.social') || u.startsWith('https://seenly.social'))
      .slice(0, 100);

    if (urlList.length === 0) {
      return Response.json({ success: false, error: 'Provide valid seenly.social URLs.' }, { status: 400 });
    }

    const indexNowRes = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: 'www.seenly.social',
        urlList,
      }),
    }).catch(() => null);

    return Response.json({
      success: true,
      submitted: urlList.length,
      indexNowStatus: indexNowRes?.status || 0,
    });
  } catch (err) {
    return Response.json({ success: false, error: err?.message || 'IndexNow request failed' }, { status: 500 });
  }
}
