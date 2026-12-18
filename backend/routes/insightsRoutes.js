const express = require('express');
const axios = require('axios');
const auth = require('../middleware/authMiddleware');
const router = express.Router();
router.use(auth(['admin']));

router.post('/facebook', async (req, res) => {
  const pageId = String(req.body.pageId || '').trim();
  const accessToken = String(req.body.accessToken || '').trim();
  if (!/^\d{5,30}$/.test(pageId) || !accessToken || accessToken.length > 1000) return res.status(400).json({ error: 'Enter a Facebook Page ID and Page access token.' });
  try {
    const { data } = await axios.get(`https://graph.facebook.com/v22.0/${pageId}`, { params: { fields: 'id,name,fan_count,followers_count,link', access_token: accessToken }, timeout: 12000 });
    res.json({ platform: 'facebook', id: data.id, name: data.name, followers: data.followers_count ?? data.fan_count ?? null, likes: data.fan_count ?? null, link: data.link || `https://www.facebook.com/${pageId}`, fetchedAt: new Date() });
  } catch (e) { res.status(502).json({ error: e.response?.data?.error?.message || 'Facebook data could not be loaded. Check Page access and permissions.' }); }
});
router.post('/youtube', async (req, res) => {
  const channelId = String(req.body.channelId || '').trim();
  const apiKey = String(req.body.apiKey || '').trim();
  if (!/^UC[\w-]{20,30}$/.test(channelId) || !apiKey || apiKey.length > 250) return res.status(400).json({ error: 'Enter a YouTube channel ID and API key.' });
  try {
    const { data } = await axios.get('https://www.googleapis.com/youtube/v3/channels', { params: { part: 'snippet,statistics', id: channelId, key: apiKey }, timeout: 12000 });
    const channel = data.items?.[0];
    if (!channel) return res.status(404).json({ error: 'YouTube channel not found.' });
    res.json({ platform: 'youtube', id: channel.id, name: channel.snippet.title, followers: Number(channel.statistics.subscriberCount || 0), views: Number(channel.statistics.viewCount || 0), posts: Number(channel.statistics.videoCount || 0), link: `https://www.youtube.com/channel/${channel.id}`, fetchedAt: new Date() });
  } catch (e) { res.status(502).json({ error: e.response?.data?.error?.message || 'YouTube data could not be loaded.' }); }
});
router.post('/instagram', async (req, res) => {
  const accountId = String(req.body.accountId || '').trim();
  const accessToken = String(req.body.accessToken || '').trim();
  if (!/^\d{5,30}$/.test(accountId) || !accessToken || accessToken.length > 1000) return res.status(400).json({ error: 'Enter an Instagram professional account ID and Meta access token.' });
  try {
    const { data } = await axios.get(`https://graph.facebook.com/v22.0/${accountId}`, { params: { fields: 'id,username,followers_count,media_count', access_token: accessToken }, timeout: 12000 });
    res.json({ platform: 'instagram', id: data.id, name: data.username, followers: data.followers_count ?? null, posts: data.media_count ?? null, link: `https://www.instagram.com/${data.username}/`, fetchedAt: new Date() });
  } catch (e) { res.status(502).json({ error: e.response?.data?.error?.message || 'Instagram data could not be loaded. Check professional account access.' }); }
});
router.post('/tiktok', async (req, res) => {
  const accessToken = String(req.body.tiktokToken || '').trim();
  if (!accessToken || accessToken.length > 1000) return res.status(400).json({ error: 'Enter a TikTok user access token with user.info.profile and user.info.stats scopes.' });
  try {
    const { data } = await axios.get('https://open.tiktokapis.com/v2/user/info/', { params: { fields: 'display_name,username,follower_count,likes_count,video_count' }, headers: { Authorization: `Bearer ${accessToken}` }, timeout: 12000 });
    if (data.error?.code && data.error.code !== 'ok') return res.status(502).json({ error: data.error.message || 'TikTok rejected the request.' });
    const user = data.data?.user;
    if (!user) return res.status(502).json({ error: 'TikTok did not return account data.' });
    res.json({ platform: 'tiktok', name: user.display_name || user.username || 'TikTok account', followers: user.follower_count ?? null, likes: user.likes_count ?? null, posts: user.video_count ?? null, link: user.username ? `https://www.tiktok.com/@${encodeURIComponent(user.username)}` : null, fetchedAt: new Date() });
  } catch (e) { res.status(502).json({ error: e.response?.data?.error?.message || 'TikTok data could not be loaded. Check token and scopes.' }); }
});
router.post('/performance', async (req, res) => {
  let site;
  try { site = new URL(String(req.body.url || '')); } catch { return res.status(400).json({ error: 'Enter a public HTTPS website URL.' }); }
  if (site.protocol !== 'https:' || !site.hostname.includes('.') || /^(localhost|127\.|10\.|192\.168\.|172\.|169\.254\.)/.test(site.hostname) || site.username || site.password) return res.status(400).json({ error: 'Enter a public HTTPS website URL.' });
  const strategy = req.body.strategy === 'desktop' ? 'desktop' : 'mobile';
  try {
    const params = { url: site.href, strategy, category: ['performance', 'accessibility', 'best-practices', 'seo'] };
    if (req.body.apiKey) params.key = String(req.body.apiKey).trim();
    const { data } = await axios.get('https://www.googleapis.com/pagespeedonline/v5/runPagespeed', { params, paramsSerializer: values => { const query = new URLSearchParams(); Object.entries(values).forEach(([key, value]) => (Array.isArray(value) ? value : [value]).forEach(entry => query.append(key, entry))); return query.toString(); }, timeout: 90000 });
    const result = data.lighthouseResult || {};
    const scores = Object.fromEntries(Object.entries(result.categories || {}).map(([key, value]) => [key, Math.round((value.score || 0) * 100)]));
    const audits = Object.values(result.audits || {}).filter(a => a.details?.type === 'opportunity' && a.numericValue > 0).sort((a, b) => (b.details?.overallSavingsMs || 0) - (a.details?.overallSavingsMs || 0)).slice(0, 8).map(a => ({ title: a.title, description: a.description, savingsMs: Math.round(a.details?.overallSavingsMs || 0) }));
    res.json({ url: site.href, strategy, scores, audits, fetchedAt: new Date(), metrics: { fcp: result.audits?.['first-contentful-paint']?.displayValue, lcp: result.audits?.['largest-contentful-paint']?.displayValue, cls: result.audits?.['cumulative-layout-shift']?.displayValue, tbt: result.audits?.['total-blocking-time']?.displayValue } });
  } catch (e) { res.status(502).json({ error: e.response?.data?.error?.message || 'PageSpeed analysis could not be completed.' }); }
});
router.post('/explain', async (req, res) => {
  if (!process.env.OPENAI_API_KEY) return res.status(503).json({ error: 'Set OPENAI_API_KEY on the server to enable AI explanations.' });
  const context = req.body.context;
  if (!context || typeof context !== 'object' || JSON.stringify(context).length > 5000) return res.status(400).json({ error: 'Provide a small analytics summary.' });
  try {
    const { data } = await axios.post('https://api.openai.com/v1/responses', {
      model: process.env.OPENAI_ANALYSIS_MODEL || 'gpt-6-astra',
      store: false,
      instructions: 'You are a restaurant business analyst. Explain only the supplied aggregate numbers in plain language. Give up to three practical actions. State that forecasts are estimates. Do not invent facts or claim certainty. Keep under 180 words.',
      input: JSON.stringify(context),
      max_output_tokens: 450
    }, { headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, timeout: 30000 });
    const analysis = (data.output || []).flatMap(item => item.content || []).filter(item => item.type === 'output_text').map(item => item.text).join('\n');
    if (!analysis) throw new Error('No analysis was returned.');
    res.json({ analysis });
  } catch (e) { res.status(502).json({ error: e.response?.data?.error?.message || 'AI analysis is unavailable.' }); }
});
module.exports = router;
