<template>
	<section class="az-game">
		<GameDashboard
			:cleared="cleared"
			:level="level"
			:lives="lives"
			:score="score"
			:show-overlay="gameState.screen === 'game'"
		/>

		<GameBoard
			:key="gameBoardKey"
			:active-line="activeLine"
			:active-regions="activeRegions"
			:balls="balls"
			:board-height="boardHeight"
			:board-width="boardWidth"
			:captured-regions="capturedRegions"
			:committed-lines="committedLines"
			:mode="mode"
			:paused="gamePaused"
			:tile="tile"
			:walls="walls"
			@start-line="startLine"
			@toggle-mode="toggleMode"
		>
			<GameOverlayText
				v-if="gameState.paused && gameState.overlay === null && gameState.screen === 'game'"
				text="PAUSED"
			/>

			<GameOverlayLostLifeAnimation v-if="gameState.overlay === 'lifeLost'" />

			<GameOverlayText
				v-if="resultOverlayText"
				:text="resultOverlayText"
			/>

			<GameOverlayInput
				v-if="gameState.overlay === 'input'"
				heading="What's your name?"
				placeholder="Type your name and hit enter"
				@close="onInputClose"
				@submit="onScoreSubmit"
			/>
		</GameBoard>

		<GameScreen
			v-if="gameState.screen !== 'game'"
			:button-back-to-game="hasActiveGame"
			:button-high-scores="true"
			:button-how-to-play="true"
			:button-play-game="!hasActiveGame"
			:game-headline="gameHeadline"
			@back-to-game="backToGame"
			@play-game="playGame"
			@show-high-scores="showHighScores"
			@show-how-to-play="showHowToPlay"
		>
			<template #illustrations>
				<div class="az-illustration az-illustration--mint" />
				<div class="az-illustration az-illustration--rose" />
				<div class="az-illustration az-illustration--navy" />
			</template>

			<GameScreenHighScores
				v-if="gameState.screen === 'highScores'"
				@close="closeHighScores"
			/>

			<GameScreenHowToPlay
				v-if="gameState.screen === 'howToPlay'"
				@close="closeHowToPlay"
			/>
		</GameScreen>
	</section>
</template>

<script lang="ts" setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import GameBoard from '@/components/GameBoard.vue'
import GameDashboard from '@/components/GameDashboard.vue'
import GameOverlayInput from '@/components/GameOverlayInput.vue'
import GameOverlayLostLifeAnimation from '@/components/GameOverlayLostLifeAnimation.vue'
import GameOverlayText from '@/components/GameOverlayText.vue'
import GameScreen from '@/components/GameScreen.vue'
import GameScreenHighScores from '@/components/GameScreenHighScores.vue'
import GameScreenHowToPlay from '@/components/GameScreenHowToPlay.vue'

import { useJezzBallGame } from '@/composables/useJezzBallGame'
import { useJezzBallScores } from '@/composables/useJezzBallScores'

import type { GameOverlay, GameScreen as GameScreenType } from '@/types/jezzBall'

type GameState = {
	overlay: GameOverlay
	paused: boolean
	screen: GameScreenType
}

const gameActionDelay = 1000
const gameHeadline = 'JezzBall'

const gameBoardKey = ref(0)
const gameState = ref<GameState>({
	overlay: null,
	paused: true,
	screen: 'menu'
})
const hasActiveGame = ref(false)
const isGameFrozen = ref(false)

let freezeTimeout: ReturnType<typeof globalThis.setTimeout> | null = null
let lifeLostTimeout: ReturnType<typeof globalThis.setTimeout> | null = null

const {
	activeLine,
	activeRegions,
	balls,
	boardHeight,
	boardWidth,
	capturedRegions,
	cleared,
	committedLines,
	level,
	lives,
	mode,
	paused,
	score,
	tile,
	walls,
	resetGame,
	startGame,
	startLine,
	toggleMode,
	togglePause
} = useJezzBallGame()

const {
	addScore,
	isHighScore
} = useJezzBallScores()

const gamePaused = computed(() => {
	return (
		gameState.value.paused ||
		gameState.value.screen !== 'game' ||
		isGameFrozen.value ||
		gameState.value.overlay === 'input' ||
		gameState.value.overlay === 'levelTransition' ||
		gameState.value.overlay === 'lost'
	)
})

const resultOverlayText = computed(() => {
	if (gameState.value.overlay === 'levelTransition') return `LEVEL ${level.value}`
	if (gameState.value.overlay === 'lost') return 'GAME OVER'

	return ''
})

const clearFreezeTimeout = () => {
	if (!freezeTimeout) return

	globalThis.clearTimeout(freezeTimeout)
	freezeTimeout = null
}

const clearLifeLostTimeout = () => {
	if (!lifeLostTimeout) return

	globalThis.clearTimeout(lifeLostTimeout)
	lifeLostTimeout = null
}

const clearGameTimers = () => {
	clearFreezeTimeout()
	clearLifeLostTimeout()

	isGameFrozen.value = false
}

const setGamePaused = (value: boolean) => {
	if (paused.value === value) return

	togglePause()
}

const setGameState = (screen: GameScreenType, paused: boolean, overlay: GameOverlay = null) => {
	gameState.value = {
		overlay,
		paused,
		screen
	}

	setGamePaused(paused || screen !== 'game')
}

