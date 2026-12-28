import type { Ball } from '@/types/jezzBall'

export const useMovement = (
    bounceBallFromBoard: (ball: Ball, nextX: number, nextY: number) => { x: number; y: number },
    bounceBallFromCollisionRegions: (ball: Ball, nextX: number, nextY: number) => { x: number; y: number }
) => {
    const moveBalls = (balls: Ball[]) => {
        for (const ball of balls) {
            const boardBouncePosition = bounceBallFromBoard(
                ball,
                ball.x + ball.speedX,
                ball.y + ball.speedY
            )

            const collisionBouncePosition = bounceBallFromCollisionRegions(
                ball,
                boardBouncePosition.x,
                boardBouncePosition.y
            )

            ball.x = collisionBouncePosition.x
            ball.y = collisionBouncePosition.y
        }
    }

    return {
        moveBalls
    }
}