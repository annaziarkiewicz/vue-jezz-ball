import { ref, type Ref } from 'vue'

import { useLineCollision } from '@/composables/useLineCollision'
import { useLineRegions } from '@/composables/useLineRegions'

import type { ActiveLine, Ball, Direction, LineSide, Region } from '@/types/jezzBall'

type LineCommittedKey = 'committedNavy' | 'committedRose'

type LineCommittedRegions = {
    navy: Region | null
    rose: Region | null
}

type LineDoneKey = 'doneNavy' | 'doneRose'

type LineLengthKey = 'navyLength' | 'roseLength'

type LineStepData = {
    doneKey: LineDoneKey
    isOutOfBounds: boolean
    lengthKey: LineLengthKey
    region: Region
    side: LineSide
}

type UseLinesOptions = {
    balls: Ref<Ball[]>
    bounceBallFromLineEdges: (ball: Ball, edgeRegions: (Region | null)[]) => boolean
    captureClosedAreas: (balls: Ball[]) => Region[]
    commitRegion: (direction: Direction, region: Region) => void
    getActiveRegionAt: (x: number, y: number) => Region | null
    getBallRegion: (ball: Ball, x: number, y: number) => Region
    getCollisionRegions: () => Region[]
    intersectsAnyCollisionRegion: (region: Region) => boolean
    mode: Ref<Direction>
    onLineHit: () => void
    paused: Ref<boolean>
    regionsIntersect: (firstRegion: Region, secondRegion: Region) => boolean
    tile: number
}

