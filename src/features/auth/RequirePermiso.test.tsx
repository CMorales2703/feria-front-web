import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { RequirePermiso } from "./components/RequireAuth";
import { IDIOMA_POR_DEFECTO, traducir } from "../../shared/i18n";

const permisos = new Set<string>(["ventas.ver"]);
vi.mock("./AuthProvider", () => ({ useAuth: () => ({ puede: (p: string) => permisos.has(p) }) }));

const abrir = (url: string) =>
  render(
    <RouterProvider
      router={createMemoryRouter(
        [
          { element: <RequirePermiso permiso="ventas.ver" />, children: [{ path: "/ventas", element: <p>pantalla ventas</p> }] },
          { element: <RequirePermiso permiso="usuarios.gestionar" />, children: [{ path: "/usuarios", element: <p>pantalla usuarios</p> }] },
        ],
        { initialEntries: [url] },
      )}
    />,
  );

describe("RequirePermiso (navegación forzada por URL)", () => {
  it("muestra la pantalla si tiene el permiso", () => {
    abrir("/ventas");
    expect(screen.getByText("pantalla ventas")).toBeTruthy();
  });

  it("escribir la URL sin el permiso muestra 'Sin acceso'", () => {
    abrir("/usuarios");
    expect(screen.queryByText("pantalla usuarios")).toBeNull();
    // Sin IdiomaProvider se usa el idioma por defecto.
    expect(screen.getByText(traducir(IDIOMA_POR_DEFECTO, "acceso.titulo"))).toBeTruthy();
  });
});
