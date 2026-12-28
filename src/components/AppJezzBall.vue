<template>
    <Application ref="gameWrapperRef" layout="landscape" themes="dark" type="game">
        <Dashboard :inert="gameScreen !== 'game'">
            <template #start>
                Score: <b>{{ state?.score ?? 0 }}</b>
            </template>

            <template #center>
                Level: <b>{{ state?.level ?? 1 }}</b>
            </template>

            <template #end>
                <DashboardLives v-if="state" :lives="state.lives" />
            </template>

            <template #absolute>
                Area cleared: <b>{{ state?.cleared ?? 0 }}%</b>
            </template>
        </Dashboard>

        <GameBoard
            ref="gameBoardRef"
            :game-name="gameName"
            :screen-active="gameScreen === 'game'"
            :storage-key="storageKey"
            @navigate="setGameScreen"
        />

        <Screen
            v-if="gameScreen !== 'game'"
            :button-back-to-game="gameScreen === 'menu' && hasStartedGame"
            :button-high-scores="gameScreen === 'menu'"
            :button-how-to-play="gameScreen === 'menu'"
            :button-play-game="gameScreen === 'menu' && !hasStartedGame"
            :game-name="gameName"
            @back-to-game="backToGame($event.detail === 0)"
            @play-game="playGame($event.detail === 0)"
            @show-high-scores="setGameScreen('highScores')"
            @show-how-to-play="setGameScreen('howToPlay')"
        >
            <template #illustrations>
                <ScreenIllustrations
                    :mint="{ url: mint, top: 24, left: 90, width: 165, height: 165 }"
                    :rose="{ url: rose, bottom: 16, left: 250, width: 204, height: 195 }"
                    :navy="{ url: navy, top: 100, right: 32, width: 225, height: 215 }"
                />
            </template>

            <ScreenHighScores
                v-if="gameScreen === 'highScores'"
                :storage-key="storageKey"
                @close="setGameScreen('menu')"
            />

            <ScreenHowToPlay v-if="gameScreen === 'howToPlay'" @close="setGameScreen('menu')" />
        </Screen>
    </Application>

    <Copyright :inert="showInput" />
</template>

<script lang="ts" setup>
import { computed, nextTick, ref, watch } from 'vue'
import {
    Application,
    Copyright,
    Dashboard,
    DashboardLives,
    Screen,
    ScreenHighScores,
    ScreenIllustrations,
    useKeyboardShortcuts,
    useStorageKeys
} from 'vue-design-system'

import GameBoard from '@/components/GameBoard.vue'
import ScreenHowToPlay from '@/components/ScreenHowToPlay.vue'

import mint from '@/assets/screen-mint.png'
import navy from '@/assets/screen-navy.png'
import rose from '@/assets/screen-rose.png'

import type { GameScreen } from '@/types/jezzBall'

const gameName = 'JezzBall'
const { storageKey } = useStorageKeys(gameName)

const gameBoardRef = ref<InstanceType<typeof GameBoard> | null>(null)
const gameWrapperRef = ref<InstanceType<typeof Application> | null>(null)
const gameScreen = ref<GameScreen>('menu')

const state = computed(() => gameBoardRef.value?.state)
const hasStartedGame = computed(() => gameBoardRef.value?.hasStartedGame ?? false)
const showInput = computed(() => gameBoardRef.value?.showInput ?? false)

const setGameScreen = (nextGameScreen: GameScreen) => {
    gameScreen.value = nextGameScreen
}

const playGame = async (focusBoard = false) => {
    setGameScreen('game')
    await nextTick()
    gameBoardRef.value?.startGame(focusBoard)
}

const backToGame = async (focusBoard = false) => {
    setGameScreen('game')
    await nextTick()
    gameBoardRef.value?.resumeGame(focusBoard)
}

useKeyboardShortcuts({
    gameScreen,
    hasStartedGame,
    onMenu: () => {
        if (gameScreen.value === 'game') gameBoardRef.value?.pauseGame()
        setGameScreen('menu')
    },
    onPause: () => gameBoardRef.value?.togglePause(),
    onRestart: () => playGame(true),
    showInput: () => gameBoardRef.value?.isEnding ?? false
})

watch(gameScreen, async nextGameScreen => {
    if (nextGameScreen === 'game') return

    await nextTick()
    gameWrapperRef.value?.applicationRef?.querySelector<HTMLButtonElement>('.az-screen button')?.focus()
})
</script>