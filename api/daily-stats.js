import { neon } from '@neondatabase/serverless'

const PLAYER_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[4][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function getUtcDate() {
  return new Date().toISOString().slice(0, 10)
}

function getDistribution(rows) {
  const distribution = Array(6).fill(0)
  let lost = 0

  rows.forEach(({ result, count }) => {
    if (result === 0) lost = count
    else distribution[result - 1] = count
  })

  return {
    distribution,
    lost,
    total: distribution.reduce((sum, count) => sum + count, lost),
  }
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')

  if (!['GET', 'POST'].includes(request.method)) {
    response.setHeader('Allow', 'GET, POST')
    return response.status(405).json({ error: 'Method not allowed' })
  }

  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL is not configured for daily analytics')
    return response.status(503).json({ error: 'Daily analytics is not configured' })
  }

  try {
    const sql = neon(process.env.DATABASE_URL)
    const date = getUtcDate()

    if (request.method === 'POST') {
      const { playerId, result } = request.body ?? {}
      if (!PLAYER_ID_PATTERN.test(playerId ?? '') || !Number.isInteger(result) || result < 0 || result > 6) {
        return response.status(400).json({ error: 'Invalid daily result' })
      }

      await sql`
        INSERT INTO daily_results (puzzle_date, player_id, result)
        VALUES (${date}, ${playerId}, ${result})
        ON CONFLICT (puzzle_date, player_id) DO NOTHING
      `
    }

    const rows = await sql`
      SELECT result, COUNT(*)::int AS count
      FROM daily_results
      WHERE puzzle_date = ${date}
      GROUP BY result
    `

    return response.status(200).json({ date, ...getDistribution(rows) })
  } catch (error) {
    console.error('Daily analytics request failed', error)
    return response.status(500).json({ error: 'Unable to load daily analytics' })
  }
}
