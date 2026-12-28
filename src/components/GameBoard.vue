<template>
    <Board
        :ref="setGameBoardRef"
        :aria-label="gameName"
        :cols="cols"
        grid
        overflow-hidden
        role="group"
        :rows="rows"
        :style="{
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            gridTemplateRows: `repeat(${rows}, 1fr)`,
            '--tile-angle': mode === 'vertical' ? '0deg' : '90deg',
            '--tile-cursor': mode === 'vertical' ? 'ns-resize' : 'ew-resize'
        }"
        tabindex="-1"
        :tile-size="tile"
        variant="light"
        @contextmenu.prevent="toggleMode"
        @focusin="updateFocusedElement"
        @focusout="leaveBoard"
        @keydown="handleTileNavigation"
    >
        <GameLines :active-line="activeLine" :tile="tile" />

        <GameBall v-for="ball in balls" :key="ball.id" :ball="ball" :tile="tile" />

        <GameTile
            v-for="(available, index) in availableTiles"
            :key="index"
            v-memo="[available, elementsInert, focusedIndex === index]"
            :available="available"
            :class="{ 'az-tile--alternate': (Math.floor(index / cols) + index % cols) % 2 === 0 }"
            :inert="elementsInert"
            :label="labels[index]"
            :selected="focusedIndex === index"
            @activate="activateTile(index)"
            @rotate="toggleMode"
        />

        <Announcer :text="gameAnnouncement" />

        <OverlayLostLifeAnimation v-if="overlay === 'lifeLost'" />

        <OverlayText v-if="overlayText" :text="overlayText" />

        <OverlayInput
            v-if="showInput"
            heading="What's your name?"
            placeholder="Type your name and hit enter"
            @close="closeInput"
            @submit="submitScore"
        />
    </Board>
</template>

<script lang="ts" setup>
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch, type ComponentPublicInstance } from 'vue'
import { Announcer, Board, OverlayInput, OverlayLostLifeAnimation, OverlayText, useDelay, useFocus, useGameEnd, useScores } from 'vue-design-system'

import { useAnnouncements } from '@/composables/useAnnouncements'
import { useGame } from '@/composables/useGame'

import GameBall from '@/components/GameBall.vue'
import GameLines from '@/components/GameLines.vue'
import GameTile from '@/components/GameTile.vue'

import type { GameOverlay, GameScreen } from '@/types/jezzBall'

const props = defineProps<{
    gameName: string
    screenActive: boolean
    storageKey: string
}>()

const emit = defineEmits<{
    navigate: [screen: GameScreen]
}>()

const gameBoardRef = shallowRef<HTMLDivElement | null>(null)
const { addScore, isHighScore } = useScores(props.storageKey)
const { clearScheduledAction, schedule } = useDelay()
const { beginGameEnd, closeInput, isEnding, resetGameEnd, scoreSaved, showInput, showResultOverlay } = useGameEnd(
    screen => emit('navigate', screen)
)
const lifeLost = ref(false)
const overlay = computed<GameOverlay>(() => {
    if (showInput.value) return 'input'
    if (showResultOverlay.value) return 'lost'

    return lifeLost.value ? 'lifeLost' : null
})
const game = useGame()
const {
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
    startLine,
    toggleMode
} = game
const { gameAnnouncement } = useAnnouncements(game, overlay)
const elementsInert = computed(() => !props.screenActive || paused.value)
const { focusActiveElement, focusedIndex, handleNavigation, updateFocusedElement } = useFocus({
    cols: computed(() => cols),
    elementClass: 'az-tile',
    elementsInert,
    gameBoardRef
})

const labels = Array.from(
    { length: cols * rows },
    (_, index) => `Row ${Math.floor(index / cols) + 1}, column ${index % cols + 1}`
)

const overlayText = computed(() => {
    if (showResultOverlay.value) return 'GAME OVER'
    if (isEnding.value) return ''
    if (props.screenActive && paused.value) return 'PAUSED'

    return showLevel.value && props.screenActive ? `LEVEL ${state.value.level}` : ''
})

const availableTiles = computed(() => {
    const available = Array<boolean>(cols * rows).fill(false)

    for (const region of activeRegions.value) {
        for (let y = region.y; y < region.y + region.height; y += tile) {
            const start = y / tile * cols + region.x / tile
            available.fill(true, start, start + region.width / tile)
        }
    }

    return available
})

const setGameBoardRef = (instance: Element | ComponentPublicInstance | null) => {
    const element = instance instanceof Element ? instance : instance?.$el

    gameBoardRef.value = element instanceof HTMLDivElement ? element : null
}

const hasFocus = () => gameBoardRef.value?.contains(document.activeElement) ?? false

const leaveBoard = (event: FocusEvent) => {
    if (elementsInert.value || gameBoardRef.value?.contains(event.relatedTarget as Node | null)) return
    if (event.target instanceof HTMLButtonElement && event.target.disabled) return

    focusedIndex.value = availableTiles.value.indexOf(true)
}

const handleTileNavigation = (event: KeyboardEvent) => {
    const current = focusedIndex.value
    handleNavigation(event)

    const step = focusedIndex.value - current
    if (!step || availableTiles.value[focusedIndex.value]) return

    const row = Math.floor(current / cols)
    const horizontal = Math.abs(step) === 1
    let index = focusedIndex.value + step

    while (index >= 0 && index < availableTiles.value.length) {
        if (horizontal && Math.floor(index / cols) !== row) break
        if (availableTiles.value[index]) {
            focusedIndex.value = index
            focusActiveElement()
            return
        }

        index += step
    }

    focusedIndex.value = current
}

const activateTile = (index: number) => {
    if (elementsInert.value || !availableTiles.value[index]) return

    startLine(index % cols * tile, Math.floor(index / cols) * tile)
}

const enterBoard = (focusBoard: boolean) => {
    if (focusBoard) return focusActiveElement()

    focusedIndex.value = availableTiles.value.indexOf(true)
    void nextTick(() => gameBoardRef.value?.focus({ preventScroll: true }))
}

const submitScore = (name: string) => {
    if (!showInput.value) return

    addScore({ name, score: state.value.score })
    scoreSaved()
}

watch(() => state.value.lives.current, (lives, previousLives) => {
    if (lives >= previousLives) return

    clearScheduledAction()

    if (lives > 0) {
        lifeLost.value = true
        schedule(() => { lifeLost.value = false }, 1000)
        return
    }

    lifeLost.value = false
    const score = state.value.score
    beginGameEnd(score > 0 && isHighScore(score))
})

onBeforeUnmount(clearScheduledAction)

const startGame = (focusBoard = false) => {
    clearScheduledAction()
    resetGameEnd()
    lifeLost.value = false
    focusedIndex.value = 0
    game.startGame()
    enterBoard(focusBoard)
}

const resumeGame = (focusBoard = false) => {
    game.resumeGame()
    enterBoard(focusBoard)
}

const togglePause = () => {
    game.togglePause()
    if (!paused.value) focusActiveElement()
}

watch(availableTiles, available => {
    if (available[focusedIndex.value]) return

    const next = available.indexOf(true, focusedIndex.value + 1)
    focusedIndex.value = next >= 0 ? next : available.indexOf(true)
    if (hasFocus()) focusActiveElement()
})

defineExpose({
    hasStartedGame,
    isEnding,
    showInput,
    state,
    pauseGame,
    resumeGame,
    startGame,
    togglePause
})
</script>