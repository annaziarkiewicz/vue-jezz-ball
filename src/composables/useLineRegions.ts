import type { Ref } from 'vue'

import type { ActiveLine, LineSide, Region } from '@/types/jezzBall'

type LineSideLength = 'navyLength' | 'roseLength'

export const useLineRegions = (
    activeLine: Ref<ActiveLine | null>,
    tile: number
) => {
    const getLineLengthKey = (side: LineSide): LineSideLength => {
        return side === 'rose' ? 'roseLength' : 'navyLength'
    }

    const getLineLength = (line: ActiveLine, side: LineSide) => {
        return line[getLineLengthKey(side)]
    }

    const getLineCoordinate = (line: ActiveLine) => {
        return line.direction === 'vertical' ? line.y : line.x
    }

    const getSideStartCoordinate = (line: ActiveLine, side: LineSide) => {
        if (side === 'rose') {
            return getLineCoordinate(line) - getLineLength(line, side)
        }

        return line.startSide === 'navy'
            ? getLineCoordinate(line)
            : getLineCoordinate(line) + tile
    }

    const getEdgeStartCoordinate = (line: ActiveLine, side: LineSide) => {
        if (side === 'rose') {
            return getSideStartCoordinate(line, side)
        }

        return getLineCoordinate(line) + getLineLength(line, side)
    }

    const getRegion = (
        line: ActiveLine,
        startCoordinate: number,
        length: number
    ): Region => {
        if (line.direction === 'vertical') {
            return {
                height: length,
                id: -1,
                width: tile,
                x: line.x,
                y: startCoordinate
            }
        }

        return {
            height: tile,
            id: -1,
            width: length,
            x: startCoordinate,
            y: line.y
        }
    }

    const isLineSideCommitted = (line: ActiveLine, side: LineSide) => {
        return side === 'rose'
            ? line.committedRose
            : line.committedNavy
    }

    const getLineBodyLength = (line: ActiveLine, side: LineSide) => {
        return getLineLength(line, side) - (line.startSide === side ? 0 : tile)
    }

    const getFullLineLength = (line: ActiveLine, side: LineSide) => {
        return getLineLength(line, side) + (line.startSide === side ? tile : 0)
    }

    const getLineBodyRegion = (side: LineSide): Region | null => {
        const line = activeLine.value

        if (!line || isLineSideCommitted(line, side)) return null

        const length = getLineBodyLength(line, side)

        if (length <= 0) return null

        const startCoordinate = getSideStartCoordinate(line, side) + (side === 'rose' ? tile : 0)

        return getRegion(line, startCoordinate, length)
    }

    const getLineEdgeRegion = (side: LineSide): Region | null => {
        const line = activeLine.value

        if (!line || isLineSideCommitted(line, side)) return null
        if (getLineLength(line, side) <= 0 && line.startSide !== side) return null

        return getRegion(line, getEdgeStartCoordinate(line, side), tile)
    }

    const getFullLineRegion = (side: LineSide): Region | null => {
        const line = activeLine.value

        if (!line) return null

        return getRegion(
            line,
            getSideStartCoordinate(line, side),
            getFullLineLength(line, side)
        )
    }

    const getRoseLineRegion = () => {
        return getLineBodyRegion('rose')
    }

    const getRoseEdgeRegion = () => {
        return getLineEdgeRegion('rose')
    }

    const getNavyLineRegion = () => {
        return getLineBodyRegion('navy')
    }

    const getNavyEdgeRegion = () => {
        return getLineEdgeRegion('navy')
    }

    const getLineUpRegion = () => {
        return getFullLineRegion('rose')
    }

    const getLineDownRegion = () => {
        return getFullLineRegion('navy')
    }

    return {
        getLineDownRegion,
        getLineUpRegion,
        getNavyEdgeRegion,
        getNavyLineRegion,
        getRoseEdgeRegion,
        getRoseLineRegion
    }
}