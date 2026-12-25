"use client";

import React, { Suspense } from "react";
import { useParams, useSearchParams, notFound } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import { ProductView } from "@/components/product/ProductView";

function ProductDetailContent() {
  const params = useParams<{ category: string; id: string }>();
  const searchParams = useSearchParams();
  const { getProductBySlug, getProductById, hydrated } = useStore();

  const product = getProductBySlug(params.id) ?? getProductById(params.id);

  if (!product) {
    if (!hydrated) {
      return (
        <div className="px-4 lg:px-8 pt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 aspect-[3/4] rounded-photo-lg bg-skel animate-shimmer" />
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="h-20 w-3/4 rounded-field bg-skel animate-shimmer" />
            <div className="h-10 w-1/3 rounded-field bg-skel animate-shimmer" />
            <div className="h-14 w-full rounded-pill bg-skel animate-shimmer mt-6" />
          </div>
        </div>
      );
    }
    notFound();
  }

  const variant = searchParams.get("variant") ?? undefined;
  return <ProductView product={product} initialVariant={variant} />;
}

export default function ProductDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="px-4 lg:px-8 pt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 aspect-[3/4] rounded-photo-lg bg-skel animate-shimmer" />
          <div className="lg:col-span-5 h-96 rounded-photo-lg bg-skel animate-shimmer" />
        </div>
      }
    >
      <ProductDetailContent />
    </Suspense>
  );
}
