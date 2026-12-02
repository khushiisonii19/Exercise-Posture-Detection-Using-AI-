const LANDMARKS = {
    LEFT_SHOULDER: 11,
    RIGHT_SHOULDER: 12,
    LEFT_ELBOW: 13,
    RIGHT_ELBOW: 14,
    LEFT_WRIST: 15,
    RIGHT_WRIST: 16,
    LEFT_HIP: 23,
    RIGHT_HIP: 24,
    LEFT_KNEE: 25,
    RIGHT_KNEE: 26,
    LEFT_ANKLE: 27,
    RIGHT_ANKLE: 28,
};

const MIN_VISIBILITY = 0.5;
const MIN_SCORE = 0.5;
const MIN_REP_INTERVAL = 700;
const SMOOTHING = 0.35;

export const calculateAngle = (a, b, c) => {
    if (!a || !b || !c) return null;
    const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
    const degrees = Math.abs((radians * 180) / Math.PI);
    return Math.round(degrees > 180 ? 360 - degrees : degrees);
};

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const average = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
const penalty = (value, tolerance, maximum) => clamp((Math.abs(value) - tolerance) / maximum, 0, 1);

const finiteLandmark = (point) => point && Number.isFinite(point.x) && Number.isFinite(point.y);

export const smoothLandmarks = (previous, landmarks) => {
    if (!previous) return landmarks.map((point) => ({ ...point }));
    return landmarks.map((point, index) => {
        const oldPoint = previous[index];
        if (!finiteLandmark(point) || !finiteLandmark(oldPoint)) return { ...point };
        return {
            ...point,
            x: oldPoint.x + (point.x - oldPoint.x) * SMOOTHING,
            y: oldPoint.y + (point.y - oldPoint.y) * SMOOTHING,
            z: Number.isFinite(point.z) && Number.isFinite(oldPoint.z)
                ? oldPoint.z + (point.z - oldPoint.z) * SMOOTHING
                : point.z,
        };
    });
};

const visible = (points, names) => names.every((name) => {
    const point = points[LANDMARKS[name]];
    return finiteLandmark(point) && (point.visibility ?? 1) >= MIN_VISIBILITY && (point.presence ?? 1) >= MIN_SCORE;
});

const side = (points, prefix) => ({
    shoulder: points[LANDMARKS[`${prefix}_SHOULDER`]],
    elbow: points[LANDMARKS[`${prefix}_ELBOW`]],
    wrist: points[LANDMARKS[`${prefix}_WRIST`]],
    hip: points[LANDMARKS[`${prefix}_HIP`]],
    knee: points[LANDMARKS[`${prefix}_KNEE`]],
    ankle: points[LANDMARKS[`${prefix}_ANKLE`]],
});

const sideVisibility = (points, prefix, names) => average(names.map((name) => {
    const point = points[LANDMARKS[`${prefix}_${name}`]];
    return point?.visibility ?? 0;
}));

const bestSide = (points, names) => sideVisibility(points, "LEFT", names) >= sideVisibility(points, "RIGHT", names) ? "LEFT" : "RIGHT";

const postureScore = (values) => Math.round(clamp(100 - values.reduce((sum, value) => sum + value, 0), 0, 100));

export class PoseAnalyzer {
    constructor() {
        this.reset();
    }

    reset() {
        this.previousLandmarks = null;
        this.exercise = null;
        this.state = "start";
        this.repCount = 0;
        this.score = 0;
        this.lastRepAt = 0;
        this.smoothedAngles = {};
        this.plankStartedAt = null;
        this.hasStartedMovement = false;
    }

    setExercise(exercise) {
        if (this.exercise !== exercise) {
            this.exercise = exercise;
            this.reset();
            this.exercise = exercise;
        }
    }

    smoothAngle(name, value) {
        if (value === null) return null;
        const previous = this.smoothedAngles[name];
        const smoothed = previous === undefined ? value : previous + (value - previous) * 0.28;
        this.smoothedAngles[name] = smoothed;
        return smoothed;
    }

    result(score, feedback, kind, details = {}) {
        this.score = this.score === 0 ? score : this.score + (score - this.score) * 0.2;
        return {
            repCount: this.repCount,
            score: Math.round(clamp(this.score, 0, 100)),
            feedback,
            kind,
            state: this.state,
            poseDetected: true,
            ...details,
        };
    }

