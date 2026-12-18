export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // One main landmark per page; display: contents leaves the page layout untouched.
  return <main className="contents">{children}</main>;
}
