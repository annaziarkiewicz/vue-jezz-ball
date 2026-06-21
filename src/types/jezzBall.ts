export type BallColor = 'mint' | 'navy' | 'rose'

export type Direction = 'horizontal' | 'vertical'

export type GameOverlay = null | 'input' | 'lifeLost' | 'levelTransition' | 'lost' | 'won'

export type GameScreen = 'game' | 'highScores' | 'howToPlay' | 'menu'

export type LineSide = 'navy' | 'rose'

export type ActiveLine = {
	bounds: Region
	committedNavy: boolean
	committedRose: boolean
	direction: Direction
	doneNavy: boolean
	doneRose: boolean
	navyLength: number
	roseLength: number
	startSide: LineSide
	x: number
	y: number
}

export type Ball = {
	color: BallColor
	id: number
	speedX: number
	speedY: number
	x: number
	y: number
}

export type Lives = {
	current: number
	max: number
}

export type Region = {
	height: number
	id: number
	width: number
	x: number
	y: number
}

export type Wall = Region & {
	direction: Direction
}