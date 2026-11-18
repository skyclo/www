let audio: HTMLAudioElement | null = null
let played: number | null = null

// Plays once per boot. If autoplay is blocked it waits for the first click or key press,
// as long as the splash is still up
export function playChime(boot: number, stillSplash: () => boolean) {
    if (played === boot) return
    played = boot
    try {
        audio ??= new Audio("/sounds/logon.mp3")
        audio.preload = "auto"
        const a = audio
        a.currentTime = 0
        a.play().catch(() => {
            const go = () => {
                window.removeEventListener("pointerdown", go, true)
                window.removeEventListener("keydown", go, true)
                if (!stillSplash()) return
                a.currentTime = 0
                a.play().catch(() => {})
            }
            window.addEventListener("pointerdown", go, true)
            window.addEventListener("keydown", go, true)
        })
    } catch {}
}

// Safari only plays audio later if it was started inside a click or key press, so start it muted here
export function unlockChime() {
    try {
        audio ??= new Audio("/sounds/logon.mp3")
        const a = audio
        a.muted = true
        a.play().then(
            () => {
                a.pause()
                a.currentTime = 0
                a.muted = false
            },
            () => (a.muted = false)
        )
    } catch {}
}