    missing() {
        this.score = 0;
        this.plankStartedAt = null;
        return {
            repCount: this.repCount,
            score: 0,
            feedback: "Move into frame so your full body is visible",
            kind: "neutral",
            state: "waiting",
            poseDetected: false,
        };
    }

    analyze(rawLandmarks, exercise) {
        this.setExercise(exercise);
        if (!Array.isArray(rawLandmarks) || rawLandmarks.length < 33) return this.missing();
        const points = smoothLandmarks(this.previousLandmarks, rawLandmarks);
        this.previousLandmarks = points;
        if (exercise === "squat") return this.detectSquat(points);
        if (exercise === "lunge") return this.detectLunge(points);
        if (exercise === "bicep_curl") return this.detectBicepCurl(points);
        if (exercise === "plank") return this.detectPlank(points);
        return this.missing();
    }

    detectSquat(points) {
        const prefix = bestSide(points, ["HIP", "KNEE", "ANKLE"]);
        const joints = side(points, prefix);
        if (!visible(points, [`${prefix}_HIP`, `${prefix}_KNEE`, `${prefix}_ANKLE`, `${prefix}_SHOULDER`])) return this.missing();
        const knee = this.smoothAngle("squat-knee", calculateAngle(joints.hip, joints.knee, joints.ankle));
        const torso = calculateAngle(joints.shoulder, joints.hip, joints.knee);
        if (knee === null) return this.missing();
        if (this.state === "start" && knee >= 150) this.state = "up";
        if (this.state === "up" && knee <= 130) {
            this.state = "down";
            this.hasStartedMovement = true;
        }
        if (this.state === "down" && knee >= 150) {
            if (Date.now() - this.lastRepAt >= MIN_REP_INTERVAL) {
                this.repCount += 1;
                this.lastRepAt = Date.now();
            }
            this.state = "up";
        }
        const depthPenalty = knee > 130 && this.state === "down" ? penalty(knee - 130, 0, 20) * 35 : 0;
        const backPenalty = penalty(Math.abs(180 - torso), 18, 35) * 35;
        const score = postureScore([depthPenalty, backPenalty]);
        const ready = !this.hasStartedMovement;
        return this.result(ready ? Math.min(score, 60) : score, ready ? "Stand tall, then squat down to begin" : score >= 85 ? "Great form - keep your chest up" : knee > 130 ? "Go a little lower to complete the squat" : "Keep your back and knees aligned", ready || score >= 70 ? "good" : "error", { angle: Math.round(knee) });
    }

    detectLunge(points) {
        const prefix = bestSide(points, ["HIP", "KNEE", "ANKLE"]);
        const joints = side(points, prefix);
        if (!visible(points, [`${prefix}_HIP`, `${prefix}_KNEE`, `${prefix}_ANKLE`, `${prefix}_SHOULDER`])) return this.missing();
        const knee = this.smoothAngle("lunge-knee", calculateAngle(joints.hip, joints.knee, joints.ankle));
        const torso = calculateAngle(joints.shoulder, joints.hip, joints.knee);
        if (knee === null) return this.missing();
        if (this.state === "start" && knee >= 150) this.state = "up";
        if (this.state === "up" && knee <= 130) {
            this.state = "down";
            this.hasStartedMovement = true;
        }
        if (this.state === "down" && knee >= 150) {
            if (Date.now() - this.lastRepAt >= MIN_REP_INTERVAL) {
                this.repCount += 1;
                this.lastRepAt = Date.now();
            }
            this.state = "up";
        }
        const bendPenalty = knee > 130 && this.state === "down" ? penalty(knee - 130, 0, 20) * 35 : 0;
        const kneeAlignmentPenalty = penalty(Math.abs(joints.knee.x - joints.ankle.x), 0.06, 0.16) * 30;
        const torsoPenalty = penalty(Math.abs(180 - torso), 20, 35) * 25;
        const score = postureScore([bendPenalty, kneeAlignmentPenalty, torsoPenalty]);
        const ready = !this.hasStartedMovement;
        const feedbackText = ready ? "Stand tall, then step down to begin" : score >= 85 ? "Great form - drive through your front foot" : knee > 130 ? "Bend your front knee to complete the lunge" : "Keep your front knee aligned";
        return this.result(ready ? Math.min(score, 60) : score, feedbackText, ready || score >= 70 ? "good" : "error", { angle: Math.round(knee) });
    }

