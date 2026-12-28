import { computed, onBeforeUnmount, ref } from 'vue'
import { useDelay } from 'vue-design-system'

import { useBalls } from '@/composables/useBalls'
import { useCollision } from '@/composables/useCollision'
import { useLines } from '@/composables/useLines'
import { useMap } from '@/composables/useMap'
import { useMovement } from '@/composables/useMovement'

import type { Ball, Direction, Lives } from '@/types/jezzBall'

export const useGame = () => {
    const { clearScheduledAction: clearLevelDelay, schedule: scheduleLevel } = useDelay()
    const showLevel = ref(false)
    const hasStartedGame = ref(false)
    const clearedTarget = 75
    const initialLevel = 1
    const initialMode: Direction = 'vertical'
    const initialScore = 0
    const levelBonus = 100
    const maxLives = 5

    const balls = ref<Ball[]>([])
    const level = ref(initialLevel)
    const lives = ref<Lives>({
        current: maxLives,
        max: maxLives
    })
    const mode = ref<Direction>(initialMode)
    const paused = ref(true)
    const score = ref(initialScore)

    let animationFrame: number | null = null
    let countedCleared = 0

    const {
        activeRegions,
        boardHeight,
        boardWidth,
        cols,
        rows,
        tile,
        captureClosedAreas,
        commitRegion,
        getActiveRegionAt,
        getBallRegion,
        getCollisionRegions,
        intersectsAnyCollisionRegion,
        regionsIntersect,
        resetMap
    } = useMap()

    const { createBalls } = useBalls(cols, rows, tile)

    const cleared = computed(() => {
        const activeArea = activeRegions.value.reduce((sum, region) => {
            return sum + region.width * region.height
        }, 0)

        return Math.floor(((boardWidth * boardHeight - activeArea) / (boardWidth * boardHeight)) * 100)
    })

    const {
        bounceBallFromBoard,
        bounceBallFromCollisionRegions,
        bounceBallFromLineEdges
    } = useCollision(
        tile,
        boardWidth,
        boardHeight,
        getBallRegion,
        getCollisionRegions,
        regionsIntersect
    )

    const { moveBalls } = useMovement(
        bounceBallFromBoard,
        bounceBallFromCollisionRegions
    )

    const state = computed(() => ({
        cleared: cleared.value,
        level: level.value,
        lives: lives.value,
        score: score.value
    }))

    const addClearedScore = () => {
        const clearedToAdd = Math.max(0, cleared.value - countedCleared)

        if (clearedToAdd <= 0) return

        score.value += clearedToAdd
        countedCleared = cleared.value
    }

    const hideLevel = () => {
        clearLevelDelay()
        showLevel.value = false
    }

    const loseLife = () => {
        lives.value.current -= 1
        if (lives.value.current > 0) return

        paused.value = true
        hasStartedGame.value = false
        hideLevel()
        stopGameLoop()
    }

    const {
        activeLine,
        bounceBallsFromLineEdges,
        checkLineBodyHit,
        resetLine,
        startLine,
        updateLine
    } = useLines({
        tile,
        balls,
        mode,
        paused,
        getActiveRegionAt,
        getCollisionRegions,
        intersectsAnyCollisionRegion,
        regionsIntersect,
        commitRegion,
        captureClosedAreas,
        getBallRegion,
        bounceBallFromLineEdges,
        onLineHit: loseLife
    })

    const resetLives = () => {
        lives.value = {
            current: maxLives,
            max: maxLives
        }
    }

    const resetLevel = () => {
        countedCleared = 0
        resetMap()
        balls.value = createBalls(level.value + 1)
        resetLine()
    }

    const resetGameState = () => {
        level.value = initialLevel
        score.value = initialScore
        resetLevel()
        resetLives()
        mode.value = initialMode
        paused.value = false
    }

    const toggleMode = () => {
        if (paused.value) return

        mode.value = mode.value === 'vertical' ? 'horizontal' : 'vertical'
    }

    const resumeGame = () => {
        if (hasStartedGame.value) paused.value = false
    }

    const pauseGame = () => {
        if (!hasStartedGame.value) return

        paused.value = true
    }

    const togglePause = () => {
        if (!hasStartedGame.value) return

        paused.value = !paused.value
    }

    const nextLevel = () => {
        score.value += levelBonus
        level.value += 1
        showLevel.value = true
        scheduleLevel(hideLevel, 1000)
        resetLevel()
    }

    const checkLevelComplete = () => {
        if (cleared.value < clearedTarget) return

        nextLevel()
    }

    const update = () => {
        if (checkLineBodyHit()) {
            addClearedScore()
            return
        }

        bounceBallsFromLineEdges()
        moveBalls(balls.value)

        updateLine()
        addClearedScore()
        if (!paused.value) checkLevelComplete()
    }

    const stepMs = 1000 / 60
    const frameToleranceMs = .001
    let previousFrame = 0
    let accumulatedMs = 0

    const loop = (timestamp: number) => {
        animationFrame = requestAnimationFrame(loop)
        const elapsed = Math.max(0, timestamp - previousFrame)
        previousFrame = timestamp

        if (paused.value) return

        accumulatedMs += Math.min(elapsed, 100)
        while (accumulatedMs + frameToleranceMs >= stepMs && !paused.value) {
            accumulatedMs -= stepMs
            update()
        }
    }

    const stopGameLoop = () => {
        if (animationFrame === null) return

        cancelAnimationFrame(animationFrame)
        animationFrame = null
    }

    const startGame = () => {
        hideLevel()
        stopGameLoop()
        hasStartedGame.value = true
        resetGameState()
        accumulatedMs = 0
        previousFrame = performance.now()
        animationFrame = requestAnimationFrame(loop)
    }

    onBeforeUnmount(() => {
        hideLevel()
        stopGameLoop()
    })

    return {
        activeLine,
        activeRegions,
        balls,
        cols,
        hasStartedGame,
        mode,
        paused,
        rows,
        showLevel,
        state,
        tile,
        pauseGame,
        resumeGame,
        startGame,
        startLine,
        toggleMode,
        togglePause
    }
}