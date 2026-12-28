<template>
    <ScreenContainer
        class="az-how-to-play"
        close-label="Close instructions"
        heading="How to play"
        description="Clear at least 75% of the board to advance. Draw walls to enclose empty areas. If a ball hits a growing line, you lose a life. Each new level adds one ball."
        variant="navy"
        @close="emit('close')"
    >
        <div class="az-how-to-play__content">
            <div class="az-how-to-play__row">
                <ScreenSection class="az-elements" heading="Game elements:">
                    <div v-for="color in ballColors" :key="color" class="az-elements__item">
                        <div class="az-elements__illustration" aria-hidden="true">
                            <div class="az-elements__ball" :class="`az-elements__ball--${color}`" />
                        </div>
                        moving ball
                    </div>

                    <div class="az-elements__item">
                        <div class="az-elements__illustration" aria-hidden="true">
                            <div class="az-elements__line" />
                        </div>
                        growing line
                    </div>

                    <div class="az-elements__item">
                        <div class="az-elements__illustration" aria-hidden="true">
                            <Board
                                class="az-elements__area"
                                :border="false"
                                :cols="2"
                                :rows="2"
                                :tile-size="24"
                                variant="light"
                            />
                        </div>
                        active area
                    </div>

                    <div class="az-elements__item">
                        <div class="az-elements__illustration" aria-hidden="true">
                            <Board
                                class="az-elements__area"
                                :border="false"
                                :cols="2"
                                :rows="2"
                                :tile-size="24"
                                variant="dark"
                            />
                        </div>
                        cleared area
                    </div>
                </ScreenSection>

                <div class="az-controls">
                    <ScreenSection heading="Game controls:">
                        <div v-for="control in mouseControls" :key="control.button" class="az-controls__item">
                            <div class="az-controls__item-mouse">
                                <ScreenMouse :button="control.button" />
                            </div>
                            {{ control.label }}
                        </div>
                    </ScreenSection>

                    <ScreenSection class="az-controls__accessibility" heading="Accessibility:">
                        <div v-for="control in keys" :key="control.key" class="az-controls__item">
                            <div class="az-controls__item-key">
                                <ScreenKey v-if="control.key === 'arrows'" key-type="arrows" />

                                <ScreenKey v-else key-type="word">{{ control.key }}</ScreenKey>
                            </div>
                            {{ control.label }}
                        </div>
                    </ScreenSection>
                </div>

                <ScreenShortcuts />
            </div>

            <ScreenSection
                heading="Game scoring:"
                description="Earn 1 point for each full percentage point cleared and 100 bonus points for completing a level. When you run out of lives, a positive score in the top eight qualifies for High Scores."
            />
        </div>
    </ScreenContainer>
</template>

<script lang="ts" setup>
import { Board, ScreenContainer, ScreenKey, ScreenMouse, ScreenSection, ScreenShortcuts } from 'vue-design-system'

const emit = defineEmits<{
    (event: 'close'): void
}>()

const ballColors = ['mint', 'rose', 'navy']
const mouseControls = [
    { button: 'left', label: 'click a tile to draw a line' },
    { button: 'right', label: 'rotate the next line' }
] as const
const keys = [
    { key: 'arrows', label: 'move between tiles' },
    { key: 'Enter', label: 'draw a line' },
    { key: 'Space', label: 'rotate the next line' }
]
</script>

<style lang="scss" scoped>
.az-how-to-play {
    &__content {
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 36px;
        color: $color-grey-400;
    }

    &__row {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr)) 190px;
        align-items: flex-start;
        gap: 36px;

        [class$='item'] {
            display: flex;
            flex-direction: row;
            align-items: center;
            gap: 12px;
        }
    }

    .az-elements {
        &__illustration {
            width: 36px;
            height: 36px;
            display: flex;
            justify-content: center;
            align-items: center;
        }

        &__area {
            flex-shrink: 0;
            transform: scale(.75);
        }

        &__ball {
            width: 24px;
            height: 24px;
            border-radius: 50%;

            &--mint {
                background: $color-mint-200;
            }

            &--rose {
                background: $color-rose-100;
            }

            &--navy {
                background: $color-navy-100;
            }
        }

        &__line {
            width: 12px;
            height: 36px;
            background: linear-gradient(to bottom, $color-rose-200 50%, $color-navy-200 50%);
        }
    }

    .az-controls {
        display: flex;
        flex-direction: column;
        gap: 8px;

        &__accessibility {
            margin-block-start: 24px;
        }

        &__item-mouse {
            flex-shrink: 0;
        }

        &__item-key {
            min-height: 40px;
            display: flex;
            flex-shrink: 0;
            align-items: center;
        }
    }
}
</style>