import { ref } from 'vue'

import type { Ball, Direction, Region, Wall } from '@/types/jezzBall'

type Cell = {
    col: number
    row: number
}

export const useMap = () => {
    const tile = 24 as const
    const cols = 38
    const rows = 25
    const boardWidth = cols * tile
    const boardHeight = rows * tile

    const activeRegions = ref<Region[]>([])
    const capturedRegions = ref<Region[]>([])
    const committedLines = ref<Wall[]>([])
    const walls = ref<Wall[]>([])

    const occupiedCells = new Set<string>()

    let regionId = 0

    const createRegionId = () => {
        regionId += 1

        return regionId
    }

    const createRegion = (x: number, y: number, width: number, height: number): Region => {
        return {
            height,
            id: createRegionId(),
            width,
            x,
            y
        }
    }

    const createWall = (direction: Direction, x: number, y: number, width: number, height: number): Wall => {
        return {
            direction,
            height,
            id: createRegionId(),
            width,
            x,
            y
        }
    }

    const getCellKey = (col: number, row: number) => {
        return `${col}:${row}`
    }

    const getCellFromKey = (key: string): Cell => {
        const [col, row] = key.split(':').map(Number)

        return {
            col,
            row
        }
    }

    const getCellAtPosition = (x: number, y: number): Cell => {
        return {
            col: Math.floor(x / tile),
            row: Math.floor(y / tile)
        }
    }

    const getClickedRegion = (x: number, y: number): Region => {
        return {
            height: tile,
            id: -1,
            width: tile,
            x,
            y
        }
    }

    const getBallRegion = (ball: Ball, x = ball.x, y = ball.y): Region => {
        return {
            height: tile,
            id: ball.id,
            width: tile,
            x,
            y
        }
    }

    const isCellInsideBoard = (col: number, row: number) => {
        return col >= 0 && col < cols && row >= 0 && row < rows
    }

    const regionContains = (region: Region, x: number, y: number) => {
        return (
            x >= region.x &&
            x < region.x + region.width &&
            y >= region.y &&
            y < region.y + region.height
        )
    }

    const regionsIntersect = (firstRegion: Region, secondRegion: Region) => {
        return !(
            firstRegion.x + firstRegion.width <= secondRegion.x ||
            secondRegion.x + secondRegion.width <= firstRegion.x ||
            firstRegion.y + firstRegion.height <= secondRegion.y ||
            secondRegion.y + secondRegion.height <= firstRegion.y
        )
    }

    const getRegionCells = (region: Region) => {
        const startCol = Math.max(0, Math.floor(region.x / tile))
        const startRow = Math.max(0, Math.floor(region.y / tile))
        const endCol = Math.min(cols, Math.ceil((region.x + region.width) / tile))
        const endRow = Math.min(rows, Math.ceil((region.y + region.height) / tile))
        const cells: string[] = []

        for (let row = startRow; row < endRow; row += 1) {
            for (let col = startCol; col < endCol; col += 1) {
                cells.push(getCellKey(col, row))
            }
        }

        return cells
    }

    const getBallCells = (ball: Ball) => {
        return getRegionCells(getBallRegion(ball))
    }

    const getRegionsFromCells = (cells: Set<string>) => {
        const regions: Region[] = []
        let previousRows = new Map<string, Region>()

        for (let row = 0; row < rows; row += 1) {
            const currentRows = new Map<string, Region>()
            let col = 0

            while (col < cols) {
                const key = getCellKey(col, row)

                if (!cells.has(key)) {
                    col += 1
                    continue
                }

                const startCol = col

                while (col < cols && cells.has(getCellKey(col, row))) {
                    col += 1
                }

                const width = (col - startCol) * tile
                const x = startCol * tile
                const y = row * tile
                const mergeKey = `${x}:${width}`
                const previousRegion = previousRows.get(mergeKey)

                if (previousRegion && previousRegion.y + previousRegion.height === y) {
                    previousRegion.height += tile
                    currentRows.set(mergeKey, previousRegion)
                    continue
                }

                const region = createRegion(x, y, width, tile)

                regions.push(region)
                currentRows.set(mergeKey, region)
            }

            previousRows = currentRows
        }

        return regions
    }

    const getFreeCells = () => {
        const freeCells = new Set<string>()

        for (let row = 0; row < rows; row += 1) {
            for (let col = 0; col < cols; col += 1) {
                const key = getCellKey(col, row)

                if (!occupiedCells.has(key)) {
                    freeCells.add(key)
                }
            }
        }

        return freeCells
    }

    const getCollisionRegions = () => {
        return [
            ...capturedRegions.value,
            ...committedLines.value,
            ...walls.value
        ]
    }

    const getActiveRegionAt = (x: number, y: number) => {
        const cell = getCellAtPosition(x + tile / 2, y + tile / 2)

        if (!isCellInsideBoard(cell.col, cell.row)) return null
        if (occupiedCells.has(getCellKey(cell.col, cell.row))) return null

        return {
            height: boardHeight,
            id: -1,
            width: boardWidth,
            x: 0,
            y: 0
        }
    }

    const getReachableCellsFromBalls = (balls: Ball[]) => {
        const reachableCells = new Set<string>()
        const queue: string[] = []

        balls.forEach(ball => {
            getBallCells(ball).forEach(key => {
                const cell = getCellFromKey(key)

                if (!isCellInsideBoard(cell.col, cell.row)) return
                if (occupiedCells.has(key)) return
                if (reachableCells.has(key)) return

                reachableCells.add(key)
                queue.push(key)
            })
        })

        while (queue.length > 0) {
            const key = queue.shift()

            if (!key) continue

            const cell = getCellFromKey(key)
            const neighbors: Cell[] = [
                { col: cell.col, row: cell.row - 1 },
                { col: cell.col + 1, row: cell.row },
                { col: cell.col, row: cell.row + 1 },
                { col: cell.col - 1, row: cell.row }
            ]

            neighbors.forEach(neighbor => {
                const neighborKey = getCellKey(neighbor.col, neighbor.row)

                if (!isCellInsideBoard(neighbor.col, neighbor.row)) return
                if (occupiedCells.has(neighborKey)) return
                if (reachableCells.has(neighborKey)) return

                reachableCells.add(neighborKey)
                queue.push(neighborKey)
            })
        }

        return reachableCells
    }

    const getBallBlockedCells = (balls: Ball[]) => {
        const ballCells = new Set<string>()

        balls.forEach(ball => {
            getBallCells(ball).forEach(cell => {
                ballCells.add(cell)
            })
        })

        return ballCells
    }

    const refreshActiveRegions = () => {
        activeRegions.value = getRegionsFromCells(getFreeCells())
    }

    const addOccupiedCells = (cells: string[]) => {
        cells.forEach(cell => {
            occupiedCells.add(cell)
        })
    }

    const addOccupiedRegion = (region: Region) => {
        addOccupiedCells(getRegionCells(region))
        refreshActiveRegions()
    }

    const addWall = (direction: Direction, x: number, y: number, width: number, height: number) => {
        if (width <= 0 || height <= 0) return

        const wall = createWall(direction, x, y, width, height)

        walls.value.push(wall)
        addOccupiedRegion(wall)
    }

    const addCommittedLine = (direction: Direction, region: Region) => {
        if (region.width <= 0 || region.height <= 0) return

        const committedLine = createWall(
            direction,
            region.x,
            region.y,
            region.width,
            region.height
        )

        committedLines.value.push(committedLine)
        addOccupiedRegion(committedLine)
    }

    const captureRegion = (region: Region) => {
        if (region.width <= 0 || region.height <= 0) return

        const capturedRegion = createRegion(
            region.x,
            region.y,
            region.width,
            region.height
        )

        capturedRegions.value.push(capturedRegion)
        addOccupiedRegion(capturedRegion)
    }

    const commitRegion = (direction: Direction, region: Region) => {
        addCommittedLine(direction, region)
    }

    const captureClosedAreas = (balls: Ball[]) => {
        const reachableCells = getReachableCellsFromBalls(balls)
        const ballCells = getBallBlockedCells(balls)
        const cellsToCapture = new Set<string>()

        for (let row = 0; row < rows; row += 1) {
            for (let col = 0; col < cols; col += 1) {
                const key = getCellKey(col, row)

                if (occupiedCells.has(key)) continue
                if (reachableCells.has(key)) continue
                if (ballCells.has(key)) continue

                cellsToCapture.add(key)
                occupiedCells.add(key)
            }
        }

        const regionsToCapture = getRegionsFromCells(cellsToCapture)

        capturedRegions.value.push(...regionsToCapture)
        refreshActiveRegions()

        return regionsToCapture
    }

    const intersectsAnyCollisionRegion = (region: Region) => {
        return getCollisionRegions().some(collisionRegion => {
            return regionsIntersect(region, collisionRegion)
        })
    }

    const removeRegionFromActiveRegions = (cuttingRegion: Region) => {
        addOccupiedCells(getRegionCells(cuttingRegion))
        refreshActiveRegions()
    }

    const replaceActiveRegion = () => {
        refreshActiveRegions()
    }

    const replaceBoundsWithRegions = () => {
        refreshActiveRegions()
    }

    const resetMap = () => {
        occupiedCells.clear()

        activeRegions.value = [
            createRegion(0, 0, boardWidth, boardHeight)
        ]

        capturedRegions.value = []
        committedLines.value = []
        walls.value = []
    }

    resetMap()

    return {
        activeRegions,
        boardHeight,
        boardWidth,
        capturedRegions,
        cols,
        committedLines,
        rows,
        tile,
        walls,
        addCommittedLine,
        addWall,
        captureClosedAreas,
        captureRegion,
        commitRegion,
        getActiveRegionAt,
        getCollisionRegions,
        getBallRegion,
        getClickedRegion,
        intersectsAnyCollisionRegion,
        regionContains,
        regionsIntersect,
        removeRegionFromActiveRegions,
        replaceActiveRegion,
        replaceBoundsWithRegions,
        resetMap
    }
}