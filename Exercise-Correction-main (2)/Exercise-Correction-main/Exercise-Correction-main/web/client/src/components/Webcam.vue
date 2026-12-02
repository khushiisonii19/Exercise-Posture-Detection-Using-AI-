<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from "vue";
import { PoseAnalyzer } from "../utils/poseAnalyzer";

const camera = ref(null);
const overlay = ref(null);
const selectedExercise = ref("squat");
const isRunning = ref(false);
const cameraError = ref("");
const feedback = ref("Position yourself in frame");
const feedbackKind = ref("neutral");
const repCount = ref(0);
const formScore = ref(0);
const poseDetected = ref(false);
const showAlert = ref(false);
const exerciseNames = { squat: "Squat", plank: "Plank", lunge: "Lunge", bicep_curl: "Bicep curl" };
const analyzer = new PoseAnalyzer();
let stream = null;
let pose = null;
let detectionFrame = null;
let lastAlert = 0;

const exerciseLabel = computed(() => exerciseNames[selectedExercise.value]);

const showWrongForm = (message) => {
    feedback.value = message;
    feedbackKind.value = "error";
    if (Date.now() - lastAlert > 4500) {
        showAlert.value = true;
        lastAlert = Date.now();
        window.setTimeout(() => (showAlert.value = false), 2800);
    }
};

const analyzePose = (results) => {
    const analysis = analyzer.analyze(results.poseLandmarks, selectedExercise.value);
    repCount.value = analysis.repCount;
    formScore.value = analysis.score;
    poseDetected.value = analysis.poseDetected;
    feedback.value = analysis.feedback;
    feedbackKind.value = analysis.kind;
    if (analysis.poseDetected && analysis.kind === "error") showWrongForm(analysis.feedback);
};

const drawPose = (results) => {
    const canvas = overlay.value;
    if (!canvas || !camera.value) return;
    canvas.width = camera.value.videoWidth || 640;
    canvas.height = camera.value.videoHeight || 480;
    const context = canvas.getContext("2d");
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (!results.poseLandmarks) return;
    context.fillStyle = feedbackKind.value === "error" ? "#f06c4e" : "#9ee5b4";
    results.poseLandmarks.forEach((point) => {
        if ((point.visibility ?? 1) < 0.4) return;
        context.beginPath();
        context.arc(point.x * canvas.width, point.y * canvas.height, 4, 0, Math.PI * 2);
        context.fill();
    });
};

