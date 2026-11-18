// Makes the grain tile. Not using feTurbulence since Firefox only half draws it on big
// screens and you get a bright rectangle jumping around
export function makeNoiseTile(size = 256): string {
    const cv = document.createElement("canvas")
    cv.width = size
    cv.height = size
    const g = cv.getContext("2d")
    if (!g) return ""
    const img = g.createImageData(size, size)
    const d = img.data
    for (let i = 0; i < d.length; i += 4) {
        d[i] = Math.random() * 256
        d[i + 1] = Math.random() * 256
        d[i + 2] = Math.random() * 256
        d[i + 3] = Math.random() * 256
    }
    g.putImageData(img, 0, 0)
    return cv.toDataURL("image/png")
}
