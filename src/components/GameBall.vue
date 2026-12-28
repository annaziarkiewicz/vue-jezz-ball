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
        <div class="az-ball__comet" :class="`az-ball__comet--${ball.color}`">
            <div class="az-ball__tail" />
            <div class="az-ball__body" />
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
        overflow: visible;
        width: var(--az-ball-size);
        height: var(--az-ball-size);
        transform: translate(-50%, -50%) rotate(var(--az-ball-angle));
        transform-origin: center;

        &--mint {
            @include themes(color, $art: $color-mint-200, $dark: $extra-mint-300);
        }

        &--rose {
            @include themes(color, $art: $color-rose-100, $dark: $extra-rose-300);
        }

        &--navy {
            @include themes(color, $art: $color-navy-100, $dark: $extra-navy-300);
        }
    }

    &__tail {
        position: absolute;
        top: 0;
        right: 50%;
        width: var(--az-ball-tail-size);
        height: var(--az-ball-size);
        border-radius: 12px;
        filter: blur(3px);
        pointer-events: none;

        background: linear-gradient(
            90deg,
            rgb(from currentColor r g b / 0) 0%,
            rgb(from currentColor r g b / .2) 28%,
            rgb(from currentColor r g b / .65) 72%,
            rgb(from currentColor r g b / .95) 100%
        );
    }

    &__body {
        position: absolute;
        top: 0;
        left: 0;
        width: var(--az-ball-size);
        height: var(--az-ball-size);
        border-radius: 50%;
        background: currentColor;
    }
}
</style>