import type { TerminalData } from "@/lib/types"
import type { Wordmark } from "../fx/wordmark"
import { CGA, S, type Row } from "../rows"

export const BOOT_MS = 9400
// POST is done here. If the page can't play sound yet it waits for a key before booting from disk
export const POST_MS = 2600
// Boots silently if nobody presses anything
export const WAIT_MS = 8000
// The splash (wordmark and chime) starts here
export const SPLASH_MS = 5300

const W = CGA.gray
const B = CGA.white
const G = CGA.lgreen
const blank: Row = { segs: [S("")] }
const ok = (t: string): Row => ({ segs: [S("[", W), S("  OK  ", G), S("] ", W), S(t, W)] })

function bios(el: number, data: TerminalData, wait: number | null): Row[] {
    const { site } = data
    const rows: Row[] = [
        { segs: [S("SkyBIOS v2.60", B)] },
        { segs: [S(`Copyright (C) ${site.year} ${site.handle}`, W)] },
        blank,
    ]
    if (el > 250)
        rows.push({ segs: [S("Main Processor  : ", W), S("x86-64 CPU @ 3.60GHz, 8 cores", B)] })
    if (el > 450) {
        const kb = Math.min(16777216, Math.floor((el - 450) * 14000))
        rows.push({
            segs: [S("Memory Testing  : ", W), S(`${kb}K`, B), S(kb >= 16777216 ? " OK" : "", G)],
        })
    }
    rows.push(blank)
    if (el > 1750)
        rows.push({ segs: [S("Detecting Primary Master ... ", W), S("PORTFOLIO SSD 512GB", B)] })
    if (el > 2000) rows.push({ segs: [S("Detecting Primary Slave  ... ", W), S("None", B)] })
    if (el > 2200)
        rows.push({ segs: [S("Detecting USB devices    ... ", W), S("Keyboard, Mouse", B)] })
    if (wait !== null) {
        rows.push(blank)
        const dots = ".".repeat(Math.min(8, Math.floor(wait / 1000) + 1))
        rows.push({ segs: [S("Press any key to boot from disk" + dots, B)] })
    }
    while (rows.length < 22) rows.push(blank)
    if (wait === null) rows.push({ segs: [S("Press ", W), S("DEL", B), S(" to enter SETUP", W)] })
    return rows
}

function kernel(el: number, data: TerminalData): Row[] {
    const { site, posts } = data
    const k: [string, string][] = [
        ["[    0.000000] ", `skyOS ${site.version} kernel (${site.handle})`],
        ["[    0.000000] ", "skyboot: root=C: console=crt0 quiet"],
        ["[    0.004211] ", "mem: 16384 MiB usable"],
        ["[    0.012877] ", "cpu: 8 cores online"],
        ["[    0.031502] ", "mem: 16244812K/16777216K free"],
        ["[    0.104998] ", "bus: 14 devices found"],
        ["[    0.212341] ", "power: tables loaded"],
        ["[    0.388120] ", "usb0: port 1 connected"],
        ["[    0.401876] ", "input: keyboard on usb0.1"],
        ["[    0.402335] ", "input: mouse on usb0.2"],
        ["[    0.712009] ", "disk0: mounted as C: (read-write)"],
        ["[    0.900113] ", "init: starting services"],
    ]
    const n = site.projects.length
    const p = posts.length
    const units = [
        "Started fsjournal.svc",
        `Started homefs.svc (C:/${site.handle})`,
        "Started netmgr.svc",
        "Started sshd.svc",
        "Started httpd.svc",
        `Started projects.svc (${n} project${n === 1 ? "" : "s"})`,
        `Started blog.svc (${p} post${p === 1 ? "" : "s"})`,
        "Started about.svc",
        "Started resume.svc",
        "Started crtterm.svc",
        "Started session.svc",
    ]
    const all = [
        ...k.map(([ts, t]): Row => ({ segs: [S(ts, CGA.green), S(t, W)] })),
        ...units.map(ok),
    ]
    return all.slice(0, Math.min(all.length, Math.floor((el - POST_MS) / 105) + 1)).slice(-24)
}

function splash(el: number, data: TerminalData, totalRows: number, wm: Wordmark | null): Row[] {
    const { site } = data
    const rows: Row[] = []
    for (let i = 0; i < Math.max(2, Math.floor(totalRows * 0.16)); i++) rows.push(blank)
    if (wm)
        rows.push({
            segs: [],
            center: true,
            bmp: {
                w: wm.w,
                h: wm.h,
                rows: 6,
                px: wm.runs.map(q => ({ x: q.x, y: q.y, w: q.w + 0.04, c: CGA.white })),
            },
        })
    else rows.push({ segs: [S(site.handle, B)], center: true })
    for (let i = 0; i < Math.max(2, Math.floor(totalRows * 0.14)); i++) rows.push(blank)
    rows.push({ segs: [S(`Version ${site.version}`, B)], center: true })
    rows.push(blank)

    // Progress bar: a 7 cell block sweeping across 30 cells every 1.4s
    const N = 30
    const BW = 7
    const span = N + BW
    const pos = Math.floor((((el - SPLASH_MS) / 1400) * span) % span) - BW
    const a0 = Math.max(0, pos)
    const a1 = Math.min(N, pos + BW)
    rows.push({
        segs: [
            S(" ".repeat(a0), undefined, "#1C1C1C"),
            S(" ".repeat(Math.max(0, a1 - a0)), undefined, W),
            S(" ".repeat(N - Math.max(a0, a1)), undefined, "#1C1C1C"),
        ],
        center: true,
    })
    const used = rows.length + (wm ? 5 : 0)
    for (let i = used; i < totalRows - 1; i++) rows.push(blank)
    rows.push({
        segs: [S(`Copyright (c) ${site.handle}, ${site.year}.  All Rights Reserved.`, B)],
        center: true,
    })
    return rows
}

// BIOS, then kernel log, then the splash. el is ms into the boot not counting the wait,
// wait is ms spent waiting for a key or null when not waiting
export function bootRows(
    el: number,
    data: TerminalData,
    totalRows: number,
    wm: Wordmark | null,
    wait: number | null
): Row[] {
    if (el < POST_MS || wait !== null) return bios(el, data, wait)
    if (el < SPLASH_MS) return kernel(el, data)
    return splash(el, data, totalRows, wm)
}
