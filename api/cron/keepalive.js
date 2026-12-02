export default async function handler(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    return response.status(405).json({ error: 'Method not allowed' })
  }

  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret || request.headers.authorization !== `Bearer ${cronSecret}`) {
    return response.status(401).json({ error: 'Unauthorized' })
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!supabaseUrl || !publishableKey) {
    console.error('[supabase-keepalive] Missing Supabase URL or publishable key')
    return response.status(500).json({ error: 'Supabase is not configured' })
  }

  try {
    const result = await fetch(`${supabaseUrl.replace(/\/$/, '')}/rest/v1/rpc/cron_keepalive`, {
      method: 'POST',
      headers: {
        apikey: publishableKey,
        authorization: `Bearer ${publishableKey}`,
        'content-type': 'application/json',
      },
      body: '{}',
      signal: AbortSignal.timeout(10_000),
    })

    if (!result.ok) {
      const details = (await result.text()).slice(0, 300)
      console.error(`[supabase-keepalive] Supabase returned ${result.status}: ${details}`)
      return response.status(502).json({ error: 'Supabase keepalive query failed' })
    }

    return response.status(200).json({ ok: true, checkedAt: new Date().toISOString() })
  } catch (error) {
    console.error('[supabase-keepalive] Request failed', error)
    return response.status(502).json({ error: 'Supabase keepalive request failed' })
  }
}
