"use client"

import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type KeyboardEvent,
    type MouseEvent,
    type RefObject,
    type TouchEvent,
    type WheelEvent,
} from "react"
import { useRouter } from "next/navigation"
import { useView } from "@/components/view/ViewShell"
import type { InternalPost, TerminalData } from "@/lib/types"
import { pageToPath, pathToPage } from "@/lib/routes"
import { SEEN_KEY } from "@/lib/view-mode"
import { parseCommand } from "./commands"
import { playChime, unlockChime } from "./fx/chime"
import { gridPoint, hitTest } from "./fx/hit"
import { makeWordmark, type Wordmark } from "./fx/wordmark"
import {
    layoutFKeys,
    MAIN_KEYS,
    MEGA_KEYS,
    MHELP_KEYS,
    NUM_KEYS,
    type KeyAction,
    type MegaAction,
} from "./keys"
import { BOOT_MS, bootRows, POST_MS, SPLASH_MS, WAIT_MS } from "./pages/boot"
import { e500, makeCrash, type Crash } from "./pages/errors"
import { buildPage } from "./pages"
import { megaRows, megaView, type Mega } from "./pages/mega"
import { shutdownRows } from "./pages/shutdown"
import {
    glitch,
    rowText,
    type Action,
    type Ctx,
    type Item,
    type Page,
    type PageId,
    type Row,
} from "./rows"

export type Screen = {
    cols: number
    textH: number
    fpx: number
    coarse: boolean
    reduced: boolean
    // When the power-on started, null while the screen is still off
    powerAt: number | null
}

export type TermRefs = {
    root: RefObject<HTMLDivElement | null>
    txt: RefObject<HTMLDivElement | null>
    input: RefObject<HTMLInputElement | null>
}

// pushed is whether leaving this page added a browser history entry
type Visit = { id: PageId; pushed: boolean }

type State = {
    page: PageId
    stack: Visit[]
    // Index into the selectable rows and items
    sel: number
    // First visible row
    scroll: number
    input: string
    caret: number
    // Right aligned message on the prompt line
    msg: string
    msgErr: boolean
    // When the page was drawn, rows reveal from here. Null on the first page since it waits for the power-on
    wipe: number | null
    // Plays the boot after the power-on, cleared when it gets skipped
    boot: boolean
    // mega cursor, and the column up and down try to keep
    cl: number
    cc: number
    want: number | null
    // mega status line message and when it was set
    note: string
    noteAt: number
    // Log off dialog is up, and which button is picked (0 yes, 1 no)
    confirm: boolean
    confirmSel: number
    // When log off started, and whether the screen has gone dark
    shutAt: number | null
    off: boolean
    // Status code on the crash screen
    code: number
}

const MEGA_ACTS: string[] = ["nexit", "npgup", "npgdn", "nhome", "nend"]
const isMegaAct = (a: KeyAction): a is MegaAction => MEGA_ACTS.includes(a)
const MEGA_MAP: Record<string, MegaAction | "up" | "down" | "left" | "right"> = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    Home: "nhome",
    End: "nend",
    PageUp: "npgup",
    PageDown: "npgdn",
    Escape: "nexit",
}
const MEGA_CTRL: Record<string, MegaAction> = {
    x: "nexit",
    y: "npgup",
    v: "npgdn",
    a: "nhome",
    e: "nend",
}

type Cell = { r: number; c: number }

// Where the mouse pointer is, in cells
export type Pointer = { col: number; row: number; rowTop: number | null; cw: number; ch: number }

export type RowView = {
    row: Row
    // Selectable index of the row itself, or -1
    idx: number
    itemIdx: number[]
    selected: boolean
    visible: boolean
}

// ms per row when a page draws
const REVEAL_MS = 14
// The first page waits for the power-on before it draws
const POWER_ON_MS = 900
// Boot plays again if the terminal hasn't been used for this long
const REBOOT_AFTER_MS = 10 * 60 * 1000

function needBoot(reduced: boolean) {
    // ?boot always plays it, handy for testing
    if (new URLSearchParams(location.search).has("boot")) return true
    if (reduced) return false
    try {
        const last = Number(localStorage.getItem(SEEN_KEY) || 0)
        return !last || Date.now() - last > REBOOT_AFTER_MS
    } catch {
        return true
    }
}

