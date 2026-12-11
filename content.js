// Watch Together: syncs play/pause/seek of the page's <video> with one friend.
let room = null, roomName = null, sendMsg = null, joinedAt = 0
let ignoreUntil = 0 // ignore our own video events right after applying a remote one

const video = () => {
  const vids = [...document.querySelectorAll('video')]
  return vids.find(v => v.duration > 0) || vids[0] || null
}

const state = v => ({paused: v.paused, t: v.currentTime})

async function apply({paused, t}) {
  const v = video()
  if (!v) return
  ignoreUntil = Date.now() + 1000
  if (Math.abs(v.currentTime - t) > 1) v.currentTime = t
  if (paused && !v.paused) v.pause()
  if (!paused && v.paused) await v.play().catch(() => {})
}

function onLocal(e) {
  if (!sendMsg || !(e.target instanceof HTMLVideoElement)) return
  if (Date.now() < ignoreUntil) return
  sendMsg({type: 'sync', ...state(e.target)})
}
for (const ev of ['play', 'pause', 'seeked']) document.addEventListener(ev, onLocal, true)

async function join(name) {
  await leave()
  const {joinRoom} = await import(chrome.runtime.getURL('trystero.mjs'))
  roomName = name
  joinedAt = Date.now()
  room = joinRoom({appId: 'watch-together-ext', password: name, identity: 'none', maxUsers: 8}, name)
  const action = room.makeAction('sync')
  sendMsg = data => action.send(data)
  action.onMessage(msg => {
    if (msg.type === 'sync') apply(msg)
    // Whoever joined the room later jumps to the earlier person's position.
    if (msg.type === 'hello' && msg.joinedAt < joinedAt) apply(msg)
  })
  room.onUserJoin(() => {
    const v = video()
    if (v) sendMsg({type: 'hello', joinedAt, ...state(v)})
  })
}

async function leave() {
  if (room) await room.leave()
  room = roomName = sendMsg = null
}

const status = () => ({room: roomName, peers: room ? Object.keys(room.getPeers()).length : 0})

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (!video()) return false // let the frame that has the video answer
  if (msg.cmd === 'join') join(msg.room).then(() => reply(status()))
  else if (msg.cmd === 'leave') leave().then(() => reply(status()))
  else reply(status())
  return true
})
