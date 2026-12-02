import Gem, { GEM_TYPES } from './Gem.js';
import { findMatches, wouldCreateInitialMatch, hasValidMoves } from './MatchFinder.js';

//  Board owns the 8x8 gem grid, click and drag swap input, chained Tween
//  cascades (match pop -> gravity drop -> top refill), particle bursts,
//  and automatic deadlock reshuffling.

export default class Board
{
    constructor (scene, config)
    {
        this.scene = scene;
        this.rows = config.rows || 8;
        this.cols = config.cols || 8;
        this.cellSize = config.cellSize || 64;
        this.originX = config.originX;
        this.originY = config.originY;

        this.onMatchCleared = config.onMatchCleared;
        this.onMoveCommitted = config.onMoveCommitted;
        this.onTurnFinished = config.onTurnFinished;

        this.grid = [];
        this.selectedGem = null;
        this.dragGem = null;
        this.dragStartX = 0;
        this.dragStartY = 0;
        this.isBusy = false;
        this.isLocked = false;
        this.comboDepth = 0;

        this.createBoardBacking();

        //  Glowing selection ring that highlights the currently clicked gem
        this.selectorRing = scene.add.rectangle(0, 0, this.cellSize - 4, this.cellSize - 4)
            .setStrokeStyle(3, 0xffee55)
            .setFillStyle(0xffee55, 0.14)
            .setDepth(4)
            .setVisible(false);

        //  Shared shatter particle emitter tinted per matched gem color
        this.sparks = scene.add.particles(0, 0, 'gemSpark', {
            speed: { min: 60, max: 190 },
            angle: { min: 0, max: 360 },
            scale: { start: 1.1, end: 0 },
            alpha: { start: 1, end: 0 },
            lifespan: 420,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(12);

        this.setupDragInput();
    }

    createBoardBacking ()
    {
        const boardW = this.cols * this.cellSize;
        const boardH = this.rows * this.cellSize;
        const centerX = this.originX + (boardW / 2);
        const centerY = this.originY + (boardH / 2);

        //  Outer jewel tray frame
        this.scene.add.rectangle(centerX, centerY, boardW + 18, boardH + 18, 0x1e1a42, 0.95)
            .setStrokeStyle(3, 0x554ca8)
            .setDepth(1);

        //  Subtle tiled cell backgrounds from the match3 atlas
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                const pos = this.cellToWorld(r, c);
                const cell = this.scene.add.image(pos.x, pos.y, 'match3', 'Match3_BG_05')
                    .setDisplaySize(this.cellSize - 3, this.cellSize - 3)
                    .setAlpha((r + c) % 2 === 0 ? 0.55 : 0.35)
                    .setDepth(2);

                cell.setTint(0x6666aa);
            }
        }
    }

    cellToWorld (row, col)
    {
        return {
            x: this.originX + (col * this.cellSize) + (this.cellSize / 2),
            y: this.originY + (row * this.cellSize) + (this.cellSize / 2)
        };
    }

    setupDragInput ()
    {
        //  Allow dragging a gem ~22px horizontally or vertically to swap immediately
        this.scene.input.on('pointermove', (pointer) =>
        {
            if (!this.dragGem || this.isBusy || this.isLocked || !pointer.isDown)
            {
                return;
            }

            const dx = pointer.x - this.dragStartX;
            const dy = pointer.y - this.dragStartY;
            const threshold = 22;

            if (Math.abs(dx) < threshold && Math.abs(dy) < threshold)
            {
                return;
            }

            const gem = this.dragGem;
            this.dragGem = null;

            let targetRow = gem.row;
            let targetCol = gem.col;

            if (Math.abs(dx) > Math.abs(dy))
            {
                targetCol += dx > 0 ? 1 : -1;
            }
            else
            {
                targetRow += dy > 0 ? 1 : -1;
            }

            if (targetRow >= 0 && targetRow < this.rows && targetCol >= 0 && targetCol < this.cols)
            {
                this.clearSelection();
                this.attemptSwap(gem, this.grid[targetRow][targetCol]);
            }
        });

        this.scene.input.on('pointerup', () =>
        {
            this.dragGem = null;
        });
    }