export function useTerminal(
    data: TerminalData,
    initialPage: PageId,
    screen: Screen,
    refs: TermRefs
) {
    const { setMode } = useView()
    const router = useRouter()
    const { cols, textH, fpx, coarse, reduced, powerAt } = screen
    const [st, setSt] = useState<State>(() => ({
        page: initialPage,
        stack: [],
        sel: 0,
        scroll: 0,
        input: "",
        caret: 0,
        msg: "",
        msgErr: false,
        wipe: null,
        boot: needBoot(reduced),
        cl: 0,
        cc: 0,
        want: null,
        note: "",
        noteAt: 0,
        confirm: false,
        confirmSel: 1,
        shutAt: null,
        off: false,
        code: 500,
    }))
    const set = useCallback((p: Partial<State>) => setSt(s => ({ ...s, ...p })), [])

    // Tick `now` at 60fps while something is animating
    const [now, setNow] = useState(() => Date.now())
    const animT = useRef<number>(undefined)
    const animate = useCallback((ms: number) => {
        clearInterval(animT.current)
        const end = Date.now() + ms
        animT.current = window.setInterval(() => {
            setNow(Date.now())
            if (Date.now() > end) clearInterval(animT.current)
        }, 16)
    }, [])
    useEffect(() => () => clearInterval(animT.current), [])

    const [pointer, setPointer] = useState<Pointer | null>(null)
    const [selA, setSelA] = useState<{ a: Cell; b: Cell; key: string } | null>(null)
    const hoff = useRef(0)
    const drag = useRef<(Cell & { x: number; y: number }) | null>(null)
    const dragged = useRef(false)
    const synth = useRef(false)
    const wheelAcc = useRef(0)
    const touch0 = useRef<{ x: number; y: number; t: number } | null>(null)
    const swiped = useRef(0)
    // Last cell the pointer was in so moving inside one cell doesn't do anything
    const lastCell = useRef("")

    const [bootOnLoad] = useState(st.boot)
    useEffect(() => {
        if (powerAt !== null) animate(POWER_ON_MS + (bootOnLoad ? BOOT_MS + WAIT_MS : 0) + 700)
    }, [powerAt, animate, bootOnLoad])

    // Drawn again once Archivo Black has loaded
    const [wordmark, setWordmark] = useState<Wordmark | null>(null)
    useEffect(() => {
        let live = true
        const draw = () => {
            if (live) setWordmark(makeWordmark(data.site.handle))
        }
        draw()
        const family = getComputedStyle(document.documentElement)
            .getPropertyValue("--font-archivo")
            .trim()
        document.fonts?.load(`40px ${family}`).then(draw, () => {})
        return () => {
            live = false
        }
    }, [data.site.handle])

    // Uptime and the server load meter on the home page tick once a second
    const [t0] = useState(() => Date.now())
    const meter = useRef({ base: 30, spike: 0, load: 30 })
    useEffect(() => {
        const m = meter.current
        m.base = 26 + Math.random() * 10
        m.load = m.base
        const id = window.setInterval(() => {
            m.base = Math.max(14, Math.min(48, m.base + (Math.random() - 0.5) * 3))
            if (Math.random() < 0.07) m.spike = 18 + Math.random() * 30
            m.spike *= 0.72
            m.load = Math.max(3, Math.min(97, m.base + m.spike + (Math.random() - 0.5) * 9))
            setNow(Date.now())
        }, 1000)
        return () => clearInterval(id)
    }, [])

    // Glitched names keep the same alternates until the page draws again
    const glc = useRef(new Map<string, string[]>())
    const gv = (key: string, n: number) => {
        const k = `${st.wipe}:${key}`
        let v = glc.current.get(k)
        if (!v) {
            if (glc.current.size > 200) glc.current.clear()
            v = Array.from({ length: 10 }, () => glitch(n))
            glc.current.set(k, v)
        }
        return v
    }
    const ctx: Ctx = { cols, up: Math.floor((now - t0) / 1000), load: meter.current.load, gv }

    const gridRows = Math.max(6, Math.floor(textH / (fpx * 1.15) + 1e-6))
    // reboot powers the screen on again
    const [rebootAt, setRebootAt] = useState<number | null>(null)
    const [boots, setBoots] = useState(0)
    const power = rebootAt ?? powerAt
    const bootStart = power === null ? null : power + POWER_ON_MS
    // When it started booting from disk, after POST and any wait for a key
    const [disk, setDisk] = useState<number | null>(null)
    // Whether the page can play sound yet. Comes in true if they clicked their way here
    const canPlay = useRef(false)
    useEffect(() => {
        canPlay.current = !!navigator.userActivation?.hasBeenActive
    }, [])
    const real = bootStart === null ? 0 : now - bootStart
    const bootEl = real < POST_MS ? real : disk === null ? POST_MS : POST_MS + now - disk
    const inBoot = st.boot && bootEl < BOOT_MS
    const waiting = inBoot && real >= POST_MS && disk === null
    const shutting = st.shutAt !== null
    // Anything that takes over the screen and ignores the usual keys
    const booting = inBoot || shutting
    let page: Page = shutting
        ? { path: "", title: "", rows: shutdownRows(now - (st.shutAt ?? now), data) }
        : inBoot
          ? {
                path: "",
                title: "",
                rows: bootRows(
                    bootEl,
                    data,
                    Math.max(18, gridRows),
                    wordmark,
                    waiting ? real - POST_MS : null
                ),
            }
          : buildPage(st.page, data, ctx)

    // A new crash every time the page is drawn
    const crashRef = useRef<{ wipe: number | null; crash: Crash } | null>(null)
    if (!booting && st.page === "e500") {
        if (crashRef.current?.wipe !== st.wipe)
            crashRef.current = { wipe: st.wipe, crash: makeCrash(st.code) }
        page = e500(crashRef.current.crash, now - (st.wipe ?? now), cols)
    }
    const bsod = !booting && !!page.bsod

    const slug = !booting && st.page.startsWith("post:") ? st.page.slice(5) : null
    const post = data.posts.find((p): p is InternalPost => p.internal && p.slug === slug)
    let mega: Mega | null = null
    if (post) {
        // Everything but the header, the status line and the key bar
        const textRows = Math.max(3, gridRows - 3 - (coarse ? 1 : 0))
        mega = megaView(post, { cl: st.cl, cc: st.cc, top: st.scroll }, textRows)
        const hov = pointer?.row === 1 + mega.cl - mega.top && pointer.col === mega.gw + 1 + mega.cc
        page = { ...page, rows: megaRows(post, mega, cols, hov) }
    }

    const bootDisk = (at: number) => {
        setDisk(at)
        animate(at - Date.now() + BOOT_MS - POST_MS + 700)
    }
    useEffect(() => {
        if (!waiting || bootStart === null) return
        if (canPlay.current) bootDisk(bootStart + POST_MS)
        else if (real >= POST_MS + WAIT_MS) bootDisk(bootStart + POST_MS + WAIT_MS)
    })

    const bootRef = useRef({ inBoot, disk })
    bootRef.current = { inBoot, disk }
    useEffect(() => {
        if (!inBoot || bootStart === null || bootEl < SPLASH_MS || bootEl >= 6500) return
        playChime(bootStart, () => {
            const b = bootRef.current
            const el = b.disk === null ? 0 : POST_MS + Date.now() - b.disk
            return b.inBoot && el >= SPLASH_MS && el < 9000
        })
    }, [inBoot, bootStart, bootEl])

    const skipBoot = () => {
        set({ boot: false, wipe: Date.now(), sel: 0, scroll: 0 })
        animate(800)
    }

    // The first press only unlocks sound so the chime can play, any press after that skips
    const bootKey = () => {
        if (canPlay.current) return skipBoot()
        canPlay.current = true
        unlockChime()
        if (waiting) bootDisk(Date.now())
    }

    // Remembers when the terminal was last used so a quick return skips the boot
    const lastSeen = useRef(0)
    const seen = () => {
        const n = Date.now()
        if (n - lastSeen.current < 5000) return
        lastSeen.current = n
        try {
            localStorage.setItem(SEEN_KEY, String(n))
        } catch {}
    }

    const selectable: (Row | Item)[] = []
    const selRowOf: number[] = []
    const rowIdx: number[] = []
    const itemIdx: number[][] = []
    if (!booting && !bsod)
        page.rows.forEach((r, i) => {
            rowIdx[i] = -1
            itemIdx[i] = []
            if (r.items) {
                r.items.forEach(it => {
                    itemIdx[i].push(selectable.length)
                    selectable.push(it)
                    selRowOf.push(i)
                })
            } else if (r.act) {
                rowIdx[i] = selectable.length
                selectable.push(r)
                selRowOf.push(i)
            }
        })
    const sel = Math.min(st.sel, Math.max(0, selectable.length - 1))

    // Rows above the prompt and the function key bar, which are hidden while booting and on the crash screen
    const visRows = Math.max(4, gridRows - (booting || bsod ? 0 : 2) - (coarse ? 1 : 0))
    const canScroll = !booting && !bsod && !mega && page.rows.length > visRows
    const maxScroll = canScroll ? page.rows.length - visRows : 0
    const scroll = Math.min(Math.max(0, st.scroll), maxScroll)

    const keepVisible = (ns: number) => {
        const ri = selRowOf[ns]
        if (ri === undefined) return scroll
        let sc = scroll
        if (ri < sc) sc = Math.max(0, ri - 1)
        if (ri >= sc + visRows) sc = ri - visRows + 2
        return Math.min(Math.max(0, sc), maxScroll)
    }
    // Moves the highlight, scrolls instead at either end of the list
    const moveSel = (d: number) => {
        const lastVis = scroll + visRows - 1
        const ns = Math.max(0, Math.min(selectable.length - 1, sel + d))
        const ri = selRowOf[ns]
        const near =
            selectable.length > 0 &&
            ns !== sel &&
            ri !== undefined &&
            (d > 0 ? ri <= lastVis + 1 : ri >= scroll - 1)
        if (near) set({ sel: ns, scroll: keepVisible(ns) })
        else if (canScroll) set({ scroll: Math.min(Math.max(0, scroll + d), maxScroll) })
    }
    const scrollBy = (d: number) => set({ scroll: Math.min(Math.max(0, scroll + d), maxScroll) })

    // Rows reveal top to bottom behind a scan beam when a page draws
    const wipe =
        st.wipe ??
        (bootStart === null
            ? Infinity
            : !st.boot
              ? bootStart
              : disk === null
                ? Infinity
                : disk + BOOT_MS - POST_MS)
    const el = now - wipe
    const shown = booting || reduced ? 999 : el < 0 ? 0 : Math.floor(el / REVEAL_MS)
    const beam =
        !booting && !reduced && el >= 0 && el < REVEAL_MS * Math.min(page.rows.length, visRows) + 60
            ? Math.min(Math.min(page.rows.length, visRows), el / REVEAL_MS)
            : null

    const views: RowView[] = page.rows.map((row, i) => ({
        row,
        idx: rowIdx[i],
        itemIdx: itemIdx[i],
        selected: rowIdx[i] === sel && !row.items,
        visible: i - scroll < shown,
    }))
    const visible = canScroll ? views.slice(scroll, scroll + visRows) : views

    // The command line scrolls sideways like readline, < and > mark hidden text
    const inp = st.input
    const caret = Math.max(0, Math.min(inp.length, st.caret))
    const field = Math.max(4, cols - page.path.length - 1)
    const total = inp.length + 1
    const capAt = (o: number) => {
        let c = field - (o > 0 ? 1 : 0)
        if (o + c < total) c -= 1
        return Math.max(1, c)
    }
    let ho = inp ? hoff.current : 0
    if (total <= field) ho = 0
    else {
        const M = Math.min(3, Math.floor(field / 4))
        for (let it = 0; it < 4; it++) {
            const cap = capAt(ho)
            if (caret < ho + (ho > 0 ? M : 0)) ho = Math.max(0, caret - M)
            else if (caret >= ho + cap - (ho + cap < total ? M : 0))
                ho = caret - cap + 1 + (caret + 1 < total ? M : 0)
            ho = Math.max(0, Math.min(ho, total - 1))
            if (ho > 0 && total - ho < capAt(ho)) {
                let o = ho
                while (o > 0 && total - (o - 1) <= capAt(o - 1)) o--
                ho = o
            }
        }
    }
    hoff.current = ho
    const hcap = total <= field ? field : capAt(ho)
    const hvis = (inp + " ").slice(ho, ho + hcap)
    const hci = caret - ho
    const prompt = {
        path: page.path,
        left: ho > 0 ? "<" : "",
        right: ho + hcap < total ? ">" : "",
        before: hvis.slice(0, hci),
        at: hvis[hci] || " ",
        after: hvis.slice(hci + 1),
        msg: st.msg,
        msgErr: st.msgErr,
    }

    const fkeys = layoutFKeys(mega ? MEGA_KEYS : st.page === "mhelp" ? MHELP_KEYS : MAIN_KEYS, cols)
    const inProject = st.page.startsWith("p:")
    const keyLit = (a: KeyAction) => a === st.page || (a === "projects" && inProject)

    const focusInput = () => refs.input.current?.focus({ preventScroll: true })

    const show = (s: State, page: PageId, stack: Visit[]): State => ({
        ...s,
        page,
        stack,
        sel: 0,
        scroll: 0,
        wipe: Date.now(),
        msg: "",
        input: "",
        caret: 0,
        cl: 0,
        cc: 0,
        want: null,
        note: "",
        confirm: false,
    })

    // Browser Back and Forward move the terminal too
    useEffect(() => {
        const onPop = () => {
            const id = pathToPage(location.pathname, location.search)
            setSelA(null)
            setSt(s => {
                if (s.page === id) return s
                // Pages with no URL (help, errors) share the URL of the page under them, so Back
                // skips past them to the last page that pushed one
                let k = s.stack.length - 1
                while (k >= 0 && !s.stack[k].pushed) k--
                if (k >= 0 && s.stack[k].id === id) return show(s, id, s.stack.slice(0, k))
                return show(s, id, [...s.stack, { id: s.page, pushed: true }])
            })
            animate(600)
        }
        window.addEventListener("popstate", onPop)
        return () => window.removeEventListener("popstate", onPop)
    }, [animate])

    const nav = (to: PageId) => {
        if (to === st.page) return set({ sel: 0, msg: "" })
        // router.push so the hidden plain view follows along for when they switch back
        const path = pageToPath(to)
        const pushed = path !== null && path !== location.pathname
        if (pushed) router.push(path, { scroll: false })
        setSelA(null)
        setSt(s => show(s, to, [...s.stack, { id: s.page, pushed }]))
        animate(600)
    }

    const back = () => {
        const top = st.stack[st.stack.length - 1]
        if (!top) return set({ msg: "  Nothing before this page.", msgErr: true })
        // The popstate listener does the rest
        if (top.pushed) return history.back()
        setSelA(null)
        setSt(s => show(s, top.id, s.stack.slice(0, -1)))
        animate(600)
    }

    const want = st.want ?? mega?.cc ?? 0
    const megaSet = (m: Mega, cl: number, cc: number, w?: number) => {
        let t = m.top
        if (cl < t) t = cl
        if (cl >= t + m.textRows) t = cl - m.textRows + 1
        set({ cl, cc, want: w ?? cc, scroll: Math.max(0, Math.min(m.maxTop, t)) })
    }
    const megaAct = (a: MegaAction | "up" | "down" | "left" | "right") => {
        const m = mega
        if (!m) return
        const n = m.lines.length
        const len = (k: number) => m.lines[k].length
        const { cl, cc, top, textRows } = m
        if (a === "up") {
            const k = Math.max(0, cl - 1)
            megaSet(m, k, Math.min(want, len(k)), want)
        } else if (a === "down") {
            if (cl < n - 1) megaSet(m, cl + 1, Math.min(want, len(cl + 1)), want)
            else set({ scroll: m.maxTop })
        } else if (a === "left") {
            if (cc > 0) megaSet(m, cl, cc - 1)
            else if (cl > 0) megaSet(m, cl - 1, len(cl - 1))
        } else if (a === "right") {
            if (cc < len(cl)) megaSet(m, cl, cc + 1)
            else if (cl < n - 1) megaSet(m, cl + 1, 0)
        } else if (a === "nhome") megaSet(m, cl, 0)
        else if (a === "nend") megaSet(m, cl, len(cl))
        else if (a === "npgup") {
            const k = Math.max(0, cl - textRows)
            set({ scroll: Math.max(0, top - textRows), cl: k, cc: Math.min(want, len(k)) })
        } else if (a === "npgdn") {
            const k = Math.min(n - 1, cl + textRows)
            set({ scroll: Math.min(m.maxTop, top + textRows), cl: k, cc: Math.min(want, len(k)) })
        }
        // Opened straight from a link there's nothing to go back to, so it goes to the post list
        else if (st.stack.length) back()
        else nav("blog")
    }
    // Scrolls 3 lines, at either end it moves the cursor instead
    const megaWheel = (m: Mega, d: number) => {
        const t = Math.max(0, Math.min(m.maxTop, m.top + d * 3))
        if (t === m.top) {
            const k = Math.max(0, Math.min(m.lines.length - 1, m.cl + d))
            if (k !== m.cl) megaSet(m, k, Math.min(want, m.lines[k].length), want)
            return
        }
        const k = Math.max(t, Math.min(m.lines.length - 1, t + m.textRows - 1, m.cl))
        set({ scroll: t, cl: k, cc: Math.min(m.cc, m.lines[k].length) })
    }

    const activate = (x: { act?: Action } | undefined) => {
        const a = x?.act
        if (!a) return
        if ("plain" in a) setMode("plain")
        else if ("go" in a) nav(a.go)
        else if ("back" in a) back()
        else if ("status" in a) crash(a.status)
        else if ("deny" in a) set({ msg: "Access denied.  ", msgErr: true })
        else if ("href" in a) set({ msg: "Opening link...  ", msgErr: false })
    }

    const runKey = (a: KeyAction) => {
        if (a === "back") back()
        else if (a === "plain") setMode("plain")
        else if (a === "enter") enter()
        else if (isMegaAct(a)) megaAct(a)
        else if (a === "quit") askLogoff()
        else nav(a)
    }

    const crash = (code: number) => {
        set({ code: code >= 500 && code <= 599 ? code : 500 })
        nav("e500")
        // The memory dump counts to 100% over 11.5s
        animate(12000)
    }
    const leaveCrash = () => (st.stack.length ? back() : nav("home"))
    // The crash screen goes away on its own
    useEffect(() => {
        if (st.page === "e500" && !booting && st.wipe !== null && now - st.wipe > 12500)
            leaveCrash()
    })

    const askLogoff = () => set({ confirm: true, confirmSel: 1, input: "" })
    const shutT = useRef<number>(undefined)
    useEffect(() => () => clearTimeout(shutT.current), [])
    const answer = (yes: boolean) => {
        set({ confirm: false })
        if (!yes || st.shutAt !== null) return
        set({ shutAt: Date.now(), input: "", msg: "" })
        animate(2000)
        clearTimeout(shutT.current)
        shutT.current = window.setTimeout(() => set({ off: true }), 1700)
    }
    // Powers back on and boots to home, the URL goes back to /
    const reboot = () => {
        clearTimeout(shutT.current)
        // Always from a key, click or command, so sound is allowed and the next press skips
        canPlay.current = true
        unlockChime()
        setRebootAt(Date.now())
        setBoots(b => b + 1)
        setDisk(null)
        setSelA(null)
        set({
            // Reduced motion powers straight back on to home
            boot: !reduced || new URLSearchParams(location.search).has("boot"),
            page: "home",
            stack: [],
            sel: 0,
            scroll: 0,
            wipe: null,
            shutAt: null,
            off: false,
            confirm: false,
            input: "",
            caret: 0,
            msg: "",
        })
        if (location.pathname !== "/" || location.search) router.push("/", { scroll: false })
        animate(POWER_ON_MS + BOOT_MS + WAIT_MS + 700)
    }

    const command = (v: string) => {
        const c = parseCommand(v, data)
        if (!c) return
        set({ input: "", caret: 0 })
        if ("nav" in c) nav(c.nav)
        else if ("mode" in c) setMode("plain")
        else if ("back" in c) back()
        else if ("clear" in c) {
            set({ wipe: Date.now(), msg: "" })
            animate(600)
        } else if ("logoff" in c) askLogoff()
        else if ("reboot" in c) reboot()
        else if ("status" in c) crash(c.status)
        else set({ msg: c.error + "  ", msgErr: true })
    }

    const enter = () => {
        const v = st.input.trim()
        if (v) return command(v)
        const it = selectable[sel]
        activate(it)
        // A click follows the <a> itself, Enter has to open it
        if (it?.act && "href" in it.act) location.assign(it.act.href)
    }

    // Text selection in screen cells like a real terminal
    const selKey = `${st.page}:${st.wipe}:${scroll}:${mega?.top}`
    // Selections in mega skip the line numbers
    const gutter = (r: number) => (mega && r >= 1 ? mega.gw + 1 : 0)
    const lineText = (v: RowView | undefined) => {
        if (!v || v.row.bmp) return ""
        if (v.row.items) return "  " + v.row.items.map(it => it.t).join("  ")
        return v.row.segs.map(g => (g.gl ? (g.pre ?? "") + g.gl[0] + (g.post ?? "") : g.t)).join("")
    }
    const spans: { r: number; c0: number; c1: number; t: string }[] = []
    if (selA && selA.key === selKey) {
        let { a, b } = selA
        if (b.r < a.r || (b.r === a.r && b.c < a.c)) [a, b] = [b, a]
        for (let r = Math.max(0, a.r); r <= Math.min(visible.length - 1, b.r); r++) {
            const txt = lineText(visible[r]).replace(/\s+$/, "")
            const c0 = Math.max(gutter(r), r === a.r ? a.c : 0)
            const c1 = Math.min(txt.length - 1, r === b.r ? b.c : txt.length - 1)
            spans.push({ r, c0, c1, t: c1 >= c0 ? txt.slice(c0, c1 + 1) : "" })
        }
    }
    const selText = spans.map(x => x.t).join("\n")
    const selBoxes = spans.filter(x => x.c1 >= x.c0)

    const copySel = () => {
        if (!selText) return
        navigator.clipboard?.writeText(selText).catch(() => {})
        const n = selText.length
        const s = n === 1 ? "" : "s"
        if (mega) set({ note: `[ Copied ${n} character${s} ]`, noteAt: Date.now() })
        else set({ msg: `Copied ${n} character${s}.  `, msgErr: false })
        setTimeout(focusInput, 0)
    }

    const doHit = (e: { clientX: number; clientY: number }) => {
        const root = refs.root.current
        const txt = refs.txt.current
        return root && txt ? hitTest(e.clientX, e.clientY, root, txt, { cols, textH }) : null
    }
    const cellAt = (e: MouseEvent) => {
        const hit = doHit(e)
        if (!hit || hit.col < 0 || hit.row < 0 || hit.row >= visible.length) return null
        return { r: hit.row, c: Math.min(hit.col, cols - 1) }
    }

    const onInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const v = e.target.value
        if (booting || bsod || st.off || st.confirm || st.page === "mhelp")
            return set({ input: "" })
        if (mega) return set({ input: "", note: "[ File is read-only ]", noteAt: Date.now() })
        if (!st.input && NUM_KEYS[v]) {
            set({ input: "" })
            return runKey(NUM_KEYS[v])
        }
        set({ input: v, msg: "", caret: e.target.selectionEnd ?? v.length })
    }

    const onCaret = (e: React.SyntheticEvent<HTMLInputElement>) => {
        const t = e.currentTarget
        if (t.selectionStart == null) return
        const c = t.selectionDirection === "backward" ? t.selectionStart : (t.selectionEnd ?? 0)
        if (c !== st.caret) set({ caret: c })
    }

    const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
        seen()
        const k = e.key
        if (st.off) {
            e.preventDefault()
            return reboot()
        }
        if (shutting) return e.preventDefault()
        if (bsod) {
            e.preventDefault()
            return e.ctrlKey && e.altKey && k === "Delete" ? reboot() : leaveCrash()
        }
        if (inBoot) {
            e.preventDefault()
            return bootKey()
        }
        if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === "c" && selText) {
            e.preventDefault()
            return copySel()
        }
        if (k === "Escape" && selText) {
            e.preventDefault()
            return setSelA(null)
        }
        if (st.confirm) {
            e.preventDefault()
            const lk = k.toLowerCase()
            if (lk === "y") answer(true)
            else if (lk === "n" || k === "Escape") answer(false)
            else if (k === "Enter") answer(st.confirmSel === 0)
            else if (/^(Arrow(Left|Right|Up|Down)|Tab)$/.test(k))
                set({ confirmSel: st.confirmSel === 0 ? 1 : 0 })
            return
        }
        if (st.page === "mhelp") {
            if (k === "Escape" || k === "Enter" || k === "Backspace") {
                e.preventDefault()
                return back()
            }
            if (k !== "Tab") e.preventDefault()
            return
        }
        if (mega) {
            const ck = e.ctrlKey ? k.toLowerCase() : ""
            if (ck === "g") return (e.preventDefault(), nav("mhelp"))
            if (ck === "b") return (e.preventDefault(), nav("blog"))
            const a = MEGA_CTRL[ck] ?? MEGA_MAP[k]
            if (a) return (e.preventDefault(), megaAct(a))
            if (k === "Enter") e.preventDefault()
            return
        }
        // Readline keys (start, end, kill before, kill after)
        if (e.ctrlKey && !e.altKey && !e.metaKey && /^[aeuk]$/i.test(k)) {
            e.preventDefault()
            const input = e.currentTarget
            const v = st.input
            const at = input.selectionStart ?? v.length
            const lk = k.toLowerCase()
            const nv = lk === "u" ? v.slice(at) : lk === "k" ? v.slice(0, at) : v
            const nc = lk === "a" || lk === "u" ? 0 : lk === "e" ? v.length : at
            set({ input: nv, caret: nc })
            setTimeout(() => input.setSelectionRange(nc, nc), 0)
            return
        }
        const handled = () => e.preventDefault()
        if (k === "ArrowDown") return (handled(), moveSel(1))
        if (k === "ArrowUp") return (handled(), moveSel(-1))
        if (k === "PageDown") return (handled(), scrollBy(visRows - 2))
        if (k === "PageUp") return (handled(), scrollBy(-(visRows - 2)))
        if ((k === "Home" || k === "End") && !st.input) {
            handled()
            const top = k === "Home"
            if (selectable.length)
                set({ sel: top ? 0 : selectable.length - 1, scroll: top ? 0 : maxScroll })
            else set({ scroll: top ? 0 : maxScroll })
            return
        }
        if (k === "Escape") return (handled(), back())
        if (k === "Enter") return (handled(), enter())
    }

    const onWheel = (e: WheelEvent) => {
        if (booting || bsod || st.confirm) return
        wheelAcc.current += e.deltaY * (e.deltaMode === 1 ? 30 : 1)
        if (Math.abs(wheelAcc.current) < 40) return
        const d = wheelAcc.current > 0 ? 1 : -1
        wheelAcc.current = 0
        if (mega) megaWheel(mega, d)
        else moveSel(d)
    }

    // Pointer entering the screen grabs keyboard focus so typing just works
    const onEnter = () => {
        if (!coarse && document.activeElement !== refs.input.current) focusInput()
    }

    // Clicks get un-warped and replayed on whatever is underneath
    const onClick = (e: MouseEvent) => {
        if (synth.current) return
        if (dragged.current) {
            dragged.current = false
            return focusInput()
        }
        seen()
        if (!coarse) focusInput()
        if (st.off) return reboot()
        if (shutting) return
        if (bsod) return leaveCrash()
        if (inBoot) return bootKey()
        if (Date.now() - swiped.current < 400) return
        const hit = doHit(e)
        const onPrompt = hit?.el?.closest("[data-prompt]")
        if (!coarse || onPrompt) focusInput()
        const target = hit?.el?.closest<HTMLElement>("button, a")
        // Only the dialog's buttons work while it's up
        if (st.confirm && !target?.closest("[role=dialog]")) return
        if (!target && mega && hit && hit.row >= 1 && hit.row <= mega.textRows) {
            const li = mega.top + hit.row - 1
            if (li < mega.lines.length)
                megaSet(
                    mega,
                    li,
                    Math.max(0, Math.min(mega.lines[li].length, hit.col - mega.gw - 1))
                )
            return
        }
        if (!target) return
        e.preventDefault()
        synth.current = true
        try {
            target.click()
        } finally {
            synth.current = false
        }
        if (!coarse) focusInput()
    }

    const onDown = (e: MouseEvent) => {
        if (e.button !== 0 || coarse || booting || bsod || st.confirm) return
        const cell = cellAt(e)
        drag.current = null
        dragged.current = false
        if (!cell) return setSelA(null)
        // Double click selects a word, triple click selects the line
        if (e.detail >= 2) {
            const txt = lineText(visible[cell.r]).replace(/\s+$/, "")
            const word = (ch: string | undefined) => !!ch && /\S/.test(ch)
            let a = gutter(cell.r)
            let b = txt.length - 1
            if (e.detail === 2) {
                if (cell.c < a || !word(txt[cell.c])) return
                a = b = cell.c
                while (a > gutter(cell.r) && word(txt[a - 1])) a--
                while (b < txt.length - 1 && word(txt[b + 1])) b++
            }
            if (b < a) return
            e.preventDefault()
            dragged.current = true
            return setSelA({ a: { r: cell.r, c: a }, b: { r: cell.r, c: b }, key: selKey })
        }
        drag.current = { ...cell, x: e.clientX, y: e.clientY }
        setSelA(null)
    }

    const onUp = () => {
        drag.current = null
    }

    const onMove = (e: MouseEvent) => {
        seen()
        if (booting) return setPointer(null)
        const d = drag.current
        if (d && e.buttons & 1) {
            const cell = cellAt(e)
            const far = Math.hypot(e.clientX - d.x, e.clientY - d.y) >= 10
            if (
                cell &&
                (dragged.current || (far && (cell.r !== d.r || Math.abs(cell.c - d.c) >= 2)))
            ) {
                e.preventDefault()
                dragged.current = true
                setSelA(s =>
                    s && s.key === selKey && s.b.r === cell.r && s.b.c === cell.c
                        ? s
                        : { a: { r: d.r, c: d.c }, b: cell, key: selKey }
                )
            }
        } else if (d) drag.current = null

        const root = refs.root.current
        const txt = refs.txt.current
        if (!root || !txt) return
        const g = gridPoint(e.clientX, e.clientY, root, txt, { cols, textH })
        const key = `${g.col}:${g.row}:${selKey}`
        if (key === lastCell.current) return
        lastCell.current = key

        const hit = doHit(e)
        if (!hit) return
        const maxR = Math.max(1, Math.round(textH / hit.ch))
        if (hit.col < 0 || hit.row < 0 || hit.col >= cols || hit.row >= maxR)
            return setPointer(null)
        // Only redraw when the pointer lands in a different cell
        const next = { col: hit.col, row: hit.row, rowTop: hit.rowTop, cw: hit.cw, ch: hit.ch }
        setPointer(p =>
            p &&
            p.col === next.col &&
            p.row === next.row &&
            p.rowTop === next.rowTop &&
            p.cw === next.cw &&
            p.ch === next.ch
                ? p
                : next
        )
        // Hovering a row selects it
        const ri = hit.el?.closest("[data-ri]")
        if (ri) {
            const v = Number(ri.getAttribute("data-ri"))
            if (v >= 0 && v !== sel) set({ sel: v })
        }
    }

    const onLeave = () => {
        lastCell.current = ""
        setPointer(null)
    }

    const onTouchStart = (e: TouchEvent) => {
        const t = e.touches[0]
        if (t) touch0.current = { x: t.clientX, y: t.clientY, t: Date.now() }
    }

    // Swipe right goes back, vertical swipes scroll
    const onTouchEnd = (e: TouchEvent) => {
        const t = e.changedTouches[0]
        const t0 = touch0.current
        touch0.current = null
        if (!t || !t0) return
        const dx = t.clientX - t0.x
        const dy = t.clientY - t0.y
        if (booting || bsod || st.confirm) return
        if (dx > 70 && Math.abs(dy) < 50 && Date.now() - t0.t < 600) {
            swiped.current = Date.now()
            return back()
        }
        if (Math.abs(dy) > 40 && Math.abs(dx) < 60 && canScroll) {
            swiped.current = Date.now()
            scrollBy(Math.round(-dy / (fpx * 1.15)))
        }
    }

    // What the live region reads out: the page when it changes, then each selection or mega line
    const ann = useRef({ key: "", sel: -1, cl: -1, last: "" })
    const a = ann.current
    let announce = a.last
    if (st.off) announce = "Logged off. Press any key to start again."
    else if (shutting) announce = "Logging off."
    else if (waiting) announce = "Press any key to boot from disk."
    else if (inBoot) announce = "Starting up. Press any key to skip."
    else if (st.confirm) announce = "Log off? Press Y for yes or N for no."
    else if (bsod)
        announce = `${page.title}. Your terminal crashed and needs to restart. Press any key to go back.`
    else {
        const key = `${st.page}:${st.wipe}`
        if (mega) {
            if (a.key !== key) {
                a.key = key
                a.cl = mega.cl
                announce = `${page.title}. ${mega.lines.length} lines, read-only. Arrow keys move the cursor, Escape exits. Line 1: ${mega.lines[0]}`
            } else if (a.cl !== mega.cl) {
                a.cl = mega.cl
                announce = `Line ${mega.cl + 1}: ${mega.lines[mega.cl] || "blank"}`
            }
            if (st.note && now - st.noteAt < 3500) announce = st.note.replace(/[[\]]/g, "").trim()
        } else {
            const labelOf = (x: Row | Item | undefined) =>
                !x ? "" : "t" in x ? x.t.replace(/->|<-/g, "").trim() : x.label || rowText(x)
            if (a.key !== key) {
                a.key = key
                a.sel = sel
                const body = page.rows
                    .filter(r => !r.bg && !r.bmp && !r.items && !r.act)
                    // The load meter reads as its percentage, not a row of bars
                    .map(r => rowText(r).replace(/\[\|*\s*(\d+%)\]/, "$1"))
                    .filter(Boolean)
                    .join(". ")
                announce =
                    `${page.title}. ${body.slice(0, 600)}` +
                    (selectable.length
                        ? `. ${selectable.length} items. Selected: ${labelOf(selectable[sel])}. Use the arrow keys and Enter.`
                        : "")
            } else if (a.sel !== sel && selectable.length) {
                a.sel = sel
                announce = `${labelOf(selectable[sel])}, ${sel + 1} of ${selectable.length}`
            }
        }
        if (st.msg) announce = st.msg.trim()
    }
    a.last = announce

    return {
        page,
        rows: visible,
        announce,
        sel,
        canScroll,
        scrollbar: canScroll
            ? { top: (scroll / page.rows.length) * 100, height: (visRows / page.rows.length) * 100 }
            : null,
        beam,
        // False while the first page waits for the power-on, the prompt and keys stay dark
        lit: reduced || el >= 0,
        booting,
        waiting,
        off: st.off,
        shutting,
        bsod,
        // Bumped on every reboot so the power-on animations play again
        boots,
        confirm: st.confirm
            ? {
                  sel: st.confirmSel,
                  top: Math.max(1, Math.floor((gridRows - 6) / 2)),
                  left: Math.max(0, Math.floor((cols - 44) / 2)),
              }
            : null,
        answer,
        // Changes on every cursor move so the blink restarts lit
        phase: mega ? mega.cl * 7 + mega.cc : 0,
        mega: mega && {
            note:
                st.note && now - st.noteAt < 3500
                    ? st.note
                    : now >= wipe && now - wipe < 3200
                      ? `[ Read ${mega.lines.length} lines ]`
                      : "",
            pos: `Ln ${mega.cl + 1}/${mega.lines.length}  Col ${mega.cc + 1} `,
        },
        prompt,
        input: st.input,
        fkeys,
        keyLit,
        pointer,
        selBoxes,
        activate,
        runKey,
        focusInput,
        handlers: { onInput, onCaret, onKey },
        screenHandlers: {
            onMouseEnter: onEnter,
            onClick,
            onMouseDown: onDown,
            onMouseUp: onUp,
            onMouseMove: onMove,
            onMouseLeave: onLeave,
            onWheel,
            onTouchStart,
            onTouchEnd,
        },
    }
}
