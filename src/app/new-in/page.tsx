"use client";

import React from "react";
import { useStore } from "@/context/StoreContext";
import { CatalogListing } from "@/components/catalog/CatalogListing";

export default function NewInPage() {
  const { products } = useStore();
  return (
    <CatalogListing
      title="Collection 01"
      headline="ALL SHIRTS"
      description="The complete SELAVA archive—architectural poplin dress shirts, relaxed Belgian linen, heavyweight twill overshirts, and washed everyday oxfords."
      products={products}
      activeCategory="all"
    />
  );
}