    populate ()
    {
        this.clearSelection();
        this.destroyAllGems();

        //  Pick non-matching initial gem types, retrying if the board somehow has zero moves
        let typeGrid;

        do
        {
            typeGrid = [];

            for (let r = 0; r < this.rows; r++)
            {
                typeGrid[r] = [];

                for (let c = 0; c < this.cols; c++)
                {
                    let typeIndex;

                    do
                    {
                        typeIndex = Phaser.Math.Between(0, GEM_TYPES.length - 1);
                    }
                    while (wouldCreateInitialMatch(typeGrid, r, c, typeIndex));

                    typeGrid[r][c] = typeIndex;
                }
            }
        }
        while (!hasValidMoves(typeGrid.map((row) => row.map((t) => ({ typeIndex: t })))));

        //  Spawn Gem sprites and drop them smoothly into place
        this.grid = [];
        this.isBusy = true;

        for (let r = 0; r < this.rows; r++)
        {
            this.grid[r] = [];

            for (let c = 0; c < this.cols; c++)
            {
                const pos = this.cellToWorld(r, c);
                const startY = pos.y - 260 - (r * 16);
                const gem = this.createGem(pos.x, startY, r, c, typeGrid[r][c]);

                this.grid[r][c] = gem;

                this.scene.tweens.add({
                    targets: gem,
                    y: pos.y,
                    duration: 380 + (r * 25),
                    delay: c * 22,
                    ease: 'Bounce.easeOut'
                });
            }
        }

        this.scene.time.delayedCall(620, () =>
        {
            this.isBusy = false;
        });
    }

    createGem (x, y, row, col, typeIndex)
    {
        const gem = new Gem(this.scene, x, y, row, col, typeIndex, this.cellSize - 10);

        gem.on('pointerdown', (pointer) => this.onGemPointerDown(gem, pointer));

        return gem;
    }

    onGemPointerDown (gem, pointer)
    {
        if (this.isBusy || this.isLocked)
        {
            return;
        }

        this.dragGem = gem;
        this.dragStartX = pointer.x;
        this.dragStartY = pointer.y;

        if (!this.selectedGem)
        {
            this.selectGem(gem);
            return;
        }

        if (this.selectedGem === gem)
        {
            this.clearSelection();
            return;
        }

        const isAdjacent = (Math.abs(this.selectedGem.row - gem.row) + Math.abs(this.selectedGem.col - gem.col)) === 1;

        if (isAdjacent)
        {
            const first = this.selectedGem;
            this.clearSelection();
            this.dragGem = null;
            this.attemptSwap(first, gem);
        }
        else
        {
            //  Clicking a non-adjacent gem moves selection there cleanly
            this.selectGem(gem);
        }
    }

    selectGem (gem)
    {
        this.clearSelection();
        this.selectedGem = gem;
        gem.setSelected(true);
        this.selectorRing.setPosition(gem.x, gem.y).setVisible(true);
    }

    clearSelection ()
    {
        if (this.selectedGem)
        {
            this.selectedGem.setSelected(false);
            this.selectedGem = null;
        }

        this.selectorRing.setVisible(false);
    }

    attemptSwap (gemA, gemB)
    {
        if (!gemA || !gemB)
        {
            return;
        }

        this.isBusy = true;
        this.comboDepth = 0;

        this.swapInGrid(gemA, gemB);

        const posA = this.cellToWorld(gemA.row, gemA.col);
        const posB = this.cellToWorld(gemB.row, gemB.col);

        this.scene.tweens.add({ targets: gemA, x: posA.x, y: posA.y, duration: 150, ease: 'Quad.easeOut' });
        this.scene.tweens.add({
            targets: gemB,
            x: posB.x,
            y: posB.y,
            duration: 150,
            ease: 'Quad.easeOut',
            onComplete: () =>
            {
                const matches = findMatches(this.grid);

                if (matches.length === 0)
                {
                    //  Invalid move: swap the two gems back with a gentle bounce
                    this.swapInGrid(gemA, gemB);

                    const backA = this.cellToWorld(gemA.row, gemA.col);
                    const backB = this.cellToWorld(gemB.row, gemB.col);

                    this.scene.tweens.add({ targets: gemA, x: backA.x, y: backA.y, duration: 150, ease: 'Quad.easeInOut' });
                    this.scene.tweens.add({
                        targets: gemB,
                        x: backB.x,
                        y: backB.y,
                        duration: 150,
                        ease: 'Quad.easeInOut',
                        onComplete: () =>
                        {
                            this.isBusy = false;
                        }
                    });
                }
                else
                {
                    if (this.onMoveCommitted)
                    {
                        this.onMoveCommitted();
                    }

                    this.resolveMatches(matches);
                }
            }
        });
    }

