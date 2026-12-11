const $ = id => document.getElementById(id)

async function send(msg) {
  const [tab] = await chrome.tabs.query({active: true, currentWindow: true})
  try {
    return await chrome.tabs.sendMessage(tab.id, msg)
  } catch {
    return null
  }
}

function show(s) {
  if (!s) return ($('status').textContent = 'No video found on this page.')
  if (s.room) $('room').value = s.room
  $('status').textContent = s.room
    ? `In room "${s.room}" · ${s.peers ? s.peers + ' friend(s) connected ✅' : 'waiting for friends…'}`
    : 'Not in a room.'
}

$('join').onclick = async () => {
  const room = $('room').value.trim()
  if (room) show(await send({cmd: 'join', room}))
}
$('leave').onclick = async () => show(await send({cmd: 'leave'}))

send({cmd: 'status'}).then(show)
setInterval(() => send({cmd: 'status'}).then(show), 1000)
