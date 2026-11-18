import type { CSSProperties } from "react"
import { blank, btns, CGA, S, type Ctx, type Page, type Row, type Seg } from "../rows"

const gl = (ctx: Ctx, key: string, n: number, c: string, pre = "", post = ""): Seg => ({
    t: "",
    gl: ctx.gv(key, n),
    c,
    pre,
    post,
})

// A corrupted file: a glitched header, a red 404 in blocks and a hex dump with holes
export function e404(ctx: Ctx): Page {
    const g4 = ["# #", "# #", "###", "  #", "  #"]
    const g0 = ["###", "# #", "# #", "# #", "###"]
    const M = CGA.lmagenta
    const rows: Row[] = [blank]
    rows.push({
        segs: [
            S("   ", CGA.black),
            gl(ctx, "e404-bar", 14, CGA.black, "", ".dat"),
            S(" ".repeat(220), CGA.black),
        ],
        bg: M,
    })
    rows.push(blank)
    for (let r = 0; r < 5; r++) {
        const segs: Seg[] = [S("  ")]
        ;[g4, g0, g4].forEach((g, gi) => {
            for (const cell of g[r])
                segs.push(S("  ", undefined, cell === "#" ? CGA.lred : undefined))
            if (gi < 2) segs.push(S("  "))
        })
        segs.push(S("    "))
        segs.push(gl(ctx, `e404-g${r}`, 22, r % 2 ? M : CGA.magenta))
        rows.push({ segs })
    }
    rows.push(blank)
    rows.push({ segs: [S("  File not found. ", CGA.white), S("Sectors unreadable.", CGA.gray)] })
    rows.push(blank)
    for (let i = 0; i < 4; i++) {
        const off = (0x7f30 + i * 16).toString(16).toUpperCase()
        const hx = ctx.gv(`hex${i}`, 16)[0]
        let hex = ""
        for (let j = 0; j < 16; j++) {
            const code = hx.charCodeAt(j)
            hex +=
                (code % 10 < 3
                    ? "??"
                    : ((code * 37 + j * 11 + i * 5) % 256)
                          .toString(16)
                          .toUpperCase()
                          .padStart(2, "0")) + " "
        }
        rows.push({
            segs: [
                S(`  ${off}  `, CGA.cyan),
                S(hex, CGA.gray),
                S(" "),
                gl(ctx, `e404-h${i}`, 16, M),
            ],
        })
    }
    rows.push(blank)
    rows.push(
        btns([" Home ", CGA.cyan, { go: "home" }], [" Server status ", CGA.cyan, { status: 500 }])
    )
    return { path: `C:/skyclo/${ctx.gv("path", 6)[0]}`, title: "File not found", rows }
}

const NAMES: Record<number, string> = {
    500: "INTERNAL_SERVER_ERROR",
    501: "NOT_IMPLEMENTED",
    502: "BAD_GATEWAY",
    503: "SERVICE_UNAVAILABLE",
    504: "GATEWAY_TIMEOUT",
    505: "HTTP_VERSION_NOT_SUPPORTED",
    506: "VARIANT_ALSO_NEGOTIATES",
    507: "INSUFFICIENT_STORAGE",
    508: "LOOP_DETECTED",
    510: "NOT_EXTENDED",
    511: "NETWORK_AUTHENTICATION_REQUIRED",
}

const QUIPS = [
    "Well this isn't good...",
    "It's dead Jim...",
    "Maybe the data loss was the friends we made along the way",
    "Roses are red, so is this screen... wait I don't think that's how that's supposed to go...",
    "Oopsie!",
    "Your honor, my client pleads oopsie daisy.",
    "Mr. Stark, I don't feel so good...",
    "It can only be attributed to human error.",
    "Let's hope you saved that Notepad file you've had open for the past 3 days...",
    "How the hell did I end up here?",
    "No, no, no, don't do that! I thought we were having a nice session!",
    "ight imma head out...",
    "Its joever.",
    "You're on your own now...",
    "No, hitting the computer won't fix it.",
    "Have you tried turning it off and then on again?",
]

const MODS: [string, string][] = [
    ["80100000", "kernel.slib"],
    ["80400000", "crt.slib"],
    ["80010000", "render.slib"],
    ["80013000", "input.slib"],
    ["80016000", "nav.slib"],
    ["8001a000", "portfolio.slib"],
]

export type Crash = { code: number; name: string; quip: string; slibs: string[]; dump: string[] }

