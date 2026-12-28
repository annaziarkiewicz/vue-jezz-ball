<template>
    <template v-if="activeLine">
        <div
            v-if="roseLineRegion"
            class="az-lines__line az-lines__line--rose"
            :style="getRegionStyle(roseLineRegion)"
        />

        <div
            v-if="roseEdgeRegion"
            class="az-lines__edge az-lines__edge--rose"
            :style="getRegionStyle(roseEdgeRegion)"
        />

        <div
            v-if="navyLineRegion"
            class="az-lines__line az-lines__line--navy"
            :style="getRegionStyle(navyLineRegion)"
        />

        <div
            v-if="navyEdgeRegion"
            class="az-lines__edge az-lines__edge--navy"
            :style="getRegionStyle(navyEdgeRegion)"
        />
    </template>
</template>

<script lang="ts" setup>
import { computed, toRef } from 'vue'

import { useLineRegions } from '@/composables/useLineRegions'

import type { ActiveLine, Region } from '@/types/jezzBall'

const props = defineProps<{
    activeLine: ActiveLine | null
    tile: number
}>()

const activeLine = toRef(props, 'activeLine')

const {
    getNavyEdgeRegion,
    getNavyLineRegion,
    getRoseEdgeRegion,
    getRoseLineRegion
} = useLineRegions(activeLine, props.tile)

const navyEdgeRegion = computed(getNavyEdgeRegion)
const navyLineRegion = computed(getNavyLineRegion)
const roseEdgeRegion = computed(getRoseEdgeRegion)
const roseLineRegion = computed(getRoseLineRegion)

const getRegionStyle = (region: Region) => {
    return {
        height: `${region.height}px`,
        left: `${region.x}px`,
        top: `${region.y}px`,
        width: `${region.width}px`
    }
}
</script>

<style lang="scss" scoped>
.az-lines {
    &__line,
    &__edge {
        position: absolute;
        pointer-events: none;
    }

    &__line {
        &--rose {
            background: $color-rose-200;
        }

        &--navy {
            background: $color-navy-200;
        }
    }

    &__edge {
        &--rose {
            background: $color-rose-300;
        }

        &--navy {
            background: $color-navy-300;
        }
    }
}
</style>