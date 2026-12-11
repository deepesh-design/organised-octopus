import { StockManager } from "@/components/admin/StockManager";
import { requireAdmin } from "@/lib/admin";
import { getCatalog } from "@/lib/store/catalog";

/** Stock management: which pieces are in the shop, and their availability and details. Admins only. */
export default async function StockPage() {
  await requireAdmin("/admin/stock");
  const { products, source, problem } = await getCatalog();
  return (
    <>
      <h1 className="text-[clamp(40px,5vw,64px)] leading-[0.95] font-semibold tracking-[-0.045em]">Stock</h1>
      <p className="oo-sans mt-2 mb-8 text-[15px] text-(--oo-muted)">Choose what’s in the shop, and keep availability and details up to date.</p>
      {source === "defaults" && (
        <p className="oo-sans mb-6 border-l-2 border-current pl-4 text-[15px]" role="alert">
          Changes can’t be saved yet. {problem} Until then the shop shows the defaults in lib/store/products.ts.
        </p>
      )}
      <StockManager products={products} canSave={source === "database"} />
      <p className="oo-sans mt-8 text-[13px] text-(--oo-muted)">
        To add a new piece, add its photos and default details to lib/store/products.ts; it then appears here. The static copy at organisedoctopus.com/v2/
        changes only when it’s re-exported.
      </p>
    </>
  );
}
