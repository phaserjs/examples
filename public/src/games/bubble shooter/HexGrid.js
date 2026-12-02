//  Six pre-scaled 40x40 bubble orb sprites and matching pop particle tints
export const BUBBLE_COLORS = [
    { id: 0, key: 'bubble-red',    tint: 0xff4455 },
    { id: 1, key: 'bubble-blue',   tint: 0x3399ff },
    { id: 2, key: 'bubble-green',  tint: 0x33dd66 },
    { id: 3, key: 'bubble-yellow', tint: 0xffdd33 },
    { id: 4, key: 'bubble-purple', tint: 0xbb55ff },
    { id: 5, key: 'bubble-orange', tint: 0xff8822 }
];

export const BUBBLE_SIZE = 40;
export const BUBBLE_RADIUS = 20;
export const ROW_HEIGHT = 35;

//  HexGrid manages the staggered hexagonal bubble board: coordinate mapping,
//  nearest-cell snapping, BFS same-color cluster popping, floating-bubble
//  detachment, and ceiling drops.

export default class HexGrid
{
    constructor (scene, bounds)
    {
        this.scene = scene;
        this.left = bounds.left;
        this.right = bounds.right;
        this.baseTop = bounds.top;
        this.dangerY = bounds.dangerY;

        this.maxRows = 14;
        this.ceilingOffsetY = 0;
        this.grid = [];

        this.popEmitter = scene.add.particles(0, 0, 'bubblePop', {
            speed: { min: 45, max: 170 },
            angle: { min: 0, max: 360 },
            scale: { start: 1.2, end: 0 },
            alpha: { start: 1, end: 0 },
            lifespan: 380,
            emitting: false
        }).setDepth(15);

        this.resetGrid();
    }

    resetGrid ()
    {
        for (const row of this.grid)
        {
            for (const cell of row)
            {
                if (cell)
                {
                    cell.sprite.destroy();
                }
            }
        }

        this.ceilingOffsetY = 0;
        this.grid = [];

        for (let r = 0; r < this.maxRows; r++)
        {
            this.grid[r] = new Array(this.getColsForRow(r)).fill(null);
        }
    }

    getColsForRow (row)
    {
        //  Even rows hold 11 bubbles across 440px; odd rows are shifted right by 20px and hold 10
        return row % 2 === 0 ? 11 : 10;
    }

    cellToWorld (row, col)
    {
        const offsetX = row % 2 === 0 ? BUBBLE_RADIUS : BUBBLE_SIZE;

        return {
            x: this.left + offsetX + (col * BUBBLE_SIZE),
            y: this.baseTop + this.ceilingOffsetY + BUBBLE_RADIUS + (row * ROW_HEIGHT)
        };
    }

    populateLevel (level)
    {
        this.resetGrid();

        const colorCount = Math.min(4 + Math.floor(level / 2), BUBBLE_COLORS.length);
        const startRows = Math.min(4 + level, 7);

        for (let r = 0; r < startRows; r++)
        {
            const cols = this.getColsForRow(r);

            for (let c = 0; c < cols; c++)
            {
                //  Cluster colors gently so early layouts have inviting shots
                let colorId = Phaser.Math.Between(0, colorCount - 1);

                if (c > 0 && Math.random() < 0.35 && this.grid[r][c - 1])
                {
                    colorId = this.grid[r][c - 1].colorId;
                }

                this.placeBubble(r, c, colorId, false);
            }
        }
    }

    placeBubble (row, col, colorId, animatePop = true)
    {
        const pos = this.cellToWorld(row, col);
        const spec = BUBBLE_COLORS[colorId];
        const sprite = this.scene.add.image(pos.x, pos.y, spec.key).setDepth(5);

        if (animatePop)
        {
            sprite.setScale(1.16);
            this.scene.tweens.add({
                targets: sprite,
                scale: 1,
                duration: 120,
                ease: 'Back.easeOut'
            });
        }

        this.grid[row][col] = { row, col, colorId, sprite };
        return this.grid[row][col];
    }

    getNeighbors (row, col)
    {
        //  Odd-r staggered hexagonal neighbor offsets
        const isOdd = row % 2 === 1;
        const deltas = isOdd
            ? [ [ 0, -1 ], [ 0, 1 ], [ -1, 0 ], [ -1, 1 ], [ 1, 0 ], [ 1, 1 ] ]
            : [ [ 0, -1 ], [ 0, 1 ], [ -1, -1 ], [ -1, 0 ], [ 1, -1 ], [ 1, 0 ] ];

        const list = [];

        for (const [ dr, dc ] of deltas)
        {
            const nr = row + dr;
            const nc = col + dc;

            if (nr >= 0 && nr < this.maxRows && nc >= 0 && nc < this.getColsForRow(nr))
            {
                list.push({ row: nr, col: nc });
            }
        }

        return list;
    }

    checkCollision (x, y)
    {
        //  Hit the top ceiling?
        if (y - BUBBLE_RADIUS <= this.baseTop + this.ceilingOffsetY)
        {
            return true;
        }

        //  Check circle-to-circle distance against all occupied bubbles
        const hitDistSq = (BUBBLE_SIZE - 5) ** 2;

        for (let r = 0; r < this.maxRows; r++)
        {
            for (let c = 0; c < this.grid[r].length; c++)
            {
                const cell = this.grid[r][c];

                if (!cell)
                {
                    continue;
                }

                const dx = x - cell.sprite.x;
                const dy = y - cell.sprite.y;

                if ((dx * dx) + (dy * dy) <= hitDistSq)
                {
                    return true;
                }
            }
        }

        return false;
    }

