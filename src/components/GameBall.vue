<template>
	<div
		class="az-ball"
		:style="{
			left: ball.x + 'px',
			top: ball.y + 'px',
			width: tile + 'px',
			height: tile + 'px',
			'--az-ball-angle': angle + 'deg',
			'--az-ball-size': tile + 'px',
			'--az-ball-tail-size': tile * 3 + 'px'
		}"
	>
		<div class="az-ball__comet">
			<div
				class="az-ball__tail"
				:class="`az-ball__tail--${ball.color}`"
			/>

			<div
				class="az-ball__body"
				:class="`az-ball__body--${ball.color}`"
			/>
		</div>
	</div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'

import type { Ball } from '@/types/jezzBall'

const props = defineProps<{
	ball: Ball
	tile: number
}>()

const angle = computed(() => {
	return Math.atan2(props.ball.speedY, props.ball.speedX) * 180 / Math.PI
})
</script>

<style lang="scss" scoped>
.az-ball {
	position: absolute;
	overflow: visible;
	pointer-events: none;

	&__comet {
		position: absolute;
		top: 50%;
		left: 50%;
		width: var(--az-ball-size);
		height: var(--az-ball-size);
		overflow: visible;
		transform: translate(-50%, -50%) rotate(var(--az-ball-angle));
		transform-origin: center;
	}

	&__tail {
		position: absolute;
		top: 0;
		right: 50%;
		width: var(--az-ball-tail-size);
		height: var(--az-ball-size);
		border-radius: 999px;
		filter: blur(3px);
		pointer-events: none;

		&--mint {
			background: linear-gradient(
				90deg,
				rgba($color-mint-200, 0) 0%,
				rgba($color-mint-200, 0.2) 28%,
				rgba($color-mint-200, 0.65) 72%,
				rgba($color-mint-200, 0.95) 100%
			);
		}

		&--rose {
			background: linear-gradient(
				90deg,
				rgba($color-rose-200, 0) 0%,
				rgba($color-rose-200, 0.2) 28%,
				rgba($color-rose-200, 0.65) 72%,
				rgba($color-rose-200, 0.95) 100%
			);
		}

		&--navy {
			background: linear-gradient(
				90deg,
				rgba($color-navy-200, 0) 0%,
				rgba($color-navy-200, 0.2) 28%,
				rgba($color-navy-200, 0.65) 72%,
				rgba($color-navy-200, 0.95) 100%
			);
		}
	}

	&__body {
		position: absolute;
		top: 0;
		left: 0;
		width: var(--az-ball-size);
		height: var(--az-ball-size);
		border-radius: 50%;

		&--mint {
			background: $color-mint-200;
		}

		&--rose {
			background: $color-rose-200;
		}

		&--navy {
			background: $color-navy-200;
		}
	}
}
</style>