    swapInGrid (gemA, gemB)
    {
        const rA = gemA.row;
        const cA = gemA.col;
        const rB = gemB.row;
        const cB = gemB.col;

        this.grid[rA][cA] = gemB;
        this.grid[rB][cB] = gemA;

        gemA.setGridPosition(rB, cB);
        gemB.setGridPosition(rA, cA);
    }

    resolveMatches (matches)
    {
        this.comboDepth++;

        let centerX = 0;
        let centerY = 0;

        for (const cell of matches)
        {
            const gem = this.grid[cell.row][cell.col];

            if (!gem)
            {
                continue;
            }

            centerX += gem.x;
            centerY += gem.y;

            //  Burst jewel-tinted particles at each cleared tile
            this.sparks.setParticleTint(gem.color);
            this.sparks.explode(8, gem.x, gem.y);

            this.grid[cell.row][cell.col] = null;
            gem.popAndDestroy();
        }

        centerX /= matches.length;
        centerY /= matches.length;

        //  Bonus points for 4+ matches and chained cascades
        const points = matches.length * 25 * this.comboDepth;

        if (this.onMatchCleared)
        {
            this.onMatchCleared({
                count: matches.length,
                combo: this.comboDepth,
                points,
                x: centerX,
                y: centerY
            });
        }

        //  After the pop animation completes, drop remaining gems and refill columns
        this.scene.time.delayedCall(200, () => this.collapseAndRefill());
    }

    collapseAndRefill ()
    {
        let maxDuration = 200;

        for (let c = 0; c < this.cols; c++)
        {
            //  Compact surviving gems toward the bottom of the column
            let writeRow = this.rows - 1;

            for (let r = this.rows - 1; r >= 0; r--)
            {
                const gem = this.grid[r][c];

                if (gem)
                {
                    if (r !== writeRow)
                    {
                        this.grid[writeRow][c] = gem;
                        this.grid[r][c] = null;
                        gem.setGridPosition(writeRow, c);

                        const dest = this.cellToWorld(writeRow, c);
                        const fallDist = writeRow - r;
                        const dur = 140 + (fallDist * 45);
                        maxDuration = Math.max(maxDuration, dur);

                        this.scene.tweens.add({
                            targets: gem,
                            y: dest.y,
                            duration: dur,
                            ease: 'Bounce.easeOut'
                        });
                    }

                    writeRow--;
                }
            }

            //  Spawn fresh gems above the top row to fill the empty slots
            const emptyCount = writeRow + 1;

            for (let r = writeRow; r >= 0; r--)
            {
                const typeIndex = Phaser.Math.Between(0, GEM_TYPES.length - 1);
                const dest = this.cellToWorld(r, c);
                const startY = dest.y - (emptyCount * this.cellSize) - 40;
                const gem = this.createGem(dest.x, startY, r, c, typeIndex);

                this.grid[r][c] = gem;

                const dur = 200 + (emptyCount * 42);
                maxDuration = Math.max(maxDuration, dur);

                this.scene.tweens.add({
                    targets: gem,
                    y: dest.y,
                    duration: dur,
                    ease: 'Bounce.easeOut'
                });
            }
        }

        //  Check for chained cascade matches once all gems finish landing
        this.scene.time.delayedCall(maxDuration + 40, () =>
        {
            const nextMatches = findMatches(this.grid);

            if (nextMatches.length > 0)
            {
                this.resolveMatches(nextMatches);
                return;
            }

            //  If no legal swaps exist anywhere on the board, automatically reshuffle
            if (!hasValidMoves(this.grid))
            {
                this.showFloatingBanner('SHUFFLE!', 0x66eeff);
                this.populate();
                return;
            }

            this.isBusy = false;

            if (this.onTurnFinished)
            {
                this.onTurnFinished();
            }
        });
    }

    showFloatingBanner (label, tint)
    {
        const cx = this.originX + ((this.cols * this.cellSize) / 2);
        const cy = this.originY + ((this.rows * this.cellSize) / 2);

        const text = this.scene.add.bitmapText(cx, cy, 'arcade', label, 26)
            .setOrigin(0.5)
            .setTint(tint)
            .setDepth(20);

        this.scene.tweens.add({
            targets: text,
            y: cy - 48,
            alpha: 0,
            duration: 900,
            ease: 'Quad.easeOut',
            onComplete: () => text.destroy()
        });
    }

    destroyAllGems ()
    {
        for (const row of this.grid)
        {
            for (const gem of row)
            {
                if (gem)
                {
                    gem.destroy();
                }
            }
        }

        this.grid = [];
    }
}
