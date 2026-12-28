import type { Ball, Region } from '@/types/jezzBall'

export const useCollision = (
    tile: number,
    boardWidth: number,
    boardHeight: number,
    getBallRegion: (ball: Ball, x: number, y: number) => Region,
    getCollisionRegions: () => Region[],
    regionsIntersect: (firstRegion: Region, secondRegion: Region) => boolean
) => {
    const bounceBallFromBoard = (ball: Ball, nextX: number, nextY: number) => {
        let x = nextX
        let y = nextY

        if (x < 0) {
            x = 0
            ball.speedX *= -1
        }

        if (x > boardWidth - tile) {
            x = boardWidth - tile
            ball.speedX *= -1
        }

        if (y < 0) {
            y = 0
            ball.speedY *= -1
        }

        if (y > boardHeight - tile) {
            y = boardHeight - tile
            ball.speedY *= -1
        }

        return { x, y }
    }

    const bounceBallFromCollisionRegions = (ball: Ball, nextX: number, nextY: number) => {
        let x = nextX
        let y = nextY

        const horizontalBallRegion = getBallRegion(ball, x, ball.y)

        for (const region of getCollisionRegions()) {
            if (!regionsIntersect(horizontalBallRegion, region)) continue

            x = ball.speedX > 0 ? region.x - tile : region.x + region.width
            ball.speedX *= -1
            break
        }

        const verticalBallRegion = getBallRegion(ball, x, y)

        for (const region of getCollisionRegions()) {
            if (!regionsIntersect(verticalBallRegion, region)) continue

            y = ball.speedY > 0 ? region.y - tile : region.y + region.height
            ball.speedY *= -1
            break
        }

        return { x, y }
    }

    const bounceBallFromLineEdge = (ball: Ball, edgeRegion: Region | null) => {
        if (!edgeRegion) return false

        const horizontalBallRegion = getBallRegion(ball, ball.x + ball.speedX, ball.y)

        if (regionsIntersect(horizontalBallRegion, edgeRegion)) {
            ball.speedX *= -1
            return true
        }

        const verticalBallRegion = getBallRegion(ball, ball.x, ball.y + ball.speedY)

        if (regionsIntersect(verticalBallRegion, edgeRegion)) {
            ball.speedY *= -1
            return true
        }

        return false
    }

    const bounceBallFromLineEdges = (ball: Ball, edgeRegions: (Region | null)[]) => {
        return edgeRegions.some(edgeRegion => {
            return bounceBallFromLineEdge(ball, edgeRegion)
        })
    }

    return {
        bounceBallFromBoard,
        bounceBallFromCollisionRegions,
        bounceBallFromLineEdges
    }
}