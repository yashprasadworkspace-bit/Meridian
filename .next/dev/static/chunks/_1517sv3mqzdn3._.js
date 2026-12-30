(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,"[project]/app/watch/page.tsx [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "default",
    ()=>WatchTogetherPage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$hooks$2f$useWatchSync$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/hooks/useWatchSync.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$WatchInvitePopup$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/WatchInvitePopup.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$WatchPlatformBar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/WatchPlatformBar.tsx [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
function extractYouTubeId(input) {
    const trimmed = input.trim();
    if (!trimmed) return null;
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    try {
        const url = new URL(trimmed);
        const host = url.hostname.replace(/^www\./, "");
        if (host === "youtu.be") return url.pathname.slice(1).split("/")[0] || null;
        if (host.includes("youtube.com")) {
            if (url.pathname === "/watch") return url.searchParams.get("v");
            if (url.pathname.startsWith("/embed/")) return url.pathname.split("/embed/")[1]?.split("/")[0] || null;
            if (url.pathname.startsWith("/shorts/")) return url.pathname.split("/shorts/")[1]?.split("/")[0] || null;
            if (url.pathname.startsWith("/live/")) return url.pathname.split("/live/")[1]?.split("/")[0] || null;
        }
    } catch  {
        return null;
    }
    return null;
}
function WatchTogetherPage() {
    _s();
    const [roomId, setRoomId] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])("meridian-room-1");
    const [userName, setUserName] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])("Yash");
    const [userId] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])({
        "WatchTogetherPage.useState": ()=>`user-${Math.random().toString(36).slice(2, 8)}`
    }["WatchTogetherPage.useState"]);
    const [urlInput, setUrlInput] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])("https://www.youtube.com/watch?v=M7lc1UVf-VE");
    const [videoId, setVideoId] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])("M7lc1UVf-VE");
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [countdown, setCountdown] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const { lastEvent, incomingInvite, sendSync, sendInvite, respondInvite } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$hooks$2f$useWatchSync$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useWatchSync"])(roomId, userId, userName);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "WatchTogetherPage.useEffect": ()=>{
            if (!lastEvent?.startAt) return;
            const timer = setInterval({
                "WatchTogetherPage.useEffect.timer": ()=>{
                    const remaining = Math.ceil((lastEvent.startAt - Date.now()) / 1000);
                    if (remaining > 0) {
                        setCountdown(remaining);
                    } else {
                        setCountdown(0);
                        clearInterval(timer);
                        setTimeout({
                            "WatchTogetherPage.useEffect.timer": ()=>setCountdown(null)
                        }["WatchTogetherPage.useEffect.timer"], 1500);
                    }
                }
            }["WatchTogetherPage.useEffect.timer"], 100);
            return ({
                "WatchTogetherPage.useEffect": ()=>clearInterval(timer)
            })["WatchTogetherPage.useEffect"];
        }
    }["WatchTogetherPage.useEffect"], [
        lastEvent
    ]);
    const handleLoadYouTube = ()=>{
        const id = extractYouTubeId(urlInput);
        if (!id) {
            setError("Paste a valid YouTube link (watch, youtu.be, or shorts).");
            return;
        }
        setError(null);
        setVideoId(id);
        sendInvite("youtube", "YouTube Watch Session", urlInput);
    };
    const handleAcceptInvite = (invite)=>{
        respondInvite(invite.inviteId, true);
        if (invite.platform === "youtube") {
            const id = extractYouTubeId(invite.url);
            if (id) {
                setUrlInput(invite.url);
                setVideoId(id);
            }
        } else {
            window.open(invite.url, "_blank", "noopener,noreferrer");
        }
    };
    const handleStartCountdown = ()=>{
        const startAt = Date.now() + 3000;
        sendSync("play", 0, "netflix", startAt);
        const timer = setInterval(()=>{
            const remaining = Math.ceil((startAt - Date.now()) / 1000);
            if (remaining > 0) setCountdown(remaining);
            else {
                setCountdown(0);
                clearInterval(timer);
                setTimeout(()=>setCountdown(null), 1500);
            }
        }, 100);
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: "min-h-screen bg-[#1B1E23] text-[#F2F0EC] p-4 sm:p-6 flex flex-col items-center",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$WatchInvitePopup$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["WatchInvitePopup"], {
                invite: incomingInvite,
                isDark: true,
                onAccept: handleAcceptInvite,
                onDecline: (invite)=>respondInvite(invite.inviteId, false)
            }, void 0, false, {
                fileName: "[project]/app/watch/page.tsx",
                lineNumber: 99,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "w-full max-w-3xl flex flex-col gap-5",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex flex-wrap items-center justify-between gap-3",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                                        className: "text-xl font-semibold tracking-tight",
                                        children: "Meridian Watch Together"
                                    }, void 0, false, {
                                        fileName: "[project]/app/watch/page.tsx",
                                        lineNumber: 109,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "text-xs text-[#B6B0A4]",
                                        children: "In-app YouTube sync · OTT app redirect + 3-2-1 countdown"
                                    }, void 0, false, {
                                        fileName: "[project]/app/watch/page.tsx",
                                        lineNumber: 110,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/watch/page.tsx",
                                lineNumber: 108,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "flex items-center gap-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        value: userName,
                                        onChange: (e)=>setUserName(e.target.value),
                                        placeholder: "Your name",
                                        className: "w-28 rounded-full px-3 py-1.5 text-xs bg-[#2B343B] border border-white/10 outline-none"
                                    }, void 0, false, {
                                        fileName: "[project]/app/watch/page.tsx",
                                        lineNumber: 116,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        value: roomId,
                                        onChange: (e)=>setRoomId(e.target.value),
                                        placeholder: "Room ID",
                                        className: "w-36 rounded-full px-3 py-1.5 text-xs bg-[#2B343B] border border-white/10 outline-none"
                                    }, void 0, false, {
                                        fileName: "[project]/app/watch/page.tsx",
                                        lineNumber: 122,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/watch/page.tsx",
                                lineNumber: 115,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/watch/page.tsx",
                        lineNumber: 107,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$WatchPlatformBar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["WatchPlatformBar"], {
                        isDark: true,
                        urlInput: urlInput,
                        onSelectYouTube: handleLoadYouTube,
                        onLaunchOtt: (platform, targetUrl, title)=>{
                            sendInvite(platform, title, targetUrl);
                        }
                    }, void 0, false, {
                        fileName: "[project]/app/watch/page.tsx",
                        lineNumber: 131,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex flex-col sm:flex-row gap-2",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                type: "url",
                                value: urlInput,
                                onChange: (e)=>setUrlInput(e.target.value),
                                placeholder: "Paste YouTube, Netflix, Prime, or Hotstar link...",
                                className: "flex-1 rounded-full px-4 py-2.5 text-sm bg-[#2B343B] border border-white/10 outline-none"
                            }, void 0, false, {
                                fileName: "[project]/app/watch/page.tsx",
                                lineNumber: 141,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                onClick: handleStartCountdown,
                                className: "shrink-0 rounded-full px-5 py-2.5 text-sm font-medium bg-[#B6B0A4] text-[#1B1E23] hover:opacity-90 transition",
                                children: "3-2-1 Sync Start"
                            }, void 0, false, {
                                fileName: "[project]/app/watch/page.tsx",
                                lineNumber: 148,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/watch/page.tsx",
                        lineNumber: 140,
                        columnNumber: 9
                    }, this),
                    error && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "text-xs text-rose-400 px-2",
                        children: error
                    }, void 0, false, {
                        fileName: "[project]/app/watch/page.tsx",
                        lineNumber: 156,
                        columnNumber: 19
                    }, this),
                    countdown !== null && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "rounded-2xl py-4 text-center bg-[#2B343B] border border-white/15",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "text-3xl font-bold tracking-widest",
                            children: countdown === 0 ? "PLAY NOW!" : countdown
                        }, void 0, false, {
                            fileName: "[project]/app/watch/page.tsx",
                            lineNumber: 160,
                            columnNumber: 13
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/app/watch/page.tsx",
                        lineNumber: 159,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "relative w-full aspect-video rounded-2xl overflow-hidden bg-black border border-white/10",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("iframe", {
                            src: `https://www.youtube-nocookie.com/embed/${videoId}?enablejsapi=1&rel=0&modestbranding=1&playsinline=1`,
                            title: "Watch Together Player",
                            className: "w-full h-full border-0",
                            allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
                            allowFullScreen: true
                        }, videoId, false, {
                            fileName: "[project]/app/watch/page.tsx",
                            lineNumber: 167,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/app/watch/page.tsx",
                        lineNumber: 166,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/watch/page.tsx",
                lineNumber: 106,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/watch/page.tsx",
        lineNumber: 98,
        columnNumber: 5
    }, this);
}
_s(WatchTogetherPage, "m9ugmn/j1b1QmKBK0rp4q5Janag=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$hooks$2f$useWatchSync$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useWatchSync"]
    ];
});
_c = WatchTogetherPage;
var _c;
__turbopack_context__.k.register(_c, "WatchTogetherPage");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/components/WatchInvitePopup.tsx [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "WatchInvitePopup",
    ()=>WatchInvitePopup
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
"use client";
;
function WatchInvitePopup({ invite, isDark, onAccept, onDecline }) {
    if (!invite) return null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: `rounded-3xl p-4 shadow-2xl border backdrop-blur-xl flex flex-col gap-3 ${isDark ? "bg-[#2B343B]/95 border-white/15 text-[#F2F0EC]" : "bg-white/95 border-[#161E2F]/10 text-[#161E2F]"}`,
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex flex-col",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "text-xs uppercase tracking-wider opacity-70",
                            children: [
                                "Watch Together · ",
                                invite.platform
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/WatchInvitePopup.tsx",
                            lineNumber: 28,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "text-sm font-semibold mt-0.5",
                            children: [
                                invite.fromName,
                                " invited you to watch “",
                                invite.title,
                                "”"
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/WatchInvitePopup.tsx",
                            lineNumber: 31,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/WatchInvitePopup.tsx",
                    lineNumber: 27,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex items-center gap-2",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            onClick: ()=>onAccept(invite),
                            className: `flex-1 rounded-full py-2 text-sm font-medium transition ${isDark ? "bg-[#B6B0A4] text-[#1B1E23] hover:opacity-90" : "bg-[#161E2F] text-white hover:opacity-90"}`,
                            children: "Accept"
                        }, void 0, false, {
                            fileName: "[project]/components/WatchInvitePopup.tsx",
                            lineNumber: 37,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            onClick: ()=>onDecline(invite),
                            className: `flex-1 rounded-full py-2 text-sm font-medium border transition ${isDark ? "border-white/15 text-[#F2F0EC] hover:bg-white/10" : "border-[#161E2F]/15 text-[#161E2F] hover:bg-black/5"}`,
                            children: "Decline"
                        }, void 0, false, {
                            fileName: "[project]/components/WatchInvitePopup.tsx",
                            lineNumber: 47,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/WatchInvitePopup.tsx",
                    lineNumber: 36,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/WatchInvitePopup.tsx",
            lineNumber: 20,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/WatchInvitePopup.tsx",
        lineNumber: 19,
        columnNumber: 5
    }, this);
}
_c = WatchInvitePopup;
var _c;
__turbopack_context__.k.register(_c, "WatchInvitePopup");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/components/WatchPlatformBar.tsx [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "WatchPlatformBar",
    ()=>WatchPlatformBar
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
"use client";
;
const PLATFORMS = [
    {
        id: "youtube",
        name: "YouTube",
        badge: "In-App Sync",
        homeUrl: "https://www.youtube.com"
    },
    {
        id: "netflix",
        name: "Netflix",
        badge: "App Redirect",
        homeUrl: "https://www.netflix.com"
    },
    {
        id: "prime",
        name: "Prime Video",
        badge: "App Redirect",
        homeUrl: "https://www.primevideo.com"
    },
    {
        id: "hotstar",
        name: "Hotstar",
        badge: "App Redirect",
        homeUrl: "https://www.hotstar.com"
    }
];
function WatchPlatformBar({ isDark, urlInput, onSelectYouTube, onLaunchOtt }) {
    const handleClick = (p)=>{
        if (p.id === "youtube") {
            onSelectYouTube();
            return;
        }
        const targetUrl = urlInput.trim() || p.homeUrl;
        onLaunchOtt(p.id, targetUrl, `${p.name} Watch Session`);
        window.open(targetUrl, "_blank", "noopener,noreferrer");
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "grid grid-cols-2 sm:grid-cols-4 gap-2 w-full",
        children: PLATFORMS.map((p)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                onClick: ()=>handleClick(p),
                className: `flex flex-col items-start rounded-2xl p-3 border text-left transition active:scale-95 ${isDark ? "bg-[#2B343B]/90 border-white/10 text-[#F2F0EC] hover:bg-[#525E66]/60" : "bg-white/85 border-[#161E2F]/10 text-[#161E2F] hover:bg-white"}`,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "text-sm font-semibold",
                        children: p.name
                    }, void 0, false, {
                        fileName: "[project]/components/WatchPlatformBar.tsx",
                        lineNumber: 51,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: `text-[11px] mt-0.5 ${isDark ? "text-[#B6B0A4]" : "text-[#384358]"}`,
                        children: p.badge
                    }, void 0, false, {
                        fileName: "[project]/components/WatchPlatformBar.tsx",
                        lineNumber: 52,
                        columnNumber: 11
                    }, this)
                ]
            }, p.id, true, {
                fileName: "[project]/components/WatchPlatformBar.tsx",
                lineNumber: 42,
                columnNumber: 9
            }, this))
    }, void 0, false, {
        fileName: "[project]/components/WatchPlatformBar.tsx",
        lineNumber: 40,
        columnNumber: 5
    }, this);
}
_c = WatchPlatformBar;
var _c;
__turbopack_context__.k.register(_c, "WatchPlatformBar");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/hooks/useWatchSync.ts [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "useWatchSync",
    ()=>useWatchSync
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$supabase$2d$js$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/@supabase/supabase-js/dist/index.mjs [app-client] (ecmascript) <locals>");
var _s = __turbopack_context__.k.signature();
"use client";
;
;
const supabase = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$supabase$2d$js$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["createClient"])(("TURBOPACK compile-time value", "https://upxgggvhnuirwwewsmkq.supabase.co"), ("TURBOPACK compile-time value", "sb_publishable_0MpR5uYKt4uTyAVIJjugMQ_X5uT-JXF"));
function useWatchSync(roomId, userId, userName) {
    _s();
    const [lastEvent, setLastEvent] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [incomingInvite, setIncomingInvite] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const channelRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useWatchSync.useEffect": ()=>{
            const channel = supabase.channel(`watch-sync:${roomId}`, {
                config: {
                    broadcast: {
                        self: false
                    }
                }
            });
            channel.on("broadcast", {
                event: "sync"
            }, {
                "useWatchSync.useEffect": ({ payload })=>{
                    setLastEvent(payload);
                }
            }["useWatchSync.useEffect"]).on("broadcast", {
                event: "invite"
            }, {
                "useWatchSync.useEffect": ({ payload })=>{
                    setIncomingInvite(payload);
                }
            }["useWatchSync.useEffect"]).on("broadcast", {
                event: "invite_response"
            }, {
                "useWatchSync.useEffect": ({ payload })=>{
                    console.log("Watch invite response:", payload);
                }
            }["useWatchSync.useEffect"]).subscribe();
            channelRef.current = channel;
            return ({
                "useWatchSync.useEffect": ()=>{
                    supabase.removeChannel(channel);
                }
            })["useWatchSync.useEffect"];
        }
    }["useWatchSync.useEffect"], [
        roomId
    ]);
    const sendSync = (action, currentTime, platform, startAt)=>{
        channelRef.current?.send({
            type: "broadcast",
            event: "sync",
            payload: {
                action,
                currentTime,
                platform,
                senderId: userId,
                sentAt: Date.now(),
                startAt
            }
        });
    };
    const sendInvite = (platform, title, url)=>{
        channelRef.current?.send({
            type: "broadcast",
            event: "invite",
            payload: {
                inviteId: crypto.randomUUID(),
                fromUserId: userId,
                fromName: userName,
                platform,
                title,
                url,
                sentAt: Date.now()
            }
        });
    };
    const respondInvite = (inviteId, accepted)=>{
        channelRef.current?.send({
            type: "broadcast",
            event: "invite_response",
            payload: {
                inviteId,
                userId,
                userName,
                accepted
            }
        });
        setIncomingInvite(null);
    };
    return {
        lastEvent,
        incomingInvite,
        sendSync,
        sendInvite,
        respondInvite
    };
}
_s(useWatchSync, "f/YCO/DbN+30NSWf+kklXcpEuOI=");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
})]);})()

//# sourceMappingURL=_1517sv3mqzdn3._.js.map