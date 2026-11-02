import type { ReactNode } from "react";

/**
 * Marco de los reportes impresos: una tabla de una sola celda cuyos `thead` y
 * `tfoot` Chrome repite en cada hoja. El corrido no se ve en pantalla.
 */
export function MarcoReporte({
  encabezado,
  pie,
  children,
}: {
  encabezado: ReactNode;
  pie: ReactNode;
  children: ReactNode;
}) {
  return (
    <table className="reporte-marco">
      <thead>
        <tr>
          <td>
            <div className="reporte-corrido">{encabezado}</div>
          </td>
        </tr>
      </thead>
      <tfoot>
        <tr>
          <td>
            <div className="reporte-corrido">{pie}</div>
          </td>
        </tr>
      </tfoot>
      <tbody>
        <tr>
          <td>{children}</td>
        </tr>
      </tbody>
    </table>
  );
}
