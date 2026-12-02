//  Pure grid-matching algorithms kept cleanly separate from Phaser rendering.
//  Operates on a 2D array of Gem objects (or null) where each Gem has .typeIndex.

export function findMatches (grid)
{
    const rows = grid.length;
    const cols = grid[0].length;
    const matchedKeys = new Set();
    const matchedCells = [];

    const mark = (r, c) =>
    {
        const key = r + ',' + c;

        if (!matchedKeys.has(key))
        {
            matchedKeys.add(key);
            matchedCells.push({ row: r, col: c });
        }
    };

    //  Scan horizontal runs of 3 or more
    for (let r = 0; r < rows; r++)
    {
        let runStart = 0;

        for (let c = 1; c <= cols; c++)
        {
            const prev = grid[r][runStart];
            const curr = c < cols ? grid[r][c] : null;
            const same = prev && curr && prev.typeIndex === curr.typeIndex;

            if (!same)
            {
                if (prev && (c - runStart) >= 3)
                {
                    for (let k = runStart; k < c; k++)
                    {
                        mark(r, k);
                    }
                }

                runStart = c;
            }
        }
    }

    //  Scan vertical runs of 3 or more
    for (let c = 0; c < cols; c++)
    {
        let runStart = 0;

        for (let r = 1; r <= rows; r++)
        {
            const prev = grid[runStart][c];
            const curr = r < rows ? grid[r][c] : null;
            const same = prev && curr && prev.typeIndex === curr.typeIndex;

            if (!same)
            {
                if (prev && (r - runStart) >= 3)
                {
                    for (let k = runStart; k < r; k++)
                    {
                        mark(k, c);
                    }
                }

                runStart = r;
            }
        }
    }

    return matchedCells;
}

export function wouldCreateInitialMatch (typeGrid, row, col, typeIndex)
{
    //  Check two left and two above while filling a fresh board top-left to bottom-right
    if (col >= 2 && typeGrid[row][col - 1] === typeIndex && typeGrid[row][col - 2] === typeIndex)
    {
        return true;
    }

    if (row >= 2 && typeGrid[row - 1][col] === typeIndex && typeGrid[row - 2][col] === typeIndex)
    {
        return true;
    }

    return false;
}

export function hasValidMoves (grid)
{
    const rows = grid.length;
    const cols = grid[0].length;

    const testSwap = (r1, c1, r2, c2) =>
    {
        const a = grid[r1][c1];
        const b = grid[r2][c2];

        if (!a || !b || a.typeIndex === b.typeIndex)
        {
            return false;
        }

        grid[r1][c1] = b;
        grid[r2][c2] = a;
        const found = findMatches(grid).length > 0;
        grid[r1][c1] = a;
        grid[r2][c2] = b;

        return found;
    };

    for (let r = 0; r < rows; r++)
    {
        for (let c = 0; c < cols; c++)
        {
            if (c + 1 < cols && testSwap(r, c, r, c + 1))
            {
                return true;
            }

            if (r + 1 < rows && testSwap(r, c, r + 1, c))
            {
                return true;
            }
        }
    }

    return false;
}
