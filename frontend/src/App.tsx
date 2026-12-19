import { Route, Routes } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { DashboardPage } from "@/pages/DashboardPage";
import { ClientesPage } from "@/pages/ClientesPage";
import { ProductosPage } from "@/pages/ProductosPage";
import { PedidosPage } from "@/pages/PedidosPage";
import { PedidoDetallePage } from "@/pages/PedidoDetallePage";
import { ReportesPage } from "@/pages/ReportesPage";
import { ConfiguracionPage } from "@/pages/ConfiguracionPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/clientes" element={<ClientesPage />} />
      <Route path="/productos" element={<ProductosPage />} />
      <Route path="/pedidos" element={<PedidosPage />} />
      <Route path="/pedidos/:pedidoId" element={<PedidoDetallePage />} />
      <Route path="/reportes" element={<ReportesPage />} />
      <Route path="/configuracion" element={<ConfiguracionPage />} />
      <Route
        path="*"
        element={
          <AppLayout title="Página no encontrada" subtitle="La dirección que buscás no existe">
            <p className="text-sm text-muted-foreground">Volver al inicio desde el menú lateral.</p>
          </AppLayout>
        }
      />
    </Routes>
  );
}
