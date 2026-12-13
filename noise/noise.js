
let audioContext;
let whiteNoise;
let started = false;

// ------------------------------
// fullscreen
// ------------------------------
function enterFullscreen() {
    if (!document.fullscreenEnabled) {
        return;
    }
    try {
        const promise = document.documentElement.requestFullscreen();

        if (promise && typeof promise.catch === "function") {
            promise.catch(() => {
                // Fullscreen non disponibile: continua normalmente
            });
        }
    } catch (error) {
        // Ignora eventuali errori
    }
}
// ------------------------------
// CANVAS
// ------------------------------
const canvas = document.getElementById("noise-canvas");
const ctx = canvas.getContext("2d");

let imageData;
let pixels;

const FPS = 30;
const FRAME_INTERVAL = 1000 / FPS;
let lastFrameTime = 0;

// ------------------------------
// CANVAS FUNCTIONS
// ------------------------------

function resizeCanvas() {
    const scale = 2;

    canvas.width = Math.ceil(window.innerWidth / scale);
    canvas.height = Math.ceil(window.innerHeight / scale);

    imageData = ctx.createImageData(canvas.width, canvas.height);
    pixels = imageData.data;
}

function generateNoise() {
    for (let i = 0; i < pixels.length; i += 4) {
        const value = Math.floor(Math.random() * 256);

        pixels[i] = value;
        pixels[i + 1] = value;
        pixels[i + 2] = value;
        pixels[i + 3] = 255;
    }

    ctx.putImageData(imageData, 0, 0);
}

function animateNoise(timestamp) {
    if (!started) return;

    requestAnimationFrame(animateNoise);

    if (timestamp - lastFrameTime < FRAME_INTERVAL) return;

    lastFrameTime = timestamp;
    generateNoise();
}

// ------------------------------
// AUDIO INITIALIZATION
// ------------------------------

async function startAudio() {

    try {
        if ("audioSession" in navigator) {navigator.audioSession.type = "playback";}

        const AudioContextClass = window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) {
            throw new Error("AudioContext not supported");
        }

        if (!window.isSecureContext) {
            throw new Error("HTTPS secure context required");
        }

        audioContext = new AudioContextClass();

        if (!audioContext.audioWorklet) {
            throw new Error("AudioWorklet unavailable");
        }

        const resumePromise = audioContext.resume();

        await audioContext.audioWorklet.addModule(
            "./white-noise-processor.js"
        );

        whiteNoise = new AudioWorkletNode(
            audioContext,
            "white-noise",
            {
                numberOfInputs: 0,
                numberOfOutputs: 1,
                outputChannelCount: [1]
            }
        );

        whiteNoise.connect(audioContext.destination);
        await resumePromise;

        if (audioContext.state !== "running") {
            throw new Error("AudioContext is not running");
        }

    } catch (error) {
        console.error(error);
    }
}


// ------------------------------
// START EXPERIENCE
// ------------------------------

async function startExperience() {
    if (started) return;
    started = true;
    enterFullscreen();
    startMessageDiv.remove();
    requestAnimationFrame(animateNoise);
    await startAudio();
}

// ------------------------------
// INITIALIZATION
// ------------------------------

resizeCanvas();

window.addEventListener("resize", resizeCanvas);

const touch = ("ontouchstart" in window) || (navigator.maxTouchPoints > 0);

const startMessageDiv = document.createElement("div");

startMessageDiv.id = "div-message";
startMessageDiv.textContent = touch ? "TAP" : "CLICK";

Object.assign(startMessageDiv.style, {
    position: "fixed",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    color: "#ffffff",
    fontFamily: "monospace",
    fontSize: "12px",
    zIndex: "1000"
});

document.body.appendChild(startMessageDiv);

// Start from a single user interaction.
function handleInteraction() {
    startExperience();
}

document.addEventListener("click", handleInteraction, { once: true });
document.addEventListener("touchstart", handleInteraction, { once: true });
document.addEventListener("keydown", handleInteraction, { once: true });