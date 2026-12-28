import type { Ref } from 'vue'

import type { Ball, Region } from '@/types/jezzBall'

type UseLineCollisionOptions = {
    balls: Ref<Ball[]>
    bounceBallFromLineEdges: (ball: Ball, edgeRegions: (Region | null)[]) => boolean
    getBallRegion: (ball: Ball, x: number, y: number) => Region
    getNavyEdgeRegion: () => Region | null
    getNavyLineRegion: () => Region | null
    getRoseEdgeRegion: () => Region | null
    getRoseLineRegion: () => Region | null
    onLineHit: () => void
    regionsIntersect: (firstRegion: Region, secondRegion: Region) => boolean
    resetLine: () => void
}

export const useLineCollision = ({
    balls,
    bounceBallFromLineEdges,
    getBallRegion,
    getNavyEdgeRegion,
    getNavyLineRegion,
    getRoseEdgeRegion,
    getRoseLineRegion,
    onLineHit,
    regionsIntersect,
    resetLine
}: UseLineCollisionOptions) => {
    const getLineBodyRegions = () => {
        return [
            getRoseLineRegion(),
            getNavyLineRegion()
        ]
    }

    const getLineEdgeRegions = () => {
        return [
            getRoseEdgeRegion(),
            getNavyEdgeRegion()
        ]
    }

    const getBallRegions = (ball: Ball) => {
        return [
            getBallRegion(ball, ball.x, ball.y),
            getBallRegion(ball, ball.x + ball.speedX, ball.y),
            getBallRegion(ball, ball.x, ball.y + ball.speedY),
            getBallRegion(ball, ball.x + ball.speedX, ball.y + ball.speedY)
        ]
    }

    const ballHitsRegion = (ball: Ball, region: Region | null) => {
        if (!region) return false

        return getBallRegions(ball).some(ballRegion => {
            return regionsIntersect(ballRegion, region)
        })
    }

    const ballHitsActiveLineBody = (ball: Ball) => {
        return getLineBodyRegions().some(region => {
            return ballHitsRegion(ball, region)
        })
    }

    const bounceBallsFromLineEdges = () => {
        let bounced = false

        balls.value.forEach(ball => {
            if (bounceBallFromLineEdges(ball, getLineEdgeRegions())) {
                bounced = true
            }
        })

        return bounced
    }

    const checkLineBodyHit = () => {
        for (const ball of balls.value) {
            if (!ballHitsActiveLineBody(ball)) continue

            onLineHit()
            resetLine()

            return true
        }

        return false
    }

    return {
        bounceBallsFromLineEdges,
        checkLineBodyHit
    }
}