export const useLines = ({
    balls,
    bounceBallFromLineEdges,
    captureClosedAreas,
    commitRegion,
    getActiveRegionAt,
    getBallRegion,
    getCollisionRegions,
    intersectsAnyCollisionRegion,
    mode,
    onLineHit,
    paused,
    regionsIntersect,
    tile
}: UseLinesOptions) => {
    const activeLine = ref<ActiveLine | null>(null)

    const lineGrowthFrameDelay = 3
    const committedLineRegions = new WeakMap<ActiveLine, LineCommittedRegions>()

    let lineGrowthFrame = 0

    const {
        getLineDownRegion,
        getLineUpRegion,
        getNavyEdgeRegion,
        getNavyLineRegion,
        getRoseEdgeRegion,
        getRoseLineRegion
    } = useLineRegions(activeLine, tile)

    const createClickedRegion = (x: number, y: number): Region => {
        return {
            height: tile,
            id: -1,
            width: tile,
            x,
            y
        }
    }

    const createEmptyCommittedRegions = (): LineCommittedRegions => {
        return {
            navy: null,
            rose: null
        }
    }

    const getCommittedRegions = (line: ActiveLine) => {
        return committedLineRegions.get(line) ?? createEmptyCommittedRegions()
    }

    const setCommittedRegion = (line: ActiveLine, side: LineSide, region: Region) => {
        const regions = getCommittedRegions(line)

        committedLineRegions.set(line, {
            ...regions,
            [side]: region
        })
    }

    const regionsAreSame = (firstRegion: Region, secondRegion: Region) => {
        return (
            firstRegion.x === secondRegion.x &&
            firstRegion.y === secondRegion.y &&
            firstRegion.width === secondRegion.width &&
            firstRegion.height === secondRegion.height
        )
    }

    const isOwnCommittedRegion = (line: ActiveLine, region: Region) => {
        const regions = getCommittedRegions(line)

        return (
            (regions.navy !== null && regionsAreSame(regions.navy, region)) ||
            (regions.rose !== null && regionsAreSame(regions.rose, region))
        )
    }

    const lineStepHitsCollisionRegion = (line: ActiveLine, region: Region) => {
        return getCollisionRegions().some(regionToCheck => {
            if (isOwnCommittedRegion(line, regionToCheck)) return false

            return regionsIntersect(region, regionToCheck)
        })
    }

    const getStartSide = (bounds: Region, x: number, y: number): LineSide => {
        if (mode.value === 'vertical') {
            const roseDistance = y - bounds.y
            const navyDistance = bounds.y + bounds.height - (y + tile)

            return roseDistance <= navyDistance ? 'rose' : 'navy'
        }

        const roseDistance = x - bounds.x
        const navyDistance = bounds.x + bounds.width - (x + tile)

        return roseDistance <= navyDistance ? 'rose' : 'navy'
    }

    const getCommittedRegion = (side: LineSide) => {
        return side === 'rose'
            ? getLineUpRegion()
            : getLineDownRegion()
    }

    const getCommittedKey = (side: LineSide): LineCommittedKey => {
        return side === 'rose' ? 'committedRose' : 'committedNavy'
    }

    const commitLine = (line: ActiveLine, side: LineSide) => {
        const committedKey = getCommittedKey(side)

        if (line[committedKey]) return

        const region = getCommittedRegion(side)

        if (!region || region.width <= 0 || region.height <= 0) return

        line[committedKey] = true
        setCommittedRegion(line, side, region)
        commitRegion(line.direction, region)
    }

    const getVerticalLineStepData = (line: ActiveLine, lengthKey: LineLengthKey): LineStepData => {
        if (lengthKey === 'roseLength') {
            const y = line.y - (line.roseLength + tile)

            return {
                doneKey: 'doneRose',
                isOutOfBounds: y < line.bounds.y,
                lengthKey,
                region: {
                    height: tile,
                    id: -1,
                    width: tile,
                    x: line.x,
                    y
                },
                side: 'rose'
            }
        }

        const y = line.y + tile + line.navyLength

        return {
            doneKey: 'doneNavy',
            isOutOfBounds: y + tile > line.bounds.y + line.bounds.height,
            lengthKey,
            region: {
                height: tile,
                id: -1,
                width: tile,
                x: line.x,
                y
            },
            side: 'navy'
        }
    }

    const getHorizontalLineStepData = (line: ActiveLine, lengthKey: LineLengthKey): LineStepData => {
        if (lengthKey === 'roseLength') {
            const x = line.x - (line.roseLength + tile)

            return {
                doneKey: 'doneRose',
                isOutOfBounds: x < line.bounds.x,
                lengthKey,
                region: {
                    height: tile,
                    id: -1,
                    width: tile,
                    x,
                    y: line.y
                },
                side: 'rose'
            }
        }

        const x = line.x + tile + line.navyLength

        return {
            doneKey: 'doneNavy',
            isOutOfBounds: x + tile > line.bounds.x + line.bounds.width,
            lengthKey,
            region: {
                height: tile,
                id: -1,
                width: tile,
                x,
                y: line.y
            },
            side: 'navy'
        }
    }

    const getLineStepData = (line: ActiveLine, lengthKey: LineLengthKey) => {
        return line.direction === 'vertical'
            ? getVerticalLineStepData(line, lengthKey)
            : getHorizontalLineStepData(line, lengthKey)
    }

    const growLineSide = (line: ActiveLine, lengthKey: LineLengthKey) => {
        const stepData = getLineStepData(line, lengthKey)

        if (line[stepData.doneKey]) return

        if (stepData.isOutOfBounds || lineStepHitsCollisionRegion(line, stepData.region)) {
            line[stepData.doneKey] = true
            commitLine(line, stepData.side)

            return
        }

        line[stepData.lengthKey] += tile
    }

    const growLine = (line: ActiveLine) => {
        growLineSide(line, 'roseLength')
        growLineSide(line, 'navyLength')
    }

    const resetLine = () => {
        if (activeLine.value) {
            committedLineRegions.delete(activeLine.value)
        }

        activeLine.value = null
        lineGrowthFrame = 0
    }

    const finalizeLine = () => {
        captureClosedAreas(balls.value)
        resetLine()
    }

    const startLine = (x: number, y: number) => {
        if (activeLine.value || paused.value) return
        if (intersectsAnyCollisionRegion(createClickedRegion(x, y))) return

        const bounds = getActiveRegionAt(x, y)

        if (!bounds) return

        lineGrowthFrame = 0

        activeLine.value = {
            bounds,
            committedNavy: false,
            committedRose: false,
            direction: mode.value,
            doneNavy: false,
            doneRose: false,
            navyLength: 0,
            roseLength: 0,
            startSide: getStartSide(bounds, x, y),
            x,
            y
        }

        committedLineRegions.set(activeLine.value, createEmptyCommittedRegions())
    }

    const {
        bounceBallsFromLineEdges,
        checkLineBodyHit
    } = useLineCollision({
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
    })

    const updateLine = () => {
        if (!activeLine.value || paused.value) return
        if (checkLineBodyHit()) return

        lineGrowthFrame += 1

        if (lineGrowthFrame < lineGrowthFrameDelay) return

        lineGrowthFrame = 0

        const line = activeLine.value

        growLine(line)

        if (checkLineBodyHit()) return

        if (line.doneRose && line.doneNavy) {
            finalizeLine()
        }
    }

    return {
        activeLine,
        bounceBallsFromLineEdges,
        checkLineBodyHit,
        resetLine,
        startLine,
        updateLine
    }
}