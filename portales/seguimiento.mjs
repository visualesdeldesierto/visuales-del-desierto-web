// MindAR confirma altas y bajas tras su tolerancia de fotogramas.
export function controlarObras(portales, mostrar, buscar, aviso) {
  let activa = null;
  let sesion = 0;
  let reintento;
  const vigente = token => token === sesion && activa && !document.hidden;

  function perder(obra) {
    if (!activa || obra !== activa) return;
    sesion++;
    clearTimeout(reintento);
    activa = null;
    obra.video.pause();
    obra.plano.setAttribute("visible", false);
    buscar();
  }

  async function iniciar(obra, token, intento = 0) {
    if (!vigente(token)) return;
    const { video, plano } = obra;
    try {
      if (video.error) video.load();
      video.currentTime = 0;
      await video.play();
      if (!vigente(token)) return;
      plano.setAttribute("visible", true);
      mostrar(obra);
    } catch (error) {
      if (!vigente(token)) return;
      if (error.name === "NotAllowedError") {
        aviso("El navegador bloqueó la reproducción. Toca la pantalla para continuar.", true);
      } else if (intento < 3 && error.name !== "NotSupportedError") {
        reintento = setTimeout(() => iniciar(obra, token, intento + 1), 350 * 2 ** intento);
      } else {
        aviso("No se pudo cargar la obra. Revisa tu conexión y vuelve a encuadrarla.", true);
      }
    }
  }

  function detectar(obra) {
    if (activa === obra || document.hidden) return;
    perder(activa);
    activa = obra;
    aviso("Abriendo el portal…");
    void iniciar(obra, ++sesion);
  }

  for (const obra of portales) {
    const { ancla, video } = obra;
    ancla.addEventListener("targetFound", () => detectar(obra));
    ancla.addEventListener("targetLost", () => perder(obra));
    video.addEventListener("playing", () => {
      if (activa !== obra || document.hidden) video.pause();
      else if (obra.plano.object3D?.visible) mostrar(obra);
    });
    video.addEventListener("waiting", () => {
      if (activa === obra) aviso("Cargando obra…");
    });
    video.addEventListener("error", () => {
      if (activa === obra) {
        obra.plano.setAttribute("visible", false);
        aviso("No se pudo cargar la obra. Vuelve a encuadrarla.", true);
      }
    });
  }

  function comprobar() {
    if (activa && (document.hidden || !activa.ancla.object3D?.visible)) perder(activa);
    if (!activa && !document.hidden) {
      const visible = portales.find(obra => obra.ancla.object3D?.visible);
      if (visible) detectar(visible);
    }
  }

  document.addEventListener("visibilitychange", comprobar);
  window.addEventListener("pagehide", () => perder(activa));
  // Algunos navegadores suspenden la reproducción hasta el siguiente gesto.
  document.addEventListener("click", () => {
    if (activa?.video.paused && activa.ancla.object3D?.visible) {
      clearTimeout(reintento);
      void iniciar(activa, ++sesion);
    }
  });
  window.setInterval(comprobar, 200);
}
