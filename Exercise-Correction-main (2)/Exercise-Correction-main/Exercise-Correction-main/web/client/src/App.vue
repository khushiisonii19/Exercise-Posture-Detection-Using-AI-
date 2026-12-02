<script setup>
import { RouterLink } from "vue-router";
</script>

<template>
    <div class="site-container">
        <!-- Navbar -->
        <nav>
            <RouterLink :to="{ name: 'Home' }" class="nav__header">
                <span class="logo-mark"><i class="fa-solid fa-person-running"></i></span>
                Formline
            </RouterLink>
            <div class="nav__links">
                <RouterLink :to="{ name: 'LiveCamera' }">Live coach</RouterLink>
                <RouterLink :to="{ name: 'VideoStreaming' }">Upload video</RouterLink>
            </div>
        </nav>

        <!-- Main Content -->
        <main>
            <!-- Page View -->
            <RouterView />
        </main>

        <!-- Footer -->
        <footer>
            <span>Move well. Train smart.</span>
            <span>Pose-powered exercise feedback</span>
        </footer>
    </div>
</template>

<style lang="scss">
body {
    .site-container {
        min-height: 100vh;
        display: flex;
        flex-direction: column;
    }

    nav {
        width: min(1120px, 90vw);
        margin: 1.5rem auto 2rem;
        display: flex;
        justify-content: space-between;
        align-items: center;

        .nav__header {
            display: flex;
            align-items: center;
            gap: 0.7rem;
            font-size: 1.35rem;
            font-family: var(--font-family);
            font-weight: 700;
            color: var(--ink);

            .logo-mark {
                display: grid;
                place-items: center;
                width: 2.3rem;
                height: 2.3rem;
                border-radius: 0.75rem;
                color: white;
                background: var(--coral);
            }
        }

        .nav__links {
            display: flex;
            gap: 1.5rem;
            font-size: 0.82rem;
            font-weight: 600;

            a { color: var(--muted); }
            .router-link-active { color: var(--ink); }
        }
    }

    main {
        margin-inline: auto;
        width: 90vw;
    }

    footer {
        margin-top: auto;
        margin-inline: auto;
        width: 90vw;
        border-top: 1px solid var(--line);
        padding: 1rem 0;
        display: flex;
        justify-content: space-between;
        color: var(--muted);
        font-size: 0.75rem;
    }
}

@media (max-width: 600px) {
    body nav .nav__links { gap: 0.75rem; }
    body footer { flex-direction: column; gap: 0.4rem; }
}
</style>
