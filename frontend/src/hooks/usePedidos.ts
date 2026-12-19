import { useSyncExternalStore } from "react";
import { getPedidosVersion, getPedidosVersionServer, subscribePedidos } from "@/lib/pedidos-data";

/** Se vuelve a renderizar cuando cambian los pedidos en memoria. */
export function usePedidosVersion() {
  return useSyncExternalStore(subscribePedidos, getPedidosVersion, getPedidosVersionServer);
}
