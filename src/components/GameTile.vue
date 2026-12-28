<template>
    <button
        class="az-tile"
        :aria-label="label"
        :disabled="!available"
        :tabindex="selected && available ? 0 : -1"
        type="button"
        @click="emit('activate')"
        @keydown.space.prevent="!$event.repeat && emit('rotate')"
        @keydown.enter.prevent="!$event.repeat && emit('activate')"
    />
</template>

<script lang="ts" setup>
defineProps<{
    available: boolean
    label: string
    selected: boolean
}>()

const emit = defineEmits<{
    activate: []
    rotate: []
}>()
</script>

<style lang="scss" scoped>
.az-tile {
    position: relative;
    width: 100%;
    height: 100%;
    cursor: var(--tile-cursor);

    &:disabled {
        opacity: 1;
        @include themes(background, $art: $color-milk-600, $dark: $color-grey-500);
        pointer-events: none;
        cursor: default;
    }

    &--alternate:disabled {
        @include themes(background, $art: $color-milk-500, $dark: $color-grey-400);
    }

    &:focus-visible {
        box-shadow: inset 0 0 0 2px $color-grey-500, inset 0 0 0 4px $color-milk-100;

        &:after {
            position: absolute;
            top: 50%;
            left: 50%;
            width: 4px;
            height: 12px;
            background: $color-grey-500;
            content: '';
            transform: translate(-50%, -50%) rotate(var(--tile-angle));
        }
    }
}
</style>