import { computed, onBeforeUnmount, ref } from 'vue'

import { useJezzBallCollision } from '@/composables/useJezzBallCollision'
import { useJezzBallLines } from '@/composables/useJezzBallLines'
import { useJezzBallMap } from '@/composables/useJezzBallMap'
import { useJezzBallMovement } from '@/composables/useJezzBallMovement'

import type { Ball, BallColor, Direction, Lives } from '@/types/jezzBall'

export const useJezzBallGame = () => {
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
	const paused = ref(false)
	const score = ref(initialScore)

	let animationFrame: number | null = null
	let countedCleared = 0

	const {
		activeRegions,
		boardHeight,
		boardWidth,
		capturedRegions,
		cols,
		committedLines,
		rows,
		tile,
		walls,
		captureClosedAreas,
		captureRegion,
		commitRegion,
		getActiveRegionAt,
		getCollisionRegions,
		intersectsAnyCollisionRegion,
		regionContains,
		regionsIntersect,
		replaceBoundsWithRegions,
		resetMap
	} = useJezzBallMap()

	const cleared = computed(() => {
		const activeArea = activeRegions.value.reduce((sum, region) => {
			return sum + region.width * region.height
		}, 0)

		return Math.floor(((boardWidth * boardHeight - activeArea) / (boardWidth * boardHeight)) * 100)
	})

	const {
		bounceBallFromBoard,
		bounceBallFromCollisionRegions,
		bounceBallFromLineEdges,
		getBallRegion
	} = useJezzBallCollision(
		tile,
		boardWidth,
		boardHeight,
		getCollisionRegions,
		regionsIntersect
	)

	const { moveBalls } = useJezzBallMovement(
		bounceBallFromBoard,
		bounceBallFromCollisionRegions
	)

	const addClearedScore = () => {
		const clearedToAdd = Math.max(0, cleared.value - countedCleared)

		if (clearedToAdd <= 0) return

		score.value += clearedToAdd
		countedCleared = cleared.value
	}

	const loseLife = () => {
		lives.value.current -= 1

		if (lives.value.current <= 0) {
			paused.value = true
		}
	}

	const {
		activeLine,
		bounceBallsFromLineEdges,
		checkLineBodyHit,
		resetLine,
		startLine,
		updateLine
	} = useJezzBallLines({
		tile,
		balls,
		mode,
		paused,
		getActiveRegionAt,
		getCollisionRegions,
		intersectsAnyCollisionRegion,
		regionContains,
		regionsIntersect,
		commitRegion,
		captureRegion,
		captureClosedAreas,
		replaceBoundsWithRegions,
		getBallRegion,
		bounceBallFromLineEdges,
		onLineHit: loseLife
	})

	const getRandomInteger = (min: number, max: number) => {
		return Math.floor(Math.random() * (max - min + 1)) + min
	}

	const getRandomSpeed = () => {
		return Math.random() < 0.5 ? -2 : 2
	}

	const getRepeatedBallColors = (count: number, color: BallColor) => {
		return Array.from({ length: count }, () => color)
	}

	const getBallColors = (ballCount: number): BallColor[] => {
		if (ballCount % 3 === 0) {
			const colorCount = ballCount / 3

			return [
				...getRepeatedBallColors(colorCount, 'mint'),
				...getRepeatedBallColors(colorCount, 'rose'),
				...getRepeatedBallColors(colorCount, 'navy')
			]
		}

		if (ballCount % 2 === 0) {
			const colorCount = ballCount / 2

			return [
				...getRepeatedBallColors(colorCount, 'mint'),
				...getRepeatedBallColors(colorCount, 'rose')
			]
		}

		return getRepeatedBallColors(ballCount, 'mint')
	}

	const getRandomBallPosition = (usedPositions: Set<string>) => {
		const minCol = 2
		const minRow = 2
		const maxCol = cols - 3
		const maxRow = rows - 3

		for (let attempt = 0; attempt < 500; attempt += 1) {
			const col = getRandomInteger(minCol, maxCol)
			const row = getRandomInteger(minRow, maxRow)
			const positionKey = `${col}:${row}`

			if (usedPositions.has(positionKey)) continue

			usedPositions.add(positionKey)

			return {
				x: col * tile,
				y: row * tile
			}
		}

		for (let row = minRow; row <= maxRow; row += 1) {
			for (let col = minCol; col <= maxCol; col += 1) {
				const positionKey = `${col}:${row}`

				if (usedPositions.has(positionKey)) continue

				usedPositions.add(positionKey)

				return {
					x: col * tile,
					y: row * tile
				}
			}
		}

		return {
			x: tile * 4,
			y: tile * 4
		}
	}

	const createBall = (id: number, color: BallColor, usedPositions: Set<string>): Ball => {
		const position = getRandomBallPosition(usedPositions)

		return {
			color,
			id,
			speedX: getRandomSpeed(),
			speedY: getRandomSpeed(),
			x: position.x,
			y: position.y
		}
	}

	const createBalls = () => {
		const ballCount = level.value + 1
		const ballColors = getBallColors(ballCount)
		const usedPositions = new Set<string>()

		balls.value = Array.from({ length: ballCount }, (_, index) => {
			return createBall(index + 1, ballColors[index], usedPositions)
		})
	}

	const resetLives = () => {
		lives.value = {
			current: maxLives,
			max: maxLives
		}
	}

	const resetGameState = () => {
		level.value = initialLevel
		score.value = initialScore
		countedCleared = 0

		resetMap()
		createBalls()
		resetLives()
		resetLine()

		mode.value = initialMode
		paused.value = false
	}

	const toggleMode = () => {
		mode.value = mode.value === 'vertical' ? 'horizontal' : 'vertical'
	}

	const togglePause = () => {
		paused.value = !paused.value
	}

	const nextLevel = () => {
		score.value += levelBonus
		level.value += 1
		countedCleared = 0

		resetMap()
		createBalls()
		resetLine()
	}

	const checkLevelComplete = () => {
		if (cleared.value < clearedTarget) return

		nextLevel()
	}

	const update = () => {
		if (paused.value) return

		if (checkLineBodyHit()) {
			addClearedScore()
			return
		}

		bounceBallsFromLineEdges()
		moveBalls(balls.value)

		if (checkLineBodyHit()) {
			addClearedScore()
			return
		}

		updateLine()
		addClearedScore()
		checkLevelComplete()
	}

	const loop = () => {
		update()
		animationFrame = requestAnimationFrame(loop)
	}

	const stopGameLoop = () => {
		if (animationFrame === null) return

		cancelAnimationFrame(animationFrame)
		animationFrame = null
	}

	const restartGame = () => {
		stopGameLoop()
		resetGameState()
		loop()
	}

	const resetGame = restartGame
	const startGame = restartGame

	onBeforeUnmount(() => {
		stopGameLoop()
	})

	return {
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
	}
}