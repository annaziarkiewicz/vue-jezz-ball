import { ref, watch, type Ref } from 'vue'

import type { useGame } from '@/composables/useGame'

import type { GameOverlay } from '@/types/jezzBall'

export const useAnnouncements = (game: ReturnType<typeof useGame>, overlay: Ref<GameOverlay>) => {
    const { hasStartedGame, mode, paused, state } = game
    const gameAnnouncement = ref('')

    watch(
        [
            hasStartedGame,
            overlay,
            paused,
            mode,
            () => state.value.lives.current,
            () => state.value.level
        ],
        (current, previous) => {
            const [started, message, stopped, direction, lives, level] = current
            const [wasStarted, previousMessage, wasPaused, previousDirection, , previousLevel] = previous

            if (message === 'lost' || message === 'input') {
                gameAnnouncement.value = `Game over. Score: ${state.value.score}.`
            } else if (!started) gameAnnouncement.value = ''
            else if (level > previousLevel) gameAnnouncement.value = `Level ${state.value.level}.`
            else if (stopped) gameAnnouncement.value = 'Paused.'
            else if (!wasStarted || previousMessage === 'lost') gameAnnouncement.value = 'Game started. Vertical line.'
            else if (wasPaused) gameAnnouncement.value = 'Game resumed.'
            else if (direction !== previousDirection) gameAnnouncement.value = `Next line: ${direction}.`
            else if (message === 'lifeLost') gameAnnouncement.value = `Life lost. Lives remaining: ${lives}.`
        }
    )

    return { gameAnnouncement }
}