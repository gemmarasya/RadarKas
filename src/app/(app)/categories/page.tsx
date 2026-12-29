import { Suspense } from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { CategoryList } from "@/components/categories/category-list";
import { getCategories } from "@/lib/category/queries";

function CategoriesSkeleton() {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Skeleton className="h-7 w-28" />
        <Skeleton className="h-8 w-24" />
      </div>
      {[1, 2, 3, 4, 5].map((i) => (
        <Skeleton key={i} className="h-9 w-full rounded-md" />
      ))}
    </div>
  );
}

async function CategoriesContent() {
  let categories: Awaited<ReturnType<typeof getCategories>>;
  try {
    categories = await getCategories();
  } catch {
    return (
      <div className="space-y-4">
        <h1 className="text-lg font-semibold">Kategori</h1>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Gagal memuat daftar kategori. Coba muat ulang halaman.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return <CategoryList categories={categories} />;
}

export default function CategoriesPage() {
  return (
    <div className="p-4">
      <Suspense fallback={<CategoriesSkeleton />}>
        <CategoriesContent />
      </Suspense>
    </div>
  );
}
