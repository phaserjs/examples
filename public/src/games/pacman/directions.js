//  Shared grid and directional constants used by Maze, Pacman, and Ghost.

export const TILE_SIZE = 16;

export const DIR_VECTORS = {
    up: { x: 0, y: -1 },
    left: { x: -1, y: 0 },
    down: { x: 0, y: 1 },
    right: { x: 1, y: 0 }
};

export const OPPOSITE = {
    up: 'down',
    down: 'up',
    left: 'right',
    right: 'left'
};

//  Classic arcade tie-break priority order when two turns tie on distance: UP, LEFT, DOWN, RIGHT
export const DIR_PRIORITY = [ 'up', 'left', 'down', 'right' ];
