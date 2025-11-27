import './App.css'
import React, { useState, useRef, useEffect, useCallback } from "react";
import { analizarUno, segmentarTodo } from './services/tomatoesService'

function App() {
const [currentMode, setCurrentMode] = useState("single"); // 'single' | 'multi'
  const [selectedModel, setSelectedModel] = useState("mobilenet");
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const [loading, setLoading] = useState(false);
  const [loadingText, setLoadingText] = useState("Procesando...");

  // Resultados
  const [singleResult, setSingleResult] = useState(null); // { estado, confianza, segmentacion, detalle }
  const [multiResultUrl, setMultiResultUrl] = useState(null);

  const [isDragOver, setIsDragOver] = useState(false);

  const [allowDataUsage, setAllowDataUsage] = useState(false);

  const [showCamera, setShowCamera] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const fileInputRef = useRef(null);

 
  useEffect(() => {
  if (!showCamera) return;

  navigator.mediaDevices.getUserMedia({ video: true })
    .then(stream => {
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    })
    .catch(err => {
      alert("No se pudo acceder a la cámara");
      console.error(err);
    });

  return () => {
    if (videoRef.current?.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(track => track.stop());
    }
  };
}, [showCamera]);


  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (multiResultUrl) URL.revokeObjectURL(multiResultUrl);
    };
  }, [previewUrl, multiResultUrl]);

  const resetResults = useCallback(() => {
    setSingleResult(null);
    setMultiResultUrl(null);
  }, []);

  const handleModeChange = (mode) => {
    setCurrentMode(mode);
    resetResults();
  };

  const handleModelSelect = (model) => {
    setSelectedModel(model);
  };

  const handleClearImage = (e) => {
    e.stopPropagation();
    setSelectedFile(null);
    setPreviewUrl(null);
    resetResults();
  };

  const handleFile = (file) => {
    if (!file.type.startsWith("image/")) {
      alert("Solo imágenes.");
      return;
    }

    setSelectedFile(file);
    resetResults();

    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target.result);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;

    setLoading(true);
    setSingleResult(null);
    setMultiResultUrl(null);

    try {
      if (currentMode === "single") {
        setLoadingText("Analizando...");
        const data = await analizarUno(selectedFile, selectedModel, allowDataUsage);
        // Se espera que 'data' tenga la estructura: { estado, confianza, segmentacion, detalle }
        setSingleResult(data);
      } else {
        setLoadingText("Segmentando...");
        const blob = await segmentarTodo(selectedFile, allowDataUsage);
        const imgUrl = URL.createObjectURL(blob);
        setMultiResultUrl(imgUrl);
      }
    } catch (error) {
      console.error(error);
      alert(error.message || "Error en servidor");
    } finally {
      setLoading(false);
    }
  };

  const isAnalyzeDisabled = !selectedFile || loading;

  return (
    <div className="bg-gray-50 min-h-screen font-sans">
      {/* Header */}
      <div className="tomate-gradient text-white p-6 shadow-xl">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <h1 className="text-3xl font-extrabold tracking-tight">
            <i className="fas fa-robot mr-3" />
            TomatoGuard AI Pro
          </h1>
          <span className="text-sm bg-white/20 px-4 py-1 rounded-full font-medium backdrop-blur-sm">
            v1.0 (4 Clases)
          </span>
        </div>
      </div>

      <div className="max-w-5xl mx-auto mt-8 p-4">
        {/* Switch modo */}
        <div className="bg-white p-2 rounded-2xl shadow-sm mb-6 flex justify-center max-w-md mx-auto">
          <div className="relative bg-gray-100 p-1 rounded-xl flex w-full">
            <div
              className="absolute top-1 left-1 w-1/2 h-[calc(100%-0.5rem)] bg-white rounded-lg shadow-sm switch-toggle border border-gray-200"
              style={{
                transform:
                  currentMode === "single" ? "translateX(0)" : "translateX(100%)",
              }}
            />
            <button
              type="button"
              onClick={() => handleModeChange("single")}
              className={`relative z-10 w-1/2 py-2 text-sm transition ${
                currentMode === "single"
                  ? "font-bold text-gray-700"
                  : "font-medium text-gray-500"
              }`}
            >
              <i className="fas fa-bullseye mr-2" />
              Análisis Único
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("multi")}
              className={`relative z-10 w-1/2 py-2 text-sm transition ${
                currentMode === "multi"
                  ? "font-bold text-gray-700"
                  : "font-medium text-gray-500"
              }`}
            >
              <i className="fas fa-th mr-2" />
              Segmentación Múltiple
            </button>
          </div>
        </div>

        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Col izquierda: subida + modelo + botón */}
          <div className="bg-white p-6 rounded-3xl shadow-lg h-fit">
            <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
              <span className="bg-red-100 text-red-600 w-8 h-8 rounded-full flex items-center justify-center mr-2">
                1
              </span>
              Sube tu Imagen
            </h2>

            {/* Drop zone */}
            <div
              className={`border-3 border-dashed rounded-2xl p-8 text-center transition cursor-pointer group ${
                isDragOver ? "border-red-400 bg-red-50" : "border-gray-200"
              }`}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              id="drop-zone"
            >
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                }}
              />

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowCamera(true);
                  resetResults();
                }}
                className="mt-4 text-sm text-blue-500 underline"
              >
                Usar cámara
              </button>

              {/* Preview o Cámara */}
            {showCamera ? (
              // 👉 Modo cámara
              <div className="mb-4 relative">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="mx-auto h-56 rounded-xl shadow"
                />

                <canvas ref={canvasRef} className="hidden" />

                <div className="mt-4 flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const video = videoRef.current;
                      const canvas = canvasRef.current;
                      if (!video || !canvas) return;

                      const ctx = canvas.getContext("2d");
                      canvas.width = video.videoWidth || 640;
                      canvas.height = video.videoHeight || 480;
                      ctx.drawImage(video, 0, 0);

                      canvas.toBlob((blob) => {
                        if (!blob) return;
                        const file = new File([blob], "photo.jpg", { type: "image/jpeg" });
                        setShowCamera(false);
                        handleFile(file);
                      }, "image/jpeg");
                    }}
                    className="bg-red-500 text-white px-4 py-2 rounded-xl shadow hover:bg-red-600"
                  >
                    Tomar foto
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCamera(false)}
                    className="text-gray-500 underline text-sm"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : previewUrl ? (
              // 👉 Modo preview normal (como ya lo tenías)
              <div className="mb-4 relative" id="preview-container">
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="mx-auto h-56 object-contain rounded-xl shadow-sm"
                  id="image-preview"
                />
                <button
                  type="button"
                  onClick={handleClearImage}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-2 hover:bg-red-600 shadow-lg"
                >
                  <i className="fas fa-times" />
                </button>
              </div>
            ) : (
              // 👉 Texto inicial
              <div id="upload-text" className="group-hover:scale-105 transition">
                <i className="fas fa-cloud-upload-alt text-5xl text-gray-300 group-hover:text-red-400 mb-4 block transition" />
                <p className="text-gray-500 font-medium">
                  Arrastra o haz clic para subir
                </p>
              </div>
            )}
            </div>

            {/* Checkbox consentimiento */}
            <div className="mt-4 flex items-start gap-3">
              <input
                id="allow-data-usage"
                type="checkbox"
                className="h-4 w-4 mt-1 text-red-500 border-gray-300 rounded focus:ring-red-500"
                checked={allowDataUsage}
                onChange={(e) => setAllowDataUsage(e.target.checked)}
              />
              <label
                htmlFor="allow-data-usage"
                className="text-xs text-gray-600 leading-snug"
              >
                Autorizo que esta imagen se use de forma anónima para mejorar los
                modelos de TomatoGuard (podrá almacenarse junto con sus
                predicciones).
              </label>
            </div>

            {/* Selector de modelo (solo modo single) */}
            {currentMode === "single" && (
              <div id="model-selector" className="mt-8">
                <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
                  <span className="bg-red-100 text-red-600 w-8 h-8 rounded-full flex items-center justify-center mr-2">
                    2
                  </span>
                  Elige el Cerebro
                </h2>
                <div className="grid grid-cols-3 gap-3">
                  {["mobilenet", "cnn", "svm"].map((model) => {
                    const isActive = selectedModel === model;
                    const labels = {
                      mobilenet: "MobileNet",
                      cnn: "CNN",
                      svm: "SVM",
                    };
                    return (
                      <button
                        key={model}
                        type="button"
                        onClick={() => handleModelSelect(model)}
                        id={`btn-${model}`}
                        className={
                          isActive
                            ? "model-btn p-3 rounded-xl border-2 border-red-500 bg-red-50 text-red-600 font-bold text-sm transition shadow-sm"
                            : "model-btn p-3 rounded-xl border-2 border-gray-200 text-gray-500 font-medium text-sm hover:border-red-300 hover:text-red-500 transition"
                        }
                      >
                        {labels[model]}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Botón analizar */}
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isAnalyzeDisabled}
              id="btn-analizar"
              className={
                isAnalyzeDisabled
                  ? "w-full mt-8 bg-gray-300 text-gray-500 font-bold py-4 rounded-xl text-lg shadow-sm cursor-not-allowed transition transform active:scale-[0.98]"
                  : "w-full mt-8 tomate-gradient text-white font-bold py-4 rounded-xl text-lg shadow-lg hover:shadow-xl transition transform active:scale-95"
              }
            >
              {currentMode === "single" ? (
                <>
                  <i className="fas fa-search mr-2" />
                  Analizar Imagen
                </>
              ) : (
                <>
                  <i className="fas fa-layer-group mr-2" />
                  Segmentar Todo
                </>
              )}
            </button>
          </div>

          {/* Col derecha: resultados */}
          <div className="bg-white p-6 rounded-3xl shadow-lg relative min-h-[400px]">
            <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
              <i className="fas fa-clipboard-check text-red-500 mr-2" />
              Resultados
            </h2>

            {/* Placeholder */}
            {!loading && !singleResult && !multiResultUrl && (
              <div
                id="result-placeholder"
                className="flex flex-col items-center justify-center h-80 text-gray-300"
              >
                <i className="fas fa-satellite-dish text-7xl mb-4 opacity-40 animate-pulse" />
                <p className="font-medium">Esperando señal...</p>
              </div>
            )}

            {/* Loading overlay */}
            {loading && (
              <div className="absolute inset-0 bg-white/95 backdrop-blur-sm rounded-3xl flex flex-col items-center justify-center z-20">
                <div className="animate-spin rounded-full h-20 w-20 border-t-4 border-b-4 border-red-500 mb-6" />
                <p className="text-gray-700 font-bold text-lg animate-pulse">
                  {loadingText}
                </p>
              </div>
            )}

            {/* Resultado single */}
            {singleResult && !loading && (
              <div id="result-single">
                <div className="text-center mb-8 bg-red-50 p-6 rounded-2xl border border-red-100">
                  <span className="text-xs text-red-500 uppercase tracking-widest font-bold">
                    Diagnóstico
                  </span>
                  <h3
                    id="res-estado"
                    className="text-5xl font-extrabold text-gray-800 capitalize mt-2 mb-3"
                  >
                    {singleResult.estado ?? "---"}
                  </h3>
                  <div className="inline-flex items-center bg-white px-3 py-1 rounded-full shadow-sm border border-gray-200">
                    <span className="text-gray-600 text-sm font-medium">
                      Confianza:{" "}
                      <span
                        id="res-confianza"
                        className="text-gray-900 font-bold"
                      >
                        {singleResult.confianza ?? "0%"}
                      </span>
                    </span>
                  </div>
                  <p
                    id="res-segmentacion"
                    className="text-xs text-gray-500 mt-4"
                  >
                    {singleResult.segmentacion ?? "---"}
                  </p>
                </div>

                {/* Barras detalle */}
                <div className="space-y-4" id="barras-container">
                  {singleResult.detalle &&
                    Object.entries(singleResult.detalle)
                      .sort(([, a], [, b]) => parseFloat(b) - parseFloat(a))
                      .map(([clase, porcentaje]) => {
                        const num = parseFloat(porcentaje);
                        let color =
                          clase === "verde"
                            ? "bg-green-500"
                            : clase === "maduro"
                            ? "bg-orange-400"
                            : "bg-red-500";

                        if (clase !== singleResult.estado) {
                          color = "bg-gray-300";
                        }

                        return (
                          <div
                            key={clase}
                            className="bg-gray-50 p-3 rounded-xl border border-gray-100"
                          >
                            <div className="flex justify-between text-sm font-bold text-gray-700 mb-2">
                              <span className="capitalize">{clase}</span>
                              <span>{porcentaje}</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                              <div
                                className={`${color} h-3 rounded-full bar-container`}
                                style={{ width: `${num}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                </div>
              </div>
            )}

            {/* Resultado multi */}
            {multiResultUrl && !loading && (
              <div id="result-multi" className="h-full">
                <div className="bg-gray-100 rounded-2xl p-2 h-full flex items-center justify-center border-2 border-gray-200 border-dashed">
                  <img
                    id="multi-result-img"
                    src={multiResultUrl}
                    alt="Resultado segmentación"
                    className="max-w-full max-h-[500px] object-contain rounded-xl shadow-sm"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default App
