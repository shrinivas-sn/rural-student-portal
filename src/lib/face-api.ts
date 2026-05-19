// face-api.js wrapper — lazy-loaded only on the client.
// Split into two loaders so the attendance page never pays for the extra
// expression / SSD models that only the Mood Monitor needs.
const MODELS_URL = "https://justadudewhohacks.github.io/face-api.js/models";

type FaceApi = typeof import("face-api.js");

let attendancePromise: Promise<FaceApi> | null = null;
let moodPromise: Promise<FaceApi> | null = null;

function ensureBrowser() {
  if (typeof window === "undefined") {
    throw new Error("face-api.js can only run in the browser");
  }
}

/** Loads ONLY the 3 models needed for attendance face recognition. */
export async function getAttendanceFaceApi() {
  ensureBrowser();
  if (!attendancePromise) {
    attendancePromise = (async () => {
      const faceapi = await import("face-api.js");
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODELS_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODELS_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODELS_URL),
      ]);
      return faceapi;
    })();
  }
  return attendancePromise;
}

/** Loads all 5 models — used by Mood Monitor for expression detection. */
export async function getMoodFaceApi() {
  ensureBrowser();
  if (!moodPromise) {
    moodPromise = (async () => {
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
  return moodPromise;
}

/** Backwards-compatible alias — defaults to the full set for any older callers. */
export const getFaceApi = getMoodFaceApi;

export const FACE_MATCH_THRESHOLD = 0.6;
