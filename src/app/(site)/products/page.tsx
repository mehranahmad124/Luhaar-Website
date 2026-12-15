import { permanentRedirect } from "next/navigation";

/** There is no separate "all products" page: the catalogue lives under Collections. */
export default function ProductsIndex(): never {
  permanentRedirect("/collections");
}
