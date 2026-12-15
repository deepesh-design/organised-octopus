// Re-mounted on every navigation. The page change itself (OUTFIT's panel
// wipe) is components/store/PageTransition.tsx, so this adds no animation.
export default function ShopTemplate({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
