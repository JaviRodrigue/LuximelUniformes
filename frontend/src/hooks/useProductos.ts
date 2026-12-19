import { useSyncExternalStore } from "react";
import { getProductosVersion, getProductosVersionServer, subscribeProductos } from "@/lib/productos-data";

/** Se vuelve a renderizar cuando cambian los productos en memoria. */
export function useProductosVersion() {
  return useSyncExternalStore(subscribeProductos, getProductosVersion, getProductosVersionServer);
}
