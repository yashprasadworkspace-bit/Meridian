export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ backgroundColor: '#0A0B0E', color: '#fff', margin: 0 }}>
        {children}
      </body>
    </html>
  );
}
