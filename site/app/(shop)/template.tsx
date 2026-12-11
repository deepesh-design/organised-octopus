// Re-mounted on every navigation, so each page fades in (OUTFIT-style page
// change). Opacity only: a transform here would break sticky/fixed children.
export default function ShopTemplate({ children }: { children: React.ReactNode }) {
  return <div className="oo-page">{children}</div>;
}