    snapAndResolve (x, y, colorId)
    {
        //  Pick the closest empty valid hex slot to the impact coordinates
        let bestRow = 0;
        let bestCol = 0;
        let bestDistSq = Infinity;

        for (let r = 0; r < this.maxRows; r++)
        {
            const cols = this.getColsForRow(r);

            for (let c = 0; c < cols; c++)
            {
                if (this.grid[r][c])
                {
                    continue;
                }

                const pos = this.cellToWorld(r, c);
                const distSq = ((x - pos.x) ** 2) + ((y - pos.y) ** 2);

                if (distSq < bestDistSq)
                {
                    bestDistSq = distSq;
                    bestRow = r;
                    bestCol = c;
                }
            }
        }

        this.placeBubble(bestRow, bestCol, colorId, true);

        //  Flood-fill connected same-color cluster
        const cluster = this.findColorCluster(bestRow, bestCol, colorId);
        let popped = 0;
        let dropped = 0;

        if (cluster.length >= 3)
        {
            popped = cluster.length;

            for (const cell of cluster)
            {
                this.popCell(cell.row, cell.col);
            }

            //  Any bubble no longer anchored to the top ceiling detaches and falls
            const floating = this.findFloatingCells();
            dropped = floating.length;

            for (const cell of floating)
            {
                this.dropCell(cell.row, cell.col);
            }
        }

        return {
            popped,
            dropped,
            cleared: this.countRemaining() === 0,
            crossedDanger: this.hasCrossedDangerLine()
        };
    }

    findColorCluster (startRow, startCol, colorId)
    {
        const visited = new Set();
        const queue = [ { row: startRow, col: startCol } ];
        const cluster = [];

        while (queue.length > 0)
        {
            const curr = queue.shift();
            const key = curr.row + ',' + curr.col;

            if (visited.has(key))
            {
                continue;
            }

            visited.add(key);

            const cell = this.grid[curr.row][curr.col];

            if (!cell || cell.colorId !== colorId)
            {
                continue;
            }

            cluster.push(cell);

            for (const nb of this.getNeighbors(curr.row, curr.col))
            {
                if (!visited.has(nb.row + ',' + nb.col))
                {
                    queue.push(nb);
                }
            }
        }

        return cluster;
    }

    findFloatingCells ()
    {
        //  BFS downward from every occupied bubble attached to row 0 (the ceiling)
        const anchored = new Set();
        const queue = [];

        for (let c = 0; c < this.grid[0].length; c++)
        {
            if (this.grid[0][c])
            {
                anchored.add('0,' + c);
                queue.push({ row: 0, col: c });
            }
        }

        while (queue.length > 0)
        {
            const curr = queue.shift();

            for (const nb of this.getNeighbors(curr.row, curr.col))
            {
                const key = nb.row + ',' + nb.col;

                if (!anchored.has(key) && this.grid[nb.row][nb.col])
                {
                    anchored.add(key);
                    queue.push(nb);
                }
            }
        }

        const floating = [];

        for (let r = 0; r < this.maxRows; r++)
        {
            for (let c = 0; c < this.grid[r].length; c++)
            {
                if (this.grid[r][c] && !anchored.has(r + ',' + c))
                {
                    floating.push(this.grid[r][c]);
                }
            }
        }

        return floating;
    }

    popCell (row, col)
    {
        const cell = this.grid[row][col];

        if (!cell)
        {
            return;
        }

        this.grid[row][col] = null;
        const spec = BUBBLE_COLORS[cell.colorId];

        this.popEmitter.setParticleTint(spec.tint);
        this.popEmitter.explode(7, cell.sprite.x, cell.sprite.y);

        this.scene.tweens.add({
            targets: cell.sprite,
            scale: 1.35,
            alpha: 0,
            duration: 150,
            onComplete: () => cell.sprite.destroy()
        });
    }

    dropCell (row, col)
    {
        const cell = this.grid[row][col];

        if (!cell)
        {
            return;
        }

        this.grid[row][col] = null;
        const sprite = cell.sprite;
        sprite.setDepth(8);

        //  Arc detached bubbles smoothly off the bottom of the screen
        this.scene.tweens.add({
            targets: sprite,
            x: sprite.x + Phaser.Math.Between(-36, 36),
            y: 680,
            alpha: 0.3,
            duration: 520,
            ease: 'Quad.easeIn',
            onComplete: () => sprite.destroy()
        });
    }

    dropCeiling ()
    {
        this.ceilingOffsetY += ROW_HEIGHT;

        for (let r = 0; r < this.maxRows; r++)
        {
            for (let c = 0; c < this.grid[r].length; c++)
            {
                const cell = this.grid[r][c];

                if (cell)
                {
                    const pos = this.cellToWorld(r, c);
                    this.scene.tweens.add({
                        targets: cell.sprite,
                        y: pos.y,
                        duration: 180,
                        ease: 'Quad.easeOut'
                    });
                }
            }
        }

        return this.hasCrossedDangerLine();
    }

    getRemainingColors ()
    {
        const present = new Set();

        for (let r = 0; r < this.maxRows; r++)
        {
            for (const cell of this.grid[r])
            {
                if (cell)
                {
                    present.add(cell.colorId);
                }
            }
        }

        return Array.from(present);
    }

    countRemaining ()
    {
        let total = 0;

        for (let r = 0; r < this.maxRows; r++)
        {
            for (const cell of this.grid[r])
            {
                if (cell)
                {
                    total++;
                }
            }
        }

        return total;
    }

    hasCrossedDangerLine ()
    {
        for (let r = 0; r < this.maxRows; r++)
        {
            for (const cell of this.grid[r])
            {
                if (cell && (this.cellToWorld(r, cell.col).y + BUBBLE_RADIUS) >= this.dangerY)
                {
                    return true;
                }
            }
        }

        return false;
    }
}
