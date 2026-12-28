import type { Ball, BallColor } from '@/types/jezzBall'

export const useBalls = (cols: number, rows: number, tile: number) => {
    const getRandomInteger = (min: number, max: number) => {
        return Math.floor(Math.random() * (max - min + 1)) + min
    }

    const getRandomSpeed = () => {
        return Math.random() < 0.5 ? -2 : 2
    }

    const getRepeatedBallColors = (count: number, color: BallColor) => {
        return Array.from({ length: count }, () => color)
    }

    const getBallColors = (ballCount: number): BallColor[] => {
        if (ballCount % 3 === 0) {
            const colorCount = ballCount / 3

            return [
                ...getRepeatedBallColors(colorCount, 'mint'),
                ...getRepeatedBallColors(colorCount, 'rose'),
                ...getRepeatedBallColors(colorCount, 'navy')
            ]
        }

        if (ballCount % 2 === 0) {
            const colorCount = ballCount / 2

            return [
                ...getRepeatedBallColors(colorCount, 'mint'),
                ...getRepeatedBallColors(colorCount, 'rose')
            ]
        }

        return getRepeatedBallColors(ballCount, 'mint')
    }

    const getRandomBallPosition = (usedPositions: Set<string>) => {
        const minCol = 2
        const minRow = 2
        const maxCol = cols - 3
        const maxRow = rows - 3

        for (let attempt = 0; attempt < 500; attempt += 1) {
            const col = getRandomInteger(minCol, maxCol)
            const row = getRandomInteger(minRow, maxRow)
            const positionKey = `${col}:${row}`

            if (usedPositions.has(positionKey)) continue

            usedPositions.add(positionKey)

            return {
                x: col * tile,
                y: row * tile
            }
        }

        for (let row = minRow; row <= maxRow; row += 1) {
            for (let col = minCol; col <= maxCol; col += 1) {
                const positionKey = `${col}:${row}`

                if (usedPositions.has(positionKey)) continue

                usedPositions.add(positionKey)

                return {
                    x: col * tile,
                    y: row * tile
                }
            }
        }

        return {
            x: tile * 4,
            y: tile * 4
        }
    }

    const createBall = (id: number, color: BallColor, usedPositions: Set<string>): Ball => {
        const position = getRandomBallPosition(usedPositions)

        return {
            color,
            id,
            speedX: getRandomSpeed(),
            speedY: getRandomSpeed(),
            x: position.x,
            y: position.y
        }
    }

    const createBalls = (ballCount: number) => {
        const ballColors = getBallColors(ballCount)
        const usedPositions = new Set<string>()

        return Array.from({ length: ballCount }, (_, index) => {
            return createBall(index + 1, ballColors[index], usedPositions)
        })
    }

    return { createBalls }
}