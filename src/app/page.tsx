"use client";

import { useSpotifyStatus } from "@/hooks/useSpotifyStatus";

export default function Home() {
  const { data, loading, disconnect } = useSpotifyStatus(5000);

  return (
    <main
      style={{
        minHeight: "100vh",
        backgroundColor: "#09090b",
        color: "#f4f4f5",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "420px",
          borderRadius: "16px",
          border: "1px solid #27272a",
          backgroundColor: "#18181b",
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          gap: "20px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <h1 style={{ fontSize: "20px", fontWeight: 600, margin: 0 }}>
            Meridian
          </h1>
          <span
            style={{
              fontSize: "12px",
              padding: "4px 10px",
              borderRadius: "9999px",
              backgroundColor: data?.connected
                ? "rgba(16, 185, 129, 0.15)"
                : "#27272a",
              color: data?.connected ? "#34d399" : "#a1a1aa",
              fontWeight: 500,
            }}
          >
            {loading
              ? "Checking..."
              : data?.connected
              ? "Spotify Connected"
              : "Not Connected"}
          </span>
        </div>

        {!data?.connected ? (
          <a
            href="/api/spotify/login"
            style={{
              display: "block",
              width: "100%",
              textAlign: "center",
              borderRadius: "12px",
              backgroundColor: "#10b981",
              color: "#09090b",
              fontWeight: 600,
              padding: "12px",
              textDecoration: "none",
              boxSizing: "border-box",
            }}
          >
            Connect Spotify
          </a>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {data.track ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "14px",
                  borderRadius: "12px",
                  backgroundColor: "#09090b",
                  padding: "12px",
                  border: "1px solid #27272a",
                }}
              >
                {data.track.albumArt && (
                  <img
                    src={data.track.albumArt}
                    alt={data.track.title}
                    style={{
                      width: "64px",
                      height: "64px",
                      borderRadius: "8px",
                      objectFit: "cover",
                      flexShrink: 0,
                    }}
                  />
                )}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <p
                    style={{
                      fontSize: "12px",
                      color: "#34d399",
                      fontWeight: 600,
                      margin: "0 0 2px 0",
                    }}
                  >
                    Now Playing
                  </p>
                  <p
                    style={{
                      fontWeight: 600,
                      fontSize: "15px",
                      margin: "0 0 2px 0",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {data.track.title}
                  </p>
                  <p
                    style={{
                      fontSize: "13px",
                      color: "#a1a1aa",
                      margin: 0,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {data.track.artist}
                  </p>
                </div>
              </div>
            ) : (
              <p
                style={{
                  fontSize: "14px",
                  color: "#a1a1aa",
                  borderRadius: "12px",
                  backgroundColor: "#09090b",
                  padding: "16px",
                  border: "1px solid #27272a",
                  margin: 0,
                }}
              >
                Connected — play any song on Spotify to see it appear here.
              </p>
            )}

            <button
              onClick={disconnect}
              style={{
                width: "100%",
                borderRadius: "12px",
                border: "1px solid #3f3f46",
                backgroundColor: "transparent",
                color: "#d4d4d8",
                fontSize: "14px",
                padding: "10px",
                cursor: "pointer",
              }}
            >
              Disconnect Spotify
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
