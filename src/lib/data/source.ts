import type {
  CategorySummary,
  HomepageSection,
  MediaImage,
  NavItem,
  ProductCard,
  ProductDetail,
  ProductSort,
  PublicPage,
  PublicSettings,
} from "@/lib/types";

export interface SearchParams {
  query?: string;
  categorySlug?: string;
  filters?: Record<string, string>;
  sort: ProductSort;
  page: number;
  perPage: number;
}

export interface SearchResult {
  items: ProductCard[];
  total: number;
}

export interface FilterOption {
  key: string;
  label: string;
  values: { value: string; count: number }[];
}

export interface SitemapData {
  products: { slug: string; updatedAt: string; images?: string[] }[];
  pages: { slug: string; systemKey: string | null; updatedAt: string }[];
}

/** Read-only access to published content. Implemented by Supabase and by the preview fixture. */
export interface PublicSource {
  getSettings(): Promise<PublicSettings>;
  getCategories(): Promise<CategorySummary[]>;
  getNavigation(categories: CategorySummary[]): Promise<{ main: NavItem[]; footer: NavItem[] }>;
  searchProducts(params: SearchParams): Promise<SearchResult>;
  getFilterOptions(categorySlug?: string): Promise<FilterOption[]>;
  getProductBySlug(slug: string): Promise<ProductDetail | null>;
  getProductCards(ids: string[]): Promise<ProductCard[]>;
  getFeaturedProducts(limit: number): Promise<ProductCard[]>;
  getRelatedProducts(productId: string, categoryId: string | null, limit: number): Promise<ProductCard[]>;
  getPage(by: { systemKey: string } | { slug: string }): Promise<PublicPage | null>;
  getHomepage(): Promise<HomepageSection[]>;
  getMedia(ids: (string | null | undefined)[]): Promise<Map<string, MediaImage>>;
  findRedirect(path: string): Promise<{ destination: string; status: number } | null>;
  getSitemap(): Promise<SitemapData>;
}
