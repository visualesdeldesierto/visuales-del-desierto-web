import { controlarObras } from "/portales/seguimiento.mjs";

(() => {
  "use strict";
  const els = {
    intro: document.querySelector("#intro"), start: document.querySelector("#start-button"),
    retry: document.querySelector("#retry-button"), copy: document.querySelector("#intro-copy"),
    status: document.querySelector("#status-card"), statusText: document.querySelector("#status-text"),
    artwork: document.querySelector("#artwork-card"), scene: document.querySelector("#ar-scene")
  };
  const portales = [];

  function setStatus(message, state = "info") {
    els.status.hidden = false;
    els.status.dataset.state = state;
    els.statusText.textContent = message;
  }

  function cameraErrorMessage(error) {
    const name = error?.name || "";
    if (name === "NotAllowedError" || name === "PermissionDeniedError") return "La cámara está bloqueada. Actívala en los permisos del navegador e inténtalo de nuevo.";
    if (name === "NotFoundError" || name === "DevicesNotFoundError") return "No encontramos una cámara disponible en este dispositivo.";
    if (!navigator.mediaDevices?.getUserMedia) return "Abre este enlace en Safari o Chrome para permitir el uso de la cámara.";
    if (!window.isSecureContext && location.hostname !== "localhost") return "La cámara necesita una conexión HTTPS segura.";
    return "No pudimos iniciar la cámara. Revisa los permisos y vuelve a intentarlo.";
  }

  function montarObra(obra, indice) {
    const video = document.createElement("video");
    video.id = "video-" + obra.id;
    video.muted = video.defaultMuted = video.playsInline = video.loop = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.crossOrigin = "anonymous";
    video.preload = indice === 0 ? "auto" : "metadata";
    video.src = obra.video;
    document.querySelector("a-assets").appendChild(video);

    const ancla = document.createElement("a-entity");
    ancla.id = obra.id;
    ancla.setAttribute("mindar-image-target", "targetIndex: " + indice);
    const plano = document.createElement("a-plane");
    plano.setAttribute("visible", false);
    plano.setAttribute("width", 1);
    plano.setAttribute("height", obra.alto / obra.ancho);
    plano.setAttribute("position", "0 0 0");
    plano.setAttribute("material", "shader: flat; src: #" + video.id);
    ancla.appendChild(plano);
    // Los efectos se montan como hermanos del plano en coordenadas del marco.
    const efectos = document.createElement("a-entity");
    efectos.className = "efectos";
    ancla.appendChild(efectos);
    els.scene.appendChild(ancla);
    return { obra, video, ancla, plano, efectos };
  }

  function buscar() {
    els.artwork.hidden = true;
    setStatus("Apunta a cualquier marco");
  }

  function mostrar({ obra }) {
    els.artwork.querySelector(".eyebrow").textContent = obra.id.replace("-", " ");
    els.artwork.querySelector("h2").textContent = obra.titulo;
    els.artwork.hidden = false;
    els.status.hidden = true;
  }

  function fallo(mensaje) {
    if (els.intro.hidden) setStatus(mensaje, "error");
    else {
      els.copy.textContent = mensaje;
      els.start.after(els.retry);
    }
    els.start.hidden = true;
    els.retry.hidden = false;
  }

  async function configurar() {
    const respuesta = await fetch("/portales/obras.json", { cache: "no-cache" });
    if (!respuesta.ok) throw Error("Catálogo");
    const { targets, obras } = await respuesta.json();
    if (!obras.length || !window.AFRAME?.systems["mindar-image-system"]) throw Error("WebAR");
    if (!els.scene.hasLoaded) {
      await new Promise(resolve => els.scene.addEventListener("loaded", resolve, { once: true }));
    }
    els.scene.setAttribute("mindar-image", {
      imageTargetSrc: targets, autoStart: false, uiLoading: "no", uiScanning: "no", uiError: "no",
      maxTrack: 1, warmupTolerance: 4, missTolerance: 5
    });
    portales.push(...obras.map(montarObra));
    startExperience();
  }

  function pedirGesto(mensaje) {
    els.intro.hidden = false;
    els.status.hidden = true;
    els.copy.textContent = mensaje;
    els.start.hidden = false;
  }

  function startExperience() {
    if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
      fallo(cameraErrorMessage());
      return;
    }
    els.copy.textContent = "Permite el acceso a la cámara.";
    try {
      // MindAR solicita directamente la cámara trasera y comparte el flujo entre obras.
      const sistema = els.scene.systems["mindar-image-system"];
      sistema.start();
      const camara = sistema.video;
      camara.muted = true;
      camara.playsInline = true;
      let listo = false;
      function avanzar() {
        if (!listo || camara.paused || !els.retry.hidden) return;
        els.intro.hidden = true;
        buscar();
      }
      els.scene.addEventListener("arReady", () => {
        listo = true;
        controlarObras(portales, mostrar, buscar, setStatus);
        avanzar();
      }, { once: true });
      function activarVista() {
        els.start.hidden = true;
        els.copy.textContent = "Preparando reconocimiento…";
        camara.play().catch(() => {
          if (camara.paused && els.retry.hidden) pedirGesto("Toca Activar cámara para continuar.");
        });
      }
      camara.addEventListener("loadedmetadata", activarVista, { once: true });
      els.start.addEventListener("click", activarVista);
      camara.addEventListener("playing", () => {
        els.start.hidden = true;
        if (!els.intro.hidden) avanzar();
      });
    } catch (error) {
      fallo(cameraErrorMessage(error));
    }
  }

  els.retry.addEventListener("click", () => location.reload());
  els.scene.addEventListener("arError", () => {
    fallo("Revisa el permiso de cámara de este sitio en Safari o Chrome y vuelve a intentar.");
  });
  configurar().catch(() => fallo("No se pudo preparar el portal. Comprueba la conexión y vuelve a intentar."));
})();