const freezeGame = (callback: () => void, delay = gameActionDelay) => {
	clearFreezeTimeout()

	isGameFrozen.value = true
	setGamePaused(true)

	freezeTimeout = globalThis.setTimeout(() => {
		freezeTimeout = null
		isGameFrozen.value = false
		callback()
	}, delay)
}

const enterGame = () => {
	setGameState('game', false)
}

const showResultScreen = () => {
	clearGameTimers()

	gameBoardKey.value += 1
	hasActiveGame.value = false

	setGameState('menu', true)
}

const playGame = () => {
	clearGameTimers()

	gameBoardKey.value += 1
	hasActiveGame.value = true

	startGame()
	enterGame()
}

const restartGame = () => {
	if (!hasActiveGame.value) return
	if (gameState.value.screen !== 'game') return
	if (gameState.value.overlay === 'input') return

	clearGameTimers()

	gameBoardKey.value += 1

	resetGame()
	enterGame()
}

const backToGame = () => {
	if (!hasActiveGame.value) return

	enterGame()
}

const openMenu = () => {
	if (!hasActiveGame.value) return
	if (gameState.value.screen !== 'game') return
	if (gameState.value.overlay !== null) return
	if (isGameFrozen.value) return

	setGameState('menu', true)
}

const pauseGame = () => {
	if (gameState.value.screen !== 'game') return
	if (gameState.value.overlay === 'input') return
	if (gameState.value.overlay === 'levelTransition') return
	if (gameState.value.overlay === 'lost') return
	if (isGameFrozen.value) return

	const nextPaused = !gameState.value.paused

	setGameState('game', nextPaused)
}

const showInput = () => {
	setGameState('game', true, 'input')
}

const onLevelTransition = () => {
	if (gameState.value.screen !== 'game') return
	if (!hasActiveGame.value) return

	setGameState('game', true, 'levelTransition')

	freezeGame(() => {
		enterGame()
	})
}

const onLifeLost = () => {
	if (gameState.value.screen !== 'game') return
	if (!hasActiveGame.value) return
	if (gameState.value.overlay === 'input') return
	if (gameState.value.overlay === 'lost') return

	clearLifeLostTimeout()

	gameState.value.overlay = 'lifeLost'

	lifeLostTimeout = globalThis.setTimeout(() => {
		lifeLostTimeout = null

		if (gameState.value.overlay !== 'lifeLost') return

		gameState.value.overlay = null
	}, gameActionDelay)
}

const onGameLost = () => {
	if (gameState.value.screen !== 'game') return
	if (!hasActiveGame.value) return

	if (isHighScore(score.value)) {
		showInput()
		return
	}

	setGameState('game', true, 'lost')

	freezeGame(() => {
		showResultScreen()
	}, gameActionDelay * 2)
}

const onInputClose = () => {
	showResultScreen()
}

const onScoreSubmit = (name: string) => {
	addScore({
		name,
		score: score.value
	})

	showResultScreen()
}

const showHighScores = () => {
	setGameState('highScores', true)
}

const closeHighScores = () => {
	setGameState('menu', true)
}

const showHowToPlay = () => {
	setGameState('howToPlay', true)
}

const closeHowToPlay = () => {
	setGameState('menu', true)
}

const isEditableTarget = (target: EventTarget | null) => {
	return (
		target instanceof HTMLInputElement ||
		target instanceof HTMLSelectElement ||
		target instanceof HTMLTextAreaElement ||
		(target instanceof HTMLElement && target.isContentEditable)
	)
}

const handleKeyDown = (event: KeyboardEvent) => {
	if (event.repeat) return
	if (isEditableTarget(event.target)) return

	const key = event.key.toLowerCase()

	if (key === 'm') {
		openMenu()
		return
	}

	if (key === 'p') {
		pauseGame()
		return
	}

	if (key === 'r') {
		restartGame()
	}
}

watch(
	() => lives.value.current,
	(value, oldValue) => {
		if (value <= 0) {
			if (gameState.value.overlay === 'input') return
			if (gameState.value.overlay === 'lost') return

			onGameLost()
			return
		}

		if (value < oldValue) {
			onLifeLost()
		}
	}
)

watch(level, (value, oldValue) => {
	if (value <= oldValue) return

	onLevelTransition()
})

onMounted(() => {
	globalThis.addEventListener('keydown', handleKeyDown)
})

onBeforeUnmount(() => {
	clearGameTimers()
	globalThis.removeEventListener('keydown', handleKeyDown)
})
</script>

<style lang="scss" scoped>
.az-game {
	position: relative;
}

.az-illustration {
	position: absolute;
	pointer-events: none;
	background-position: center;
	background-size: contain;
	background-repeat: no-repeat;

	&--mint {
		top: 225px;
		left: 76px;
		width: 165px;
		height: 165px;
		background-image: url('@/assets/screen-mint.png');
	}

	&--navy {
		top: 4px;
		right: 4px;
		width: 225px;
		height: 215px;
		background-image: url('@/assets/screen-navy.png');
	}

	&--rose {
		right: 194px;
		bottom: 38px;
		width: 204px;
		height: 195px;
		background-image: url('@/assets/screen-rose.png');
	}
}
</style>