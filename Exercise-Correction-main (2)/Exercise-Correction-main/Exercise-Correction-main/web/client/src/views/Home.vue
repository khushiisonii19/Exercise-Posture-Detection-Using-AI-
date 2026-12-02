<script setup>
const exercises = [
    { name: "Squat", icon: "fa-person", color: "orange" },
    { name: "Plank", icon: "fa-person-walking", color: "green" },
    { name: "Lunge", icon: "fa-shoe-prints", color: "blue" },
    { name: "Bicep curl", icon: "fa-dumbbell", color: "purple" },
];
</script>

<template>
    <div class="home">
        <section class="hero">
            <div class="hero__copy">
                <p class="eyebrow"><span></span> Your personal form coach</p>
                <h1>Train with<br /><em>confidence.</em></h1>
                <p class="hero__intro">Real-time movement feedback that helps every rep feel more intentional.</p>
                <div class="hero__actions">
                    <RouterLink :to="{ name: 'LiveCamera' }" class="primary-action"><i class="fa-solid fa-camera"></i> Start live session</RouterLink>
                    <RouterLink :to="{ name: 'VideoStreaming' }" class="secondary-action">Analyze a video <i class="fa-solid fa-arrow-right"></i></RouterLink>
                </div>
                <div class="hero__proof"><i class="fa-solid fa-shield-heart"></i><span>Private by design</span><i class="fa-solid fa-bolt"></i><span>Instant feedback</span></div>
            </div>
            <div class="hero__visual">
                <div class="visual-card">
                    <div class="visual-card__top"><span class="live-dot"></span> LIVE FORM CHECK <span>00:42</span></div>
                    <div class="pose-figure"><i class="fa-solid fa-person-running"></i><div class="scan-line"></div></div>
                    <div class="form-chip"><i class="fa-solid fa-circle-check"></i><span><b>Great form</b><small>Keep your chest proud</small></span></div>
                </div>
                <div class="stat-pill"><b>94%</b><span>form score</span></div>
            </div>
        </section>
        <section class="exercise-strip">
            <div><p class="eyebrow">Built for your movement</p><h2>Choose your focus</h2></div>
            <div class="exercise-list"><div v-for="exercise in exercises" :key="exercise.name" class="exercise-item" :class="exercise.color"><i class="fa-solid" :class="exercise.icon"></i><span>{{ exercise.name }}</span><i class="fa-solid fa-arrow-up-right-from-square arrow"></i></div></div>
        </section>
    </div>
</template>

<style lang="scss" scoped>
.home { max-width: 1120px; margin: 0 auto 5rem; }
.hero { min-height: 55vh; display: grid; grid-template-columns: 0.95fr 1fr; align-items: center; gap: 4rem; }
.eyebrow { color: var(--coral); text-transform: uppercase; letter-spacing: 0.12em; font-size: 0.7rem; font-weight: 700; margin: 0 0 1.2rem; }
.eyebrow span { display: inline-block; width: 1.5rem; height: 2px; margin-right: 0.5rem; vertical-align: middle; background: var(--coral); }
h1 { font-family: var(--display-family); font-size: clamp(3.5rem, 7vw, 6.6rem); line-height: 0.92; letter-spacing: -0.06em; margin: 0; }
h1 em { color: var(--coral); font-style: normal; }
.hero__intro { max-width: 25rem; margin: 1.5rem 0 2rem; color: var(--muted); line-height: 1.7; }
.hero__actions { display: flex; align-items: center; gap: 1.3rem; flex-wrap: wrap; }
.primary-action, .secondary-action { padding: 0.95rem 1.2rem; border-radius: 0.65rem; font-weight: 700; font-size: 0.85rem; }
.primary-action { color: white; background: var(--coral); box-shadow: 0 12px 24px rgba(240,108,78,.23); }
.secondary-action { color: var(--ink); }.secondary-action i { margin-left: 0.5rem; color: var(--coral); }
.hero__proof { display: flex; gap: 0.55rem; align-items: center; color: var(--muted); font-size: 0.7rem; margin-top: 2.5rem; }.hero__proof i:nth-of-type(2) { margin-left: 0.8rem; }.hero__proof i { color: #64a984; }
.hero__visual { position: relative; min-height: 28rem; display: grid; place-items: center; }
.visual-card { position: relative; width: min(100%, 28rem); height: 25rem; overflow: hidden; border-radius: 1.3rem; background: #203d36; box-shadow: 0 24px 60px rgba(23,34,31,.2); }
.visual-card__top { display: flex; justify-content: space-between; padding: 1.1rem 1.3rem; color: #d8e7dc; font-size: 0.65rem; letter-spacing: 0.1em; }.live-dot { width: 0.45rem; height: 0.45rem; margin-right: auto; border-radius: 50%; background: #ff785b; box-shadow: 0 0 0 4px rgba(255,120,91,.16); }
.pose-figure { position: absolute; inset: 3rem 0 0; display: grid; place-items: center; color: #d4e9dc; font-size: 14rem; opacity: .88; }.pose-figure i { filter: drop-shadow(0 0 22px rgba(161,224,186,.32)); }.scan-line { position: absolute; inset: 20% 0 auto; height: 1px; background: #9ee5b4; box-shadow: 0 0 12px #9ee5b4; animation: scan 3s ease-in-out infinite; }
.form-chip { position: absolute; left: 1.2rem; bottom: 1.2rem; display: flex; gap: 0.75rem; align-items: center; padding: 0.75rem 1rem; border-radius: 0.7rem; color: #e2f4e5; background: rgba(35,66,57,.9); }.form-chip i { color: #8de0a5; font-size: 1.4rem; }.form-chip span { display: flex; flex-direction: column; gap: .2rem; }.form-chip small { color: #a9c5b0; }
.stat-pill { position: absolute; right: -1rem; top: 4rem; display: flex; flex-direction: column; padding: 1rem 1.3rem; color: white; background: var(--coral); border-radius: 0.9rem; box-shadow: 0 12px 25px rgba(240,108,78,.3); }.stat-pill b { font-family: var(--display-family); font-size: 2rem; line-height: 1; }.stat-pill span { font-size: .7rem; margin-top: .3rem; }
.exercise-strip { border-top: 1px solid var(--line); padding-top: 2.5rem; display: grid; grid-template-columns: 0.7fr 1.3fr; gap: 3rem; align-items: start; }.exercise-strip h2 { font-family: var(--display-family); font-size: 2rem; margin: 0; }.exercise-list { display: grid; grid-template-columns: 1fr 1fr; gap: .8rem; }.exercise-item { display: flex; align-items: center; gap: .8rem; padding: 1rem; border-radius: .7rem; color: var(--ink); background: rgba(255,255,255,.58); font-weight: 600; }.exercise-item > i:first-child { color: var(--coral); }.exercise-item.green > i:first-child { color: #55a878; }.exercise-item.blue > i:first-child { color: #639cb1; }.exercise-item.purple > i:first-child { color: #9476b6; }.exercise-item .arrow { margin-left: auto; color: var(--muted); font-size: .7rem; }
@keyframes scan { 0%,100% { transform: translateY(0); opacity: .3; } 50% { transform: translateY(14rem); opacity: 1; } }
@media (max-width: 760px) { .hero { grid-template-columns: 1fr; gap: 2rem; padding-top: 2rem; }.hero__visual { min-height: 25rem; }.exercise-strip { grid-template-columns: 1fr; gap: 1.5rem; } }
@media (max-width: 430px) { .exercise-list { grid-template-columns: 1fr; } .hero__actions { gap: .5rem; } }
</style>
