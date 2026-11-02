// Reducción de fotografías en el navegador, previa al envío.
//
// El backend también redimensiona (apps/tickets/imagenes.py), pero hacerlo acá
// evita subir decenas de megabytes por cada ticket. Ambas partes comparten el
// mismo límite de lado mayor y calidad para que el resultado sea equivalente.

export const LADO_MAXIMO_FOTO = 1600;
export const CALIDAD_JPEG = 0.85;

const FORMATO_SALIDA = "image/jpeg";

// Marcas del contenedor HEIF que producen los iPhone y algunos Android.
const MARCAS_HEIC = new Set([
  "heic",
  "heix",
  "hevc",
  "hevx",
  "mif1",
  "msf1",
]);

export interface Dimensiones {
  ancho: number;
  alto: number;
}

export function dimensionesEscaladas(
  ancho: number,
  alto: number,
  ladoMaximo: number = LADO_MAXIMO_FOTO,
): Dimensiones {
  const mayor = Math.max(ancho, alto);
  if (mayor <= ladoMaximo || mayor === 0) {
    return { ancho, alto };
  }

  const factor = ladoMaximo / mayor;
  return {
    ancho: Math.max(1, Math.round(ancho * factor)),
    alto: Math.max(1, Math.round(alto * factor)),
  };
}

function nombreJpeg(nombre: string): string {
  const base = nombre.replace(/\.[^./\\]+$/, "");
  return `${base || "foto"}.jpg`;
}

export async function esHeic(archivo: File): Promise<boolean> {
  if (/^image\/hei[cf]$/i.test(archivo.type)) return true;
  if (/\.hei[cf]$/i.test(archivo.name)) return true;

  try {
    const cabecera = new Uint8Array(await archivo.slice(0, 12).arrayBuffer());
    if (cabecera.length < 12) return false;

    const marca = String.fromCharCode(...cabecera.slice(4, 8));
    if (marca !== "ftyp") return false;

    const formato = String.fromCharCode(...cabecera.slice(8, 12))
      .replace("\0", " ")
      .trim()
      .toLowerCase();
    return MARCAS_HEIC.has(formato);
  } catch {
    return false;
  }
}

function cargarConElemento(archivo: Blob): Promise<HTMLImageElement> {
  return new Promise((resolver, rechazar) => {
    const url = URL.createObjectURL(archivo);
    const imagen = new Image();

    imagen.onload = () => {
      URL.revokeObjectURL(url);
      resolver(imagen);
    };
    imagen.onerror = () => {
      URL.revokeObjectURL(url);
      rechazar(new Error("No se pudo leer la fotografía."));
    };
    imagen.src = url;
  });
}

async function decodificar(
  archivo: File,
): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(archivo, {
        imageOrientation: "from-image",
      });
    } catch {
      try {
        return await createImageBitmap(archivo);
      } catch {
        if (!(await esHeic(archivo))) {
          throw new Error("No se pudo leer la fotografía.");
        }
      }
    }
  }

  if (await esHeic(archivo)) {
    // Los navegadores móviles, salvo Safari, no decodifican HEIC de forma nativa.
    const { heicTo } = await import("heic-to");
    return heicTo({ blob: archivo, type: "bitmap" });
  }

  return cargarConElemento(archivo);
}

function aBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolver, rechazar) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolver(blob)
          : rechazar(new Error("No se pudo procesar la fotografía.")),
      FORMATO_SALIDA,
      CALIDAD_JPEG,
    );
  });
}

function tieneClose(
  imagen: ImageBitmap | HTMLImageElement,
): imagen is ImageBitmap {
  return typeof (imagen as ImageBitmap).close === "function";
}

export async function redimensionarFoto(archivo: File): Promise<File> {
  const origen = await decodificar(archivo);

  try {
    const { ancho, alto } = dimensionesEscaladas(
      origen.width,
      origen.height,
    );

    const canvas = document.createElement("canvas");
    canvas.width = ancho;
    canvas.height = alto;

    const contexto = canvas.getContext("2d");
    if (!contexto) {
      throw new Error("No se pudo procesar la fotografía.");
    }

    contexto.drawImage(origen, 0, 0, ancho, alto);
    const blob = await aBlob(canvas);

    return new File([blob], nombreJpeg(archivo.name), {
      type: FORMATO_SALIDA,
      lastModified: Date.now(),
    });
  } finally {
    if (tieneClose(origen)) {
      origen.close();
    }
  }
}