    detectBicepCurl(points) {
        const prefix = bestSide(points, ["SHOULDER", "ELBOW", "WRIST"]);
        const joints = side(points, prefix);
        if (!visible(points, [`${prefix}_SHOULDER`, `${prefix}_ELBOW`, `${prefix}_WRIST`])) return this.missing();
        const elbow = this.smoothAngle("curl-elbow", calculateAngle(joints.shoulder, joints.elbow, joints.wrist));
        if (elbow === null) return this.missing();
        if (this.state === "start" && elbow >= 145) this.state = "down";
        if (this.state === "down" && elbow <= 65) {
            this.state = "up";
            this.hasStartedMovement = true;
        }
        if (this.state === "up" && elbow >= 145) {
            if (Date.now() - this.lastRepAt >= MIN_REP_INTERVAL) {
                this.repCount += 1;
                this.lastRepAt = Date.now();
            }
            this.state = "down";
        }
        const extensionPenalty = this.state === "up" ? penalty(elbow, 0, 25) * 30 : penalty(145 - elbow, 0, 35) * 25;
        const shoulderPenalty = penalty(Math.abs(joints.elbow.x - joints.shoulder.x), 0.18, 0.3) * 35;
        const score = postureScore([extensionPenalty, shoulderPenalty]);
        const ready = !this.hasStartedMovement;
        return this.result(ready ? Math.min(score, 60) : score, ready ? "Extend your arm, then curl to begin" : score >= 85 ? "Great curl - keep your elbow still" : "Keep your elbow close to your body", ready || score >= 70 ? "good" : "error", { angle: Math.round(elbow) });
    }

    detectPlank(points) {
        const prefix = bestSide(points, ["SHOULDER", "HIP", "ANKLE"]);
        const joints = side(points, prefix);
        if (!visible(points, [`${prefix}_SHOULDER`, `${prefix}_HIP`, `${prefix}_ANKLE`])) return this.missing();
        const bodyAngle = this.smoothAngle("plank-body", calculateAngle(joints.shoulder, joints.hip, joints.ankle));
        const shoulderWidth = Math.max(distance(points[LANDMARKS.LEFT_SHOULDER], points[LANDMARKS.RIGHT_SHOULDER]), 0.08);
        const bodyLength = Math.max(distance(joints.shoulder, joints.ankle), 0.08);
        const bodyDx = joints.ankle.x - joints.shoulder.x;
        const bodyDy = joints.ankle.y - joints.shoulder.y;
        const crossProduct = (joints.ankle.x - joints.shoulder.x) * (joints.shoulder.y - joints.hip.y)
            - (joints.shoulder.x - joints.hip.x) * (joints.ankle.y - joints.shoulder.y);
        const hipDeviation = Math.abs(crossProduct) / bodyLength / shoulderWidth;
        const projection = ((joints.hip.x - joints.shoulder.x) * bodyDx + (joints.hip.y - joints.shoulder.y) * bodyDy) / (bodyLength * bodyLength);
        const expectedHipY = joints.shoulder.y + clamp(projection, 0, 1) * bodyDy;
        if (bodyAngle >= 155 && hipDeviation <= 0.35) {
            if (!this.plankStartedAt) this.plankStartedAt = Date.now();
            this.state = "holding";
        } else {
            this.plankStartedAt = null;
            this.state = "invalid";
        }
        const alignmentPenalty = penalty(Math.abs(180 - bodyAngle), 8, 50) * 65;
        const hipPenalty = penalty(hipDeviation, 0.18, 0.45) * 35;
        const score = postureScore([alignmentPenalty, hipPenalty]);
        const holdSeconds = this.plankStartedAt ? Math.floor((Date.now() - this.plankStartedAt) / 1000) : 0;
        const feedbackText = score >= 85 ? `Strong plank${holdSeconds ? ` - ${holdSeconds}s hold` : ""}` : joints.hip.y > expectedHipY ? "Lift your hips into a straight line" : "Lower your hips into a straight line";
        return this.result(score, feedbackText, score >= 70 ? "good" : "error", { angle: Math.round(bodyAngle), holdSeconds });
    }
}

export { LANDMARKS };
