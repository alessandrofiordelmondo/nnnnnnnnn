
let audioContext;
let whiteNoise;
let lowPassFilter;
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

const canvas = document.getElementById("brown-canvas");
const ctx = canvas.getContext("2d");

let grainCanvas;
let grainCtx;
let imageData;
let pixels;

const FPS = 30;
const FRAME_INTERVAL = 1000 / FPS;

let lastFrameTime = 0;


// ------------------------------
// CANVAS INITIALIZATION
// ------------------------------

function resizeCanvas() {

    const scale = 2;

    canvas.width = Math.ceil(window.innerWidth / scale);
    canvas.height = Math.ceil(window.innerHeight / scale);

    imageData = ctx.createImageData(
        canvas.width,
        canvas.height
    );

    pixels = imageData.data;

    grainCanvas = document.createElement("canvas");
    grainCanvas.width = canvas.width;
    grainCanvas.height = canvas.height;

    grainCtx = grainCanvas.getContext("2d");

}


// ------------------------------
// MOVING BLURRED CLOUDS
// ------------------------------

function drawCloud(x, y, radius, intensity) {

    ctx.save();

    // ctx.filter = "blur(30px)";
    // ctx.filter = `blur(${w * 0.04}px)`;
    // ctx.filter = `blur(${canvas.width * 0.08}px)`;
    ctx.filter = `blur(${Math.max(canvas.width, canvas.height) * 0.08}px)`;

    const gradient = ctx.createRadialGradient(
        x, y, 0,
        x, y, radius
    );

    gradient.addColorStop(0, `rgba(100, 8, 20, ${intensity})`);
    gradient.addColorStop(0.5, `rgba(65, 3, 12, ${intensity * 0.5})`);
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.fillStyle = gradient;

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}


// ------------------------------
// GRAIN GENERATION
// ------------------------------

function generateGrain() {

    for (let i = 0; i < pixels.length; i += 4) {

        const value = Math.random() * 255;

        pixels[i] = value;
        pixels[i + 1] = value;
        pixels[i + 2] = value;
        pixels[i + 3] = 255;
    }

    grainCtx.putImageData(imageData, 0, 0);
}


// ------------------------------
// VISUAL GENERATION
// ------------------------------

function generateBrownVisual(timestamp) {

    const t = timestamp * 0.00015;

    const w = canvas.width;
    const h = canvas.height;

    const mSize = Math.max(w, h);

    // Black background
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);


    // Cloud 1
    drawCloud(
        w * (0.5 + 0.25 * Math.sin(t)),
        h * (0.5 + 0.2 * Math.cos(t * 0.7)),
        // w * 0.45,
        mSize * 1.5,
        0.5
    );


    // // Cloud 2
    // drawCloud(
    //     w * (0.5 + 0.3 * Math.cos(t * 0.6 + 2)),
    //     h * (0.5 + 0.3 * Math.sin(t * 0.8 + 1)),
    //     // w * 0.35,
    //     mSize * 1,
    //     0.5
    // );


    // // Cloud 3
    // drawCloud(
    //     w * (0.5 + 0.35 * Math.sin(t * 0.4 + 4)),
    //     h * (0.5 + 0.25 * Math.cos(t * 0.5 + 3)),
    //     // w * 0.25,
    //     mSize * 0.4,
    //     0.4
    // );


    // Fine grain
    generateGrain();

    ctx.save();

    ctx.globalAlpha = 0.09;

    ctx.drawImage(grainCanvas, 0, 0);

    ctx.restore();
}


// ------------------------------
// ANIMATION LOOP
// ------------------------------

function animateBrownVisual(timestamp) {

    if (!started) return;

    requestAnimationFrame(animateBrownVisual);

    if (timestamp - lastFrameTime < FRAME_INTERVAL) return;

    lastFrameTime = timestamp;

    generateBrownVisual(timestamp);
}


// ------------------------------
// AUDIO INITIALIZATION
// ------------------------------

async function startAudio() {

    try {

        if ("audioSession" in navigator) {
            navigator.audioSession.type = "playback";
        }

        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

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

        // Resume immediately, within the user interaction.
        const resumePromise = audioContext.resume();

        // Load White Noise generator
        await audioContext.audioWorklet.addModule(
            "../noise/white-noise-processor.js"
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

        // Create low-pass filter
        lowPassFilter = audioContext.createBiquadFilter();

        lowPassFilter.type = "lowpass";

        lowPassFilter.frequency.value = 150;
        lowPassFilter.Q.value = 0.707;

        // Connect audio graph
        whiteNoise.connect(lowPassFilter);
        lowPassFilter.connect(audioContext.destination);

        await resumePromise;

        if (audioContext.state !== "running") {
            throw new Error("AudioContext is not running");
        }

        console.log("Brown Noise started");

    } catch (error) {

        console.error("Audio initialization error:", error);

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

    // Start visual generation
    requestAnimationFrame(animateBrownVisual);

    // Start audio generation
    await startAudio();
}


// ------------------------------
// INITIALIZATION
// ------------------------------

// Initialize Canvas
resizeCanvas();
window.addEventListener("resize", resizeCanvas);


// Detect touch devices
const touch =
    ("ontouchstart" in window) ||
    (navigator.maxTouchPoints > 0);


// Create initial message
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


// Start from a single user interaction
function handleInteraction() {
    startExperience();
}

document.addEventListener("click", handleInteraction, { once: true });
document.addEventListener("touchstart", handleInteraction, { once: true });
document.addEventListener("keydown", handleInteraction, { once: true });