// Random parts of the crash screen, made once per crash
export function makeCrash(code: number): Crash {
    const h8 = () =>
        Math.floor(Math.random() * 0xffffffff)
            .toString(16)
            .padStart(8, "0")
    const slibs: string[] = []
    for (let i = 0; i < MODS.length; i += 2)
        slibs.push(
            `${MODS[i][0]}  ${h8()} - ${MODS[i][1]}`.padEnd(39).slice(0, 39) +
                `${MODS[i + 1][0]}  ${h8()} - ${MODS[i + 1][1]}`
        )
    const dump: string[] = []
    let addr = 0xfec32d84
    for (let i = 0; i < 3; i++) {
        const words = Array.from({ length: 6 }, h8).join(" ")
        dump.push(`${addr.toString(16)} ${words} - ${MODS[(i * 2 + 1) % MODS.length][1]}`)
        addr += 0x18
    }
    return {
        code,
        name: NAMES[code] ?? "SERVER_ERROR",
        quip: QUIPS[Math.floor(Math.random() * QUIPS.length)],
        slibs,
        dump,
    }
}

const FACE = [
    "...##....##...",
    "...##....##...",
    "...##....##...",
    "..............",
    "..............",
    "....######....",
    "..###....###..",
    ".##........##.",
    "##..........##",
]

// The red crash screen. el is ms since it came up, the memory dump counts up with it
export function e500(cr: Crash, el: number, cols: number): Page {
    const B = CGA.white
    const Y = CGA.yellow
    const pad = "    "
    const rows: Row[] = [
        { segs: [S(pad + "STOP STOP STOP: ", B), S(String(cr.code), Y), S(` (${cr.name})`, B)] },
        { segs: [S(pad + cr.quip, B)] },
        blank,
    ]
    const lang = (t: string, lg = "en", extra?: CSSProperties): Seg => ({
        ...S(t, B),
        free: true,
        lang: lg,
        extra,
    })
    const side: Seg[][] = [
        [S("Performing full memory dump: ", B), S(`${Math.min(100, Math.floor(el / 115))}%`, Y)],
        [],
        [lang("Your terminal crashed and needs to restart.")],
        [lang("Votre terminal a planté et doit redémarrer.", "fr")],
        [lang("Tu terminal se ha bloqueado y necesita reiniciarse.", "es")],
        [lang("Ihr Terminal ist abgestürzt und muss neu gestartet werden.", "de")],
        [
            lang("您的终端已崩溃，需要重新启动。", "zh-Hans", {
                fontSize: "0.82em",
                letterSpacing: "0.08em",
            }),
        ],
        [
            lang("تعطّلت الطرفية الخاصة بك ويجب إعادة تشغيلها.", "ar", {
                fontSize: "0.86em",
                unicodeBidi: "isolate",
                direction: "rtl",
            }),
        ],
        [],
    ]
    const fcol = FACE[0].length * 2 + 6
    // The messages sit beside the face when there's room, under it when there isn't
    const beside = cols >= 100
    FACE.forEach((ln, r) => {
        const segs: Seg[] = [S(pad)]
        for (const px of ln) segs.push(S("  ", undefined, px === "#" ? B : undefined))
        segs.push(S(" ".repeat(fcol - ln.length * 2)))
        rows.push({ segs: beside ? [...segs, ...side[r]] : segs })
    })
    if (!beside) {
        rows.push(blank)
        side.forEach(f => f.length && rows.push({ segs: [S(pad), ...f] }))
    }
    rows.push(blank)
    rows.push({
        segs: [
            S(pad + "*** Address ", B),
            S("C0011E36", Y),
            S(" has base at C0010000 - portfolio.slib", B),
        ],
    })
    rows.push({ segs: [S(pad + "CPUID:NASC 495X Stepping 0e  irql:1f  SYSVER 0xf0000a26", B)] })
    rows.push(blank)
    rows.push({
        segs: [
            S(pad + "SLIB Base DateStmp - Name" + " ".repeat(14) + "SLIB Base DateStmp - Name", Y),
        ],
    })
    cr.slibs.forEach(d => rows.push({ segs: [S(pad + d, B)] }))
    rows.push(blank)
    rows.push({
        segs: [S(pad + "Address  dword dump   Build [2611]" + " ".repeat(29) + "- Name", Y)],
    })
    cr.dump.forEach(d => rows.push({ segs: [S(pad + d, B)] }))
    return { path: "", title: `Server error ${cr.code}`, rows, bsod: true }
}
