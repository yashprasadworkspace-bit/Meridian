module.exports=["[project]/src/app/api/spotify/me/route.ts [app-route] (ecmascript)",((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GET",
    ()=>GET
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$spotify$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/spotify.ts [app-route] (ecmascript)");
;
;
async function GET(req) {
    let accessToken = req.cookies.get("spotify_access_token")?.value;
    const refreshToken = req.cookies.get("spotify_refresh_token")?.value;
    if (!accessToken && !refreshToken) {
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            connected: false,
            isPlaying: false,
            track: null
        });
    }
    let newAccessToken = null;
    let newExpiresIn = 3600;
    if (!accessToken && refreshToken) {
        try {
            const refreshed = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$spotify$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["refreshAccessToken"])(refreshToken);
            accessToken = refreshed.access_token;
            newAccessToken = refreshed.access_token;
            newExpiresIn = refreshed.expires_in;
        } catch  {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                connected: false,
                isPlaying: false,
                track: null
            });
        }
    }
    let result = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$spotify$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getCurrentlyPlaying"])(accessToken);
    if (result.status === 401 && refreshToken) {
        try {
            const refreshed = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$spotify$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["refreshAccessToken"])(refreshToken);
            accessToken = refreshed.access_token;
            newAccessToken = refreshed.access_token;
            newExpiresIn = refreshed.expires_in;
            result = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$spotify$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getCurrentlyPlaying"])(accessToken);
        } catch  {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                connected: false,
                isPlaying: false,
                track: null
            });
        }
    }
    const res = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        connected: true,
        isPlaying: Boolean(result.track),
        track: result.track
    });
    if (newAccessToken) {
        res.cookies.set("spotify_access_token", newAccessToken, {
            httpOnly: true,
            sameSite: "lax",
            secure: ("TURBOPACK compile-time value", "development") === "production",
            path: "/",
            maxAge: newExpiresIn
        });
    }
    return res;
}
}),"[project]/src/lib/spotify.ts [app-route] (ecmascript)",((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "exchangeCodeForTokens",
    ()=>exchangeCodeForTokens,
    "getCurrentlyPlaying",
    ()=>getCurrentlyPlaying,
    "getSpotifyAuthUrl",
    ()=>getSpotifyAuthUrl,
    "refreshAccessToken",
    ()=>refreshAccessToken
]);
const CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;
const REDIRECT_URI = process.env.SPOTIFY_REDIRECT_URI;
const SCOPES = [
    "user-read-currently-playing",
    "user-read-playback-state",
    "user-read-private"
].join(" ");
function getSpotifyAuthUrl(state) {
    const params = new URLSearchParams({
        response_type: "code",
        client_id: CLIENT_ID,
        scope: SCOPES,
        redirect_uri: REDIRECT_URI,
        state
    });
    return `https://accounts.spotify.com/authorize?${params.toString()}`;
}
async function exchangeCodeForTokens(code) {
    const basic = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString("base64");
    const res = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST",
        headers: {
            Authorization: `Basic ${basic}`,
            "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({
            grant_type: "authorization_code",
            code,
            redirect_uri: REDIRECT_URI
        })
    });
    if (!res.ok) throw new Error(`Token exchange failed: ${res.status}`);
    return res.json();
}
async function refreshAccessToken(refreshToken) {
    const basic = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString("base64");
    const res = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST",
        headers: {
            Authorization: `Basic ${basic}`,
            "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({
            grant_type: "refresh_token",
            refresh_token: refreshToken
        })
    });
    if (!res.ok) throw new Error(`Token refresh failed: ${res.status}`);
    return res.json();
}
async function getCurrentlyPlaying(accessToken) {
    const res = await fetch("https://api.spotify.com/v1/me/player/currently-playing", {
        headers: {
            Authorization: `Bearer ${accessToken}`
        },
        cache: "no-store"
    });
    if (res.status === 204 || res.status === 404) {
        return {
            status: res.status,
            track: null
        };
    }
    if (!res.ok) {
        return {
            status: res.status,
            track: null
        };
    }
    const data = await res.json();
    if (!data?.is_playing || !data?.item) {
        return {
            status: 200,
            track: null
        };
    }
    return {
        status: 200,
        track: {
            isPlaying: true,
            title: data.item.name,
            artist: (data.item.artists ?? []).map((a)=>a.name).join(", "),
            albumArt: data.item.album?.images?.[0]?.url ?? null,
            trackUrl: data.item.external_urls?.spotify ?? null
        }
    };
}
}),"[externals]/crypto [external] (crypto, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("crypto", () => require("crypto"));

module.exports = mod;
}),"[externals]/next/dist/compiled/@opentelemetry/api [external] (next/dist/compiled/@opentelemetry/api, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/@opentelemetry/api", () => require("next/dist/compiled/@opentelemetry/api"));

module.exports = mod;
}),"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),"[externals]/next/dist/compiled/next-server/app-route-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-route-turbo.runtime.dev.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/action-async-storage.external.js [external] (next/dist/server/app-render/action-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/action-async-storage.external.js", () => require("next/dist/server/app-render/action-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/after-task-async-storage.external.js [external] (next/dist/server/app-render/after-task-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require("next/dist/server/app-render/after-task-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/runtime-reacts.external.js [external] (next/dist/server/runtime-reacts.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/runtime-reacts.external.js", () => require("next/dist/server/runtime-reacts.external.js"));

module.exports = mod;
}),"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),"[externals]/node:stream [external] (node:stream, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:stream", () => require("node:stream"));

module.exports = mod;
}),"[externals]/path [external] (path, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("path", () => require("path"));

module.exports = mod;
})];

//# sourceMappingURL=%5Broot-of-the-server%5D__1rh0kb_-t04fi._.js.map