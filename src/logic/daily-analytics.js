const PLAYER_ID_KEY = 'wordle-ba-player-id'
const PLAYER_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[4][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function getPlayerId() {
  let playerId = localStorage.getItem(PLAYER_ID_KEY)
  if (playerId && PLAYER_ID_PATTERN.test(playerId)) return playerId

  playerId = crypto.randomUUID()
  localStorage.setItem(PLAYER_ID_KEY, playerId)
  return playerId
}

async function requestDailyStats(options) {
  const response = await fetch('/api/daily-stats', options)
  if (!response.ok) throw new Error(`Daily analytics request failed (${response.status})`)
  return response.json()
}

export async function submitDailyResult(result) {
  return requestDailyStats({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerId: getPlayerId(), result }),
  })
}

