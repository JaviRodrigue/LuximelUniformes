import { NavLink } from "react-router-dom";
import { useEffect, useState, type ReactNode } from "react";
import { LayoutDashboard, Users, Shirt, ClipboardList, BarChart3, Settings, Bell, Menu, Moon, Sun, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { guardarTema, leerTema, type Tema } from "@/lib/tema";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/clientes", label: "Clientes", icon: Users },
  { to: "/productos", label: "Productos", icon: Shirt },
  { to: "/pedidos", label: "Pedidos", icon: ClipboardList },
  { to: "/reportes", label: "Reportes", icon: BarChart3 },
  { to: "/configuracion", label: "Configuración", icon: Settings },
] as const;

function Logo({ className }: { className: string }) {
  return (
    <div className={cn("flex shrink-0 items-center justify-center rounded-full brand-gradient font-display text-primary-foreground ring-2 ring-primary/25", className)}>
      L
    </div>
  );
}

export function AppLayout({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const [tema, setTema] = useState<Tema>(leerTema);
  const oscuro = tema === "oscuro";
  const [menuAbierto, setMenuAbierto] = useState(false);

  useEffect(() => {
    if (!menuAbierto) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuAbierto(false);
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [menuAbierto]);

  const cambiarTema = () => {
    const siguiente: Tema = oscuro ? "claro" : "oscuro";
    guardarTema(siguiente);
    setTema(siguiente);
  };

  return (
    <div className="soft-canvas min-h-screen">
      <div className="mx-auto flex min-h-screen w-full max-w-[1400px]">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-4 py-6 lg:flex">
          <div className="flex items-center gap-3 px-2">
            <Logo className="size-11" />
            <div className="leading-tight">
              <p className="font-display text-lg text-primary">Luximel</p>
              <p className="text-xs text-muted-foreground">Uniformes</p>
            </div>
          </div>

          <nav className="mt-8 flex flex-1 flex-col gap-1">
            {nav.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  cn(
                    "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-[var(--shadow-soft)]"
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  )
                }
              >
                <Icon className="size-4.5" strokeWidth={1.9} />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="rounded-2xl border border-border bg-secondary/50 p-4">
            <p className="text-sm font-semibold text-secondary-foreground">Boceto visual</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Datos de ejemplo para validar la interfaz antes del desarrollo.
            </p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {menuAbierto ? (
            <div
              onClick={() => setMenuAbierto(false)}
              aria-hidden="true"
              className="fixed inset-0 z-[5] bg-foreground/30 lg:hidden"
            />
          ) : null}
          <header className="sticky top-0 z-10 border-b border-border/70 bg-background/80 px-5 py-3 backdrop-blur lg:px-8">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 lg:hidden">
                <button
                  onClick={() => setMenuAbierto((v) => !v)}
                  aria-expanded={menuAbierto}
                  aria-controls="menu-movil"
                  aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
                  className="rounded-full border border-border bg-card p-2 text-muted-foreground transition-colors hover:text-foreground"
                >
                  {menuAbierto ? <X className="size-4" /> : <Menu className="size-4" />}
                </button>
                <Logo className="size-9" />
                <p className="font-display text-base text-primary">Luximel</p>
              </div>
              <div className="ml-auto flex items-center gap-2">
                <button
                  onClick={cambiarTema}
                  aria-label={oscuro ? "Activar modo claro" : "Activar modo oscuro"}
                  title={oscuro ? "Modo claro" : "Modo oscuro"}
                  className="rounded-full border border-border bg-card p-2 text-muted-foreground transition-colors hover:text-foreground"
                >
                  {oscuro ? <Sun className="size-4" /> : <Moon className="size-4" />}
                </button>
                <button
                  aria-label="Notificaciones"
                  className="relative rounded-full border border-border bg-card p-2 text-muted-foreground transition-colors hover:text-foreground"
                >
                  <Bell className="size-4" />
                  <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-accent" />
                </button>
                <div className="flex size-9 items-center justify-center rounded-full brand-gradient text-sm font-semibold text-primary-foreground">
                  A
                </div>
              </div>
            </div>

            {menuAbierto ? (
              <nav
                id="menu-movil"
                aria-label="Menú principal"
                className="absolute left-5 top-full z-20 mt-2 flex w-64 max-w-[calc(100%-2.5rem)] flex-col gap-1 rounded-xl border border-border bg-card p-2 shadow-[var(--shadow-soft)] lg:hidden"
              >
                {nav.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === "/"}
                    onClick={() => setMenuAbierto(false)}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                        isActive ? "bg-primary text-primary-foreground" : "text-foreground/80 hover:bg-muted",
                      )
                    }
                  >
                    <Icon className="size-4" strokeWidth={1.9} />
                    {label}
                  </NavLink>
                ))}
              </nav>
            ) : null}
          </header>

          <main className="flex-1 px-5 py-6 lg:px-8 lg:py-8">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div className="min-w-0">
                <h1 className="truncate font-display text-2xl text-foreground">{title}</h1>
                {subtitle ? <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p> : null}
              </div>
              {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
            </div>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