const startCamera = async () => {
    cameraError.value = "";
    try {
        if (!navigator.mediaDevices?.getUserMedia) {
            throw new Error("camera-api");
        }
        if (!window.Pose) {
            throw new Error("pose-loader");
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } }, audio: false });
        camera.value.srcObject = stream;
        await camera.value.play();
        isRunning.value = true;
        await nextTick();
        pose = new window.Pose({ locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}` });
        pose.setOptions({ modelComplexity: 1, smoothLandmarks: true, minDetectionConfidence: 0.6, minTrackingConfidence: 0.6 });
        pose.onResults((results) => { analyzePose(results); drawPose(results); });
        const detect = async () => {
            if (!isRunning.value || !pose || !camera.value) return;
            try {
                await pose.send({ image: camera.value });
            } catch (error) {
                cameraError.value = "Pose detection stopped. Refresh the page and try the camera again.";
                stopCamera();
                return;
            }
            detectionFrame = requestAnimationFrame(detect);
        };
        detectionFrame = requestAnimationFrame(detect);
    } catch (error) {
        stream?.getTracks().forEach((track) => track.stop());
        stream = null;
        isRunning.value = false;
        if (error.message === "pose-loader") {
            cameraError.value = "Pose detector could not load. Check your internet connection and refresh the page.";
        } else if (error.message === "camera-api") {
            cameraError.value = "Camera needs a secure browser page (localhost or HTTPS).";
        } else if (error.name === "NotAllowedError") {
            cameraError.value = "Camera permission was blocked. Allow camera access in the browser and try again.";
        } else {
            cameraError.value = "Camera access is unavailable. Check browser permissions and try again.";
        }
    }
};

const stopCamera = () => {
    isRunning.value = false;
    if (detectionFrame) cancelAnimationFrame(detectionFrame);
    detectionFrame = null;
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    pose?.close?.();
    pose = null;
    analyzer.reset();
};

const changeExercise = () => {
    analyzer.setExercise(selectedExercise.value);
    repCount.value = 0;
    formScore.value = 0;
    poseDetected.value = false;
    feedback.value = "Position yourself in frame";
    feedbackKind.value = "neutral";
};

onBeforeUnmount(stopCamera);
</script>

<template>
    <section class="live-page">
        <div class="live-heading"><div><p class="eyebrow"><span></span> Live coach</p><h1>Find your <em>flow.</em></h1><p>Choose an exercise, step into frame, and let your form guide the session.</p></div><div class="connection"><span :class="{ online: isRunning }"></span>{{ isRunning ? "Camera connected" : "Camera paused" }}</div></div>
        <div class="coach-layout">
            <div class="camera-panel">
                <div class="camera-frame"><video ref="camera" muted playsinline></video><canvas ref="overlay"></canvas><div v-if="!isRunning" class="camera-empty"><i class="fa-solid fa-camera"></i><b>Ready when you are</b><span>Start your camera to see live feedback</span></div><div class="camera-label"><span class="live-dot"></span> LIVE POSE TRACKING</div><div v-if="isRunning" class="feedback-badge" :class="feedbackKind"><i class="fa-solid" :class="feedbackKind === 'error' ? 'fa-triangle-exclamation' : 'fa-circle-check'"></i>{{ feedback }}</div></div>
                <p v-if="cameraError" class="camera-error"><i class="fa-solid fa-circle-exclamation"></i>{{ cameraError }}</p>
                <div class="camera-controls"><button class="primary-action" @click="isRunning ? stopCamera() : startCamera()"><i class="fa-solid" :class="isRunning ? 'fa-stop' : 'fa-camera'"></i>{{ isRunning ? "End session" : "Start camera" }}</button><span><i class="fa-solid fa-lock"></i> Camera stays on this device</span></div>
            </div>
            <aside class="stats-panel"><div class="exercise-select"><p class="panel-label">EXERCISE</p><button v-for="(label, key) in exerciseNames" :key="key" :class="{ active: selectedExercise === key }" @click="selectedExercise = key; changeExercise()"><i class="fa-solid" :class="key === 'bicep_curl' ? 'fa-dumbbell' : 'fa-person-running'"></i>{{ label }}</button></div><div class="metrics"><div><span>REPS</span><b>{{ repCount.toString().padStart(2, '0') }}</b></div><div><span>FORM SCORE</span><b>{{ poseDetected ? formScore : '--' }}<small v-if="poseDetected">%</small></b></div></div><div class="tip"><i class="fa-solid fa-lightbulb"></i><div><b>Coach's note</b><p>{{ feedback }}</p></div></div></aside>
        </div>
        <Transition name="alert"><div v-if="showAlert" class="wrong-alert"><i class="fa-solid fa-triangle-exclamation"></i><div><b>Form adjustment</b><span>{{ feedback }}</span></div><button @click="showAlert = false"><i class="fa-solid fa-xmark"></i></button></div></Transition>
    </section>
</template>

<style lang="scss" scoped>
.live-page { max-width: 1120px; margin: 0 auto 5rem; }.eyebrow { color: var(--coral); text-transform: uppercase; letter-spacing: .12em; font-size: .7rem; font-weight: 700; margin: 0 0 1rem; }.eyebrow span { display: inline-block; width: 1.5rem; height: 2px; margin-right: .5rem; vertical-align: middle; background: var(--coral); }.live-heading { display: flex; justify-content: space-between; align-items: end; margin: 2rem 0; }.live-heading h1 { font-family: var(--display-family); font-size: clamp(2.8rem, 6vw, 5rem); letter-spacing: -.06em; line-height: .95; margin: 0; }.live-heading h1 em { color: var(--coral); font-style: normal; }.live-heading p:last-child { color: var(--muted); margin: 1rem 0 0; }.connection { display: flex; align-items: center; gap: .5rem; padding-bottom: .4rem; color: var(--muted); font-size: .8rem; }.connection span { width: .5rem; height: .5rem; border-radius: 50%; background: #adbab3; }.connection span.online { background: #50a779; box-shadow: 0 0 0 4px rgba(80,167,121,.14); }.coach-layout { display: grid; grid-template-columns: 1.5fr .7fr; gap: 1.2rem; }.camera-panel, .stats-panel { padding: 1rem; border: 1px solid var(--line); border-radius: 1rem; background: rgba(255,255,255,.6); }.camera-frame { position: relative; min-height: 29rem; overflow: hidden; border-radius: .65rem; background: #17322c; }.camera-frame video, .camera-frame canvas { width: 100%; height: 100%; min-height: 29rem; display: block; object-fit: cover; transform: scaleX(-1); }.camera-frame canvas { position: absolute; inset: 0; }.camera-empty { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; align-items: center; gap: .6rem; color: #d5e7db; }.camera-empty i { color: #8dc7a5; font-size: 2.2rem; margin-bottom: .6rem; }.camera-empty span { color: #9ebaae; font-size: .8rem; }.camera-label { position: absolute; top: 1rem; left: 1rem; display: flex; align-items: center; gap: .6rem; padding: .5rem .7rem; color: #dbeee1; font-size: .6rem; letter-spacing: .1em; border-radius: .4rem; background: rgba(23,50,44,.75); }.live-dot { width: .45rem; height: .45rem; border-radius: 50%; background: #ff785b; box-shadow: 0 0 0 4px rgba(255,120,91,.16); }.feedback-badge { position: absolute; bottom: 1rem; left: 1rem; display: flex; align-items: center; gap: .6rem; padding: .8rem 1rem; border-radius: .55rem; color: #18352b; background: #d8f0dd; font-weight: 700; font-size: .85rem; }.feedback-badge.error { color: #fff; background: var(--coral); }.camera-error { color: var(--coral); font-size: .8rem; }.camera-controls { display: flex; align-items: center; justify-content: space-between; padding: 1rem .2rem .2rem; }.primary-action { border: 0; padding: .9rem 1.2rem; border-radius: .6rem; color: white; background: var(--coral); font-weight: 700; cursor: pointer; }.primary-action i { margin-right: .5rem; }.camera-controls span { color: var(--muted); font-size: .7rem; }.camera-controls span i { margin-right: .3rem; }.panel-label { color: var(--muted); font-size: .65rem; letter-spacing: .12em; font-weight: 700; }.exercise-select { display: flex; flex-direction: column; gap: .5rem; }.exercise-select button { display: flex; align-items: center; gap: .7rem; padding: .8rem; border: 1px solid transparent; border-radius: .55rem; color: var(--muted); background: transparent; text-align: left; cursor: pointer; }.exercise-select button i { width: 1.2rem; color: var(--coral); text-align: center; }.exercise-select button.active { border-color: #f5b3a4; color: var(--ink); background: #fff5f2; font-weight: 700; }.metrics { display: grid; grid-template-columns: 1fr 1fr; gap: .6rem; margin: 2rem 0; padding-top: 1.3rem; border-top: 1px solid var(--line); }.metrics div { display: flex; flex-direction: column; gap: .4rem; }.metrics span { color: var(--muted); font-size: .6rem; letter-spacing: .08em; }.metrics b { font-family: var(--display-family); font-size: 2rem; }.metrics small { font-family: var(--font-family); font-size: .8rem; color: var(--coral); }.tip { display: flex; gap: .7rem; padding: .9rem; border-radius: .6rem; background: #e8f2ea; }.tip > i { color: #4e9d73; }.tip b { font-size: .8rem; }.tip p { margin: .35rem 0 0; color: var(--muted); font-size: .72rem; line-height: 1.4; }.wrong-alert { position: fixed; right: 2rem; bottom: 2rem; z-index: 5; display: flex; align-items: center; gap: .8rem; min-width: 17rem; padding: 1rem; color: white; border-radius: .7rem; background: var(--coral); box-shadow: 0 14px 35px rgba(240,108,78,.35); }.wrong-alert > i { font-size: 1.4rem; }.wrong-alert div { display: flex; flex-direction: column; gap: .2rem; }.wrong-alert span { font-size: .75rem; }.wrong-alert button { margin-left: auto; border: 0; color: white; background: transparent; cursor: pointer; }.alert-enter-active, .alert-leave-active { transition: all .25s ease; }.alert-enter-from, .alert-leave-to { opacity: 0; transform: translateY(1rem); }
@media (max-width: 760px) { .live-heading { align-items: start; flex-direction: column; gap: 1rem; }.coach-layout { grid-template-columns: 1fr; }.camera-frame, .camera-frame video, .camera-frame canvas { min-height: 20rem; }.wrong-alert { right: 1rem; bottom: 1rem; left: 1rem; } }
</style>
