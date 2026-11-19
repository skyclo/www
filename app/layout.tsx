import type { Metadata } from "next"
import { Archivo_Black, Atkinson_Hyperlegible, VT323 } from "next/font/google"
import { ViewShell } from "@/components/view/ViewShell"
import { getSite, serializeForTerminal, SITE_URL } from "@/lib/content"
import { PREPAINT } from "@/lib/view-mode"
import "./globals.css"

const vt323 = VT323({
    weight: "400",
    subsets: ["latin"],
    variable: "--font-vt323",
})

const archivo = Archivo_Black({
    weight: "400",
    subsets: ["latin"],
    variable: "--font-archivo",
})

const atkinson = Atkinson_Hyperlegible({
    weight: ["400", "700"],
    style: ["normal", "italic"],
    subsets: ["latin"],
    variable: "--font-atkinson",
})

const site = getSite()

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: { template: "%s · skyclo", default: "skyclo" },
    description: site.tagline,
    // No title here so each page's own title is used on share cards
    openGraph: { type: "website", siteName: "skyclo" },
    twitter: { card: "summary_large_image" },
    alternates: { types: { "application/rss+xml": "/rss.xml" } },
}

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        // The pre-paint script sets data-view before React loads
        <html
            lang="en"
            className={`${vt323.variable} ${archivo.variable} ${atkinson.variable}`}
            suppressHydrationWarning>
            <head>
                <script dangerouslySetInnerHTML={{ __html: PREPAINT }} />
            </head>
            <body className="bg-cga-black">
                <ViewShell data={serializeForTerminal()}>{children}</ViewShell>
            </body>
        </html>
    )
}
