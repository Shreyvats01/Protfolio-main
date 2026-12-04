/**
 * Re-mounts on every top-level navigation, giving each page a soft fade-in.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
