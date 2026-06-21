<template>
	<div
		ref="gameBoardRef"
		class="az-board"
		:style="{
			'--az-board-pattern-size': `${tile * 2}px`,
			'--az-board-tile': `${tile}px`,
			height: `${boardHeight + tile * 2}px`,
			width: `${boardWidth + tile * 2}px`
		}"
		tabindex="0"
		@contextmenu.prevent="toggleMode"
		@mousedown="onMouseDown"
	>
		<div
			v-for="activeRegion in activeRegions"
			:key="activeRegion.id"
			class="az-board__active-region"
			:class="{
				'az-board__active-region--horizontal': mode === 'horizontal',
				'az-board__active-region--vertical': mode === 'vertical'
			}"
			:style="getRegionStyle(activeRegion)"
		/>

		<GameCuttingLines
			:active-line="activeLine"
			:tile="tile"
		/>

		<GameBall
			v-for="ball in balls"
			:key="`${ball.id}-${ball.color}`"
			:ball="ball"
			:tile="tile"
		/>

		<div
			v-for="blockedRegion in blockedRegions"
			:key="blockedRegion.id"
			class="az-board__blocked-region"
			:style="getRegionStyle(blockedRegion)"
		/>

		<slot />
	</div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue'

import GameBall from '@/components/GameBall.vue'
import GameCuttingLines from '@/components/GameCuttingLines.vue'

import type { ActiveLine, Ball, Direction, Region, Wall } from '@/types/jezzBall'

const props = defineProps<{
	activeLine: ActiveLine | null
	activeRegions: Region[]
	balls: Ball[]
	boardHeight: number
	boardWidth: number
	capturedRegions: Region[]
	committedLines: Wall[]
	mode: Direction
	paused: boolean
	tile: number
	walls: Wall[]
}>()

const emit = defineEmits<{
	startLine: [x: number, y: number]
	toggleMode: []
}>()

const gameBoardRef = ref<HTMLElement | null>(null)

const blockedRegions = computed<Region[]>(() => {
	return [
		...props.capturedRegions,
		...props.committedLines,
		...props.walls
	]
})

const clamp = (value: number, min: number, max: number) => {
	return Math.max(min, Math.min(max, value))
}

const snap = (value: number) => {
	return Math.floor(value / props.tile) * props.tile
}

const focusGameBoard = () => {
	gameBoardRef.value?.focus()
}

const getRegionStyle = (region: Region) => {
	return {
		backgroundPosition: `${-region.x}px ${-region.y}px, ${props.tile - region.x}px ${props.tile - region.y}px`,
		height: `${region.height}px`,
		left: `${region.x}px`,
		top: `${region.y}px`,
		width: `${region.width}px`
	}
}

const getLocalPosition = (event: MouseEvent) => {
	const rect = gameBoardRef.value?.getBoundingClientRect()

	if (!rect) {
		return {
			x: 0,
			y: 0
		}
	}

	return {
		x: clamp(event.clientX - rect.left - props.tile, 0, props.boardWidth - props.tile),
		y: clamp(event.clientY - rect.top - props.tile, 0, props.boardHeight - props.tile)
	}
}

const onMouseDown = (event: MouseEvent) => {
	if (event.button !== 0) return
	if (props.paused) return

	focusGameBoard()

	const position = getLocalPosition(event)

	emit('startLine', snap(position.x), snap(position.y))
}

const toggleMode = () => {
	if (props.paused) return

	focusGameBoard()

	emit('toggleMode')
}

onMounted(() => {
	focusGameBoard()
})
</script>

<style lang="scss" scoped>
.az-board {
	position: relative;
	box-sizing: border-box;
	overflow: hidden;
	border: var(--az-board-tile) solid $color-milk-200;
	background-color: $color-milk-300;
	background-image:
		repeating-linear-gradient(45deg, $color-milk-300 25%, transparent 25%, transparent 75%, $color-milk-300 75%, $color-milk-300),
		repeating-linear-gradient(45deg, $color-milk-300 25%, #B3B3AC 25%, #B3B3AC 75%, $color-milk-300 75%, $color-milk-300);
	background-position: 0 0, var(--az-board-tile) var(--az-board-tile);
	background-size: var(--az-board-pattern-size) var(--az-board-pattern-size);
	cursor: default;
	outline: none;

	&__active-region,
	&__blocked-region {
		position: absolute;
	}

	&__active-region {
		background-color: $color-milk-200;
		background-image:
			repeating-linear-gradient(45deg, $color-milk-200 25%, transparent 25%, transparent 75%, $color-milk-200 75%, $color-milk-200),
			repeating-linear-gradient(45deg, $color-milk-200 25%, #EFEFEB 25%, #EFEFEB 75%, $color-milk-200 75%, $color-milk-200);
		background-size: var(--az-board-pattern-size) var(--az-board-pattern-size);

		&--horizontal {
			cursor: ew-resize;
		}

		&--vertical {
			cursor: ns-resize;
		}
	}

	&__blocked-region {
		pointer-events: none;
		background-color: $color-milk-300;
		background-image:
			repeating-linear-gradient(45deg, $color-milk-300 25%, transparent 25%, transparent 75%, $color-milk-300 75%, $color-milk-300),
			repeating-linear-gradient(45deg, $color-milk-300 25%, #B3B3AC 25%, #B3B3AC 75%, $color-milk-300 75%, $color-milk-300);
		background-size: var(--az-board-pattern-size) var(--az-board-pattern-size);
	}
}
</style>