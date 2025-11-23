const BASE_URL = import.meta.env.VITE_API_URL || ""; // por ejemplo: "http://localhost:8000"

export async function analizarUno(file, modelo) {
  const formData = new FormData();
  formData.append("imagen", file);
  formData.append("modelo", modelo);

  const response = await fetch(`${BASE_URL}/analizar_uno`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Error en servidor al analizar imagen");
  }

  const data = await response.json();
  // Se espera algo como:
  // {
  //   estado: "maduro",
  //   confianza: "96.3%",
  //   segmentacion: "Descripción...",
  //   detalle: { verde: "10%", maduro: "80%", podrido: "10%" }
  // }
  return data;
}

export async function segmentarTodo(file) {
  const formData = new FormData();
  formData.append("imagen", file);

  const response = await fetch(`${BASE_URL}/segmentar_todo`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Error en servidor al segmentar imagen");
  }

  const blob = await response.blob();
  return blob;
}