/* eslint-disable no-unused-vars */
const BASE_URL = import.meta.env.VITE_API_URL || "";

export const analizarUno = async (file, modelo = "mobilenet", saveSample = false) => {
  const formData = new FormData();
  formData.append("imagen", file);
  formData.append("modelo", modelo);

  const url = `${BASE_URL}/api/analizar_uno${saveSample ? "?saveSample=true" : ""}`;

  const res = await fetch(url, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    let errMsg = "Error en el servidor";
    try {
      const err = await res.json();
      errMsg = err.error || errMsg;
    } catch (_) {
     throw new Error(errMsg);
    }
  }

  const data = await res.json();
  // data crudo del backend: { estado, confianza (0-1 o "85%"), segmentacion, detalle: {clase: 0-1} }

  // Normalizamos confianza y detalle a strings con %
  const rawConf = data.confianza;
  let confianzaStr;

  if (typeof rawConf === "number") {
    confianzaStr = `${(rawConf * 100).toFixed(2)}%`;
  } else {
    // Si ya viene como "85%" o "85.3%", lo dejamos
    confianzaStr = rawConf;
  }

  const detalleFormateado = {};
  if (data.detalle) {
    Object.entries(data.detalle).forEach(([clase, valor]) => {
      if (typeof valor === "number") {
        detalleFormateado[clase] = `${(valor * 100).toFixed(1)}%`;
      } else {
        detalleFormateado[clase] = valor;
      }
    });
  }

  return {
    ...data,
    confianza: confianzaStr,
    detalle: detalleFormateado,
  };
};

export const segmentarTodo = async (file, saveSample) => {
  const formData = new FormData();
  formData.append("imagen", file);

  const url = `${BASE_URL}/api/segmentar_todo${saveSample ? "?saveSample=true" : ""}`;

  const res = await fetch(url, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    let errMsg = "Error en el servidor";
    try {
      const err = await res.json();
      errMsg = err.error || errMsg;
    } catch (_) {
      throw new Error(errMsg);
    }
  }

  const blob = await res.blob();
  return blob; // En el componente creas la URL con URL.createObjectURL(blob)
};
