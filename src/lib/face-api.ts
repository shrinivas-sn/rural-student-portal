// face-api.js wrapper — lazy-loaded only on the client. The vanilla app loaded
// models from a public CDN; we keep that to avoid committing model binaries.
const MODELS_URL = "https://justadudewhohacks.github.io/face-api.js/models";

let modelsLoadingPromise: Promise<typeof import("face-api.js")> | null = null;

export async function getFaceApi() {
  if (typeof window === "undefined") {
    throw new Error("face-api.js can only run in the browser");
  }
  if (!modelsLoadingPromise) {
    modelsLoadingPromise = (async () => {
      const faceapi = await import("face-api.js");
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODELS_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODELS_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODELS_URL),
        faceapi.nets.ssdMobilenetv1.loadFromUri(MODELS_URL),
        faceapi.nets.faceExpressionNet.loadFromUri(MODELS_URL),
      ]);
      return faceapi;
    })();
  }
  return modelsLoadingPromise;
}

export const FACE_MATCH_THRESHOLD = 0.6;
