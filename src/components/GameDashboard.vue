<template>
	<div class="az-dashboard">
		<div class="az-dashboard__start">
			Score: {{ score }}
		</div>

		<div class="az-dashboard__center">
			Level: {{ level }}

			<div
				v-if="showOverlay"
				class="az-dashboard__center-overlay"
			>
				Area cleared: {{ cleared }}%
			</div>
		</div>

		<div class="az-dashboard__end">
			<GameDashboardLives :lives="lives" />
		</div>
	</div>
</template>

<script lang="ts" setup>
import GameDashboardLives from '@/components/GameDashboardLives.vue'

import type { Lives } from '@/types/jezzBall'

defineProps<{
	cleared: number
	level: number
	lives: Lives
	score: number
	showOverlay: boolean
}>()
</script>

<style lang="scss" scoped>
.az-dashboard {
	position: relative;
	display: grid;
	grid-template-columns: 300px 1fr 300px;
	align-items: center;
	width: 100%;
	height: 24px;
	padding: 0 8px;
	background: $color-grey-200;
	font-size: 13px;
	color: $color-grey-400;

	&__start {
		justify-self: start;
	}

	&__center {
		justify-self: center;

		&-overlay {
			position: absolute;
			top: 24px;
			inset-inline: 0;
			z-index: 1;
			height: 24px;
			display: flex;
			align-items: center;
			justify-content: center;
			gap: 4px;
			color: $color-milk-400;
		}
	}

	&__end {
		justify-self: end;
	}
}
</style>