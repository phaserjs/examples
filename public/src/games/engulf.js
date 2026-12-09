//  ============================================================================
//  ENGULF
//  Reimagined in Phaser 4.3 from the 1983 Atari 400/800 BASIC type-in listing
//  "Engulf" by Tim Hartnell (1982), published in:
//      Games for Your Atari Computer (Dell / Virgin Books, 1983), pp. 68-71.
//
//  Aboard the space-cruiser Battlestar, blast star-sectors into dark void to
//  totally surround the evasive Alien on all 8 adjacent squares before your
//  30 time units expire. Never fire directly onto the Alien or you will
//  destroy your own ship!
//  ============================================================================

class Example extends Phaser.Scene
{
    create ()
    {
        //  Deep space nebula sky with slowly drifting stars via Phaser 4.3 Sky
        if (this.renderer.type === Phaser.WEBGL && this.add.sky)
        {
            const sky = this.add.sky([ 0x050816, [ 0x101936, 55 ], 0x1a1033 ]).setBandHeight(0);
            sky.addStars({
                count: 200,
                layers: 2,
                color: 0xffffff,
                farColor: 0x818cf8,
                size: 2,
                farSize: 1,
                speedY: 8
            });
        }
        else
        {
            this.cameras.main.setBackgroundColor('#080d1f');
        }

        this.gfx = this.add.graphics().setDepth(4);
        this.fxGfx = this.add.graphics().setDepth(8);
        this.hudGfx = this.add.graphics().setDepth(10);

        if (!this.textures.exists('engulfDot'))
        {
            const tex = this.make.graphics({ add: false });
            tex.fillStyle(0xffffff, 1);
            tex.fillCircle(4, 4, 4);
            tex.generateTexture('engulfDot', 8, 8);
            tex.destroy();
        }

        this.blastEmitter = this.add.particles(0, 0, 'engulfDot', {
            speed: { min: 55, max: 210 },
            angle: { min: 0, max: 360 },
            scale: { start: 1.2, end: 0 },
            lifespan: 480,
            tint: [ 0x38e8ff, 0xa855f7, 0xffe066, 0xffffff ],
            emitting: false
        }).setDepth(14);

        //  10x10 grid geometry (rows/cols 0 & 9 are forbidden border, 1..8 are playable)
        this.cellSize = 44;
        this.boardX = 56;
        this.boardY = 86;

        //  Top HUD
        this.add.text(20, 14, 'ENGULF', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#38e8ff'
        }).setDepth(12);

        this.timeText = this.add.text(248, 16, 'TIME LEFT: 30', {
            fontFamily: 'monospace',
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#ffe066'
        }).setDepth(12);

        this.shotsText = this.add.text(468, 16, 'SHOTS: 0', {
            fontFamily: 'monospace',
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#e2e8f0'
        }).setDepth(12);

        this.highText = this.add.text(780, 16, 'HIGH RATING: 0', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#4ade80'
        }).setOrigin(1, 0).setDepth(12);

        //  Grid coordinate headers (2..9 matching Tim Hartnell's Atari BASIC coordinates!)
        for (let i = 1; i <= 8; i++)
        {
            this.add.text(this.boardX + i * this.cellSize + this.cellSize * 0.5, this.boardY + 14, String(i + 1), {
                fontFamily: 'monospace',
                fontSize: '13px',
                fontStyle: 'bold',
                color: '#64748b'
            }).setOrigin(0.5).setDepth(6);

            this.add.text(this.boardX + 18, this.boardY + i * this.cellSize + this.cellSize * 0.5, String(i + 1), {
                fontFamily: 'monospace',
                fontSize: '13px',
                fontStyle: 'bold',
                color: '#64748b'
            }).setOrigin(0.5).setDepth(6);
        }

        //  Right-hand Battlestar telemetry panel
        this.add.text(644, 108, 'BATTLESTAR COMPUTER', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#38e8ff'
        }).setOrigin(0.5, 0).setDepth(12);

        this.alienPosText = this.add.text(644, 140, 'ALIEN AT: 5, 5', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#c084fc'
        }).setOrigin(0.5, 0).setDepth(12);

        this.dangerTitle = this.add.text(644, 182, 'ALIEN DANGER FACTOR: 0 / 8', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffe066'
        }).setOrigin(0.5, 0).setDepth(12);

        this.logText = this.add.text(644, 256, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#cbd5e1',
            align: 'center',
            wordWrap: { width: 236 },
            lineSpacing: 6
        }).setOrigin(0.5, 0).setDepth(12);

        //  Reset button inside right panel
        const resetBg = this.add.rectangle(644, 492, 168, 36, 0x1e293b, 0.92)
            .setStrokeStyle(1.5, 0x38e8ff, 0.7)
            .setDepth(12)
            .setInteractive({ useHandCursor: true });

        this.add.text(644, 492, 'NEW MISSION (R)', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#38e8ff'
        }).setOrigin(0.5).setDepth(13);

        resetBg.on('pointerdown', () => this.startMission());

        this.add.text(400, 574, 'CLICK SECTOR (or ARROWS + SPACE): Blast Space into Void   |   Trap Alien on all 8 sides!   |   R: Reset', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(12);

        //  Input: click any cell or steer keyboard reticle
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('W,A,S,D,SPACE,ENTER,R');

        this.keys.R.on('down', () => this.startMission());
        this.keys.SPACE.on('down', () => this.handleKeyboardFire());
        this.keys.ENTER.on('down', () => this.handleKeyboardFire());

        this.cursors.left.on('down', () => this.moveCursor(-1, 0));
        this.cursors.right.on('down', () => this.moveCursor(1, 0));
        this.cursors.up.on('down', () => this.moveCursor(0, -1));
        this.cursors.down.on('down', () => this.moveCursor(0, 1));
        this.keys.A.on('down', () => this.moveCursor(-1, 0));
        this.keys.D.on('down', () => this.moveCursor(1, 0));
        this.keys.W.on('down', () => this.moveCursor(0, -1));
        this.keys.S.on('down', () => this.moveCursor(0, 1));

        this.input.on('pointermove', (pointer) =>
        {
            const cell = this.pointerToCell(pointer);

            if (cell)
            {
                this.cursorRow = cell.r;
                this.cursorCol = cell.c;
            }
        });

        this.input.on('pointerdown', (pointer) =>
        {
            if (this.state !== 'playing')
            {
                if (pointer.x < 520)
                {
                    this.startMission();
                }

                return;
            }

            const cell = this.pointerToCell(pointer);

            if (cell)
            {
                this.cursorRow = cell.r;
                this.cursorCol = cell.c;
                this.fireAtSector(cell.r, cell.c);
            }
        });

        this.highRating = 0;
        this.startMission();
    }

    startMission ()
    {
        this.state = 'playing';
        this.timeLeft = 30;
        this.shots = 0;
        this.laserFlash = 0;
        this.laserTarget = { x: 0, y: 0 };

        //  Grid values: 0 = intact star sector, 1 = Alien, 2 = void / border (matches original A(R,S))
        this.grid = [];

        for (let r = 0; r < 10; r++)
        {
            const row = [];

            for (let c = 0; c < 10; c++)
            {
                const isBorder = (r === 0 || r === 9 || c === 0 || c === 9);
                row.push(isBorder ? 2 : 0);
            }

            this.grid.push(row);
        }

        //  Spawn Alien near the center of the 8x8 inner grid
        this.alienR = Phaser.Math.Between(3, 6);
        this.alienC = Phaser.Math.Between(3, 6);
        this.grid[this.alienR][this.alienC] = 1;

        this.alienVisualX = this.cellCenterX(this.alienC);
        this.alienVisualY = this.cellCenterY(this.alienR);

        this.cursorRow = (this.alienR === 4) ? 3 : 4;
        this.cursorCol = (this.alienC === 4) ? 5 : 4;

        this.dangerFactor = this.countSurroundingBlocked(this.alienR, this.alienC);
        this.logText.setText(
            'Build a curved fence of\nblasted void around the\nAlien to herd it into\nthe border.\n\nWARNING: Firing directly\non the Alien destroys\nthe Battlestar!'
        ).setColor('#cbd5e1');

        this.refreshHud();
    }

    cellCenterX (c)
    {
        return this.boardX + c * this.cellSize + this.cellSize * 0.5;
    }

    cellCenterY (r)
    {
        return this.boardY + r * this.cellSize + this.cellSize * 0.5;
    }

    pointerToCell (pointer)
    {
        const c = Math.floor((pointer.x - this.boardX) / this.cellSize);
        const r = Math.floor((pointer.y - this.boardY) / this.cellSize);

        if (r >= 1 && r <= 8 && c >= 1 && c <= 8)
        {
            return { r, c };
        }

        return null;
    }

    moveCursor (dc, dr)
    {
        if (this.state !== 'playing')
        {
            return;
        }

        this.cursorC = Phaser.Math.Clamp(this.cursorCol + dc, 1, 8);
        this.cursorCol = this.cursorC;
        this.cursorRow = Phaser.Math.Clamp(this.cursorRow + dr, 1, 8);
    }

    handleKeyboardFire ()
    {
        if (this.state !== 'playing')
        {
            this.startMission();

            return;
        }

        this.fireAtSector(this.cursorRow, this.cursorCol);
    }

    countSurroundingBlocked (r, c)
    {
        let blocked = 0;

        for (let dr = -1; dr <= 1; dr++)
        {
            for (let dc = -1; dc <= 1; dc++)
            {
                if (dr === 0 && dc === 0)
                {
                    continue;
                }

                if (this.grid[r + dr][c + dc] === 2)
                {
                    blocked++;
                }
            }
        }

        return blocked;
    }

    fireAtSector (r, c)
    {
        const cellVal = this.grid[r][c];
        const tx = this.cellCenterX(c);
        const ty = this.cellCenterY(r);

        this.laserFlash = 0.22;
        this.laserTarget = { x: tx, y: ty };

        //  Direct hit on the Alien destroys the player (faithful to lines 5000-5030!)
        if (cellVal === 1)
        {
            this.state = 'lost';
            this.cameras.main.shake(280, 0.015);
            this.blastEmitter.explode(42, tx, ty);
            this.logText.setText(
                'YOU HIT THE ALIEN,\nCAPTAIN, AND HAVE BEEN\nDESTROYED!\n\nClick the grid or press\nSPACE to launch again.'
            ).setColor('#ff4d6d');

            return;
        }

        if (cellVal === 2)
        {
            this.logText.setText('SECTOR ALREADY DESTROYED!\nChoose an intact star\nsector to blast.').setColor('#ffe066');

            return;
        }

        //  Blast the sector into void
        this.grid[r][c] = 2;
        this.shots++;
        this.timeLeft--;
        this.blastEmitter.explode(16, tx, ty);

        //  Check if Alien is now completely engulfed (all 8 surrounding cells blocked)
        this.dangerFactor = this.countSurroundingBlocked(this.alienR, this.alienC);

        if (this.dangerFactor === 8)
        {
            const rating = Math.round(this.timeLeft * 125.67);
            this.highRating = Math.max(this.highRating, rating);
            this.state = 'won';
            this.blastEmitter.explode(44, this.alienVisualX, this.alienVisualY);

            this.logText.setText(
                `ENGULFED! WELL DONE!\n\nTook ${this.shots} shots with\n${this.timeLeft} time units left.\n\nRATING: ${rating}\nClick grid or SPACE\nfor another mission!`
            ).setColor('#4ade80');

            this.refreshHud();

            return;
        }

        if (this.timeLeft <= 0)
        {
            this.state = 'lost';
            this.logText.setText(
                'OUT OF TIME, CAPTAIN!\nThe Alien escaped into\ndeep space.\n\nClick grid or SPACE\nto try again.'
            ).setColor('#ff4d6d');
            this.refreshHud();

            return;
        }

        //  Move Alien with Tim Hartnell's exact edge-avoidance logic (lines 6125-6170)
        this.moveAlien();
        this.dangerFactor = this.countSurroundingBlocked(this.alienR, this.alienC);

        const mood = this.dangerFactor >= 6 ? 'PANICKING!' : (this.dangerFactor >= 4 ? 'ALARMED' : 'CALM');
        this.logText.setText(
            `Sector (${c + 1}, ${r + 1}) vaporized!\n\nAlien telepathy reads:\n"${mood}"\n\nKeep building your fence!`
        ).setColor('#cbd5e1');

        this.refreshHud();
    }

    moveAlien ()
    {
        //  Collect valid 8-direction moves (including staying put)
        const candidates = [];

        for (let dr = -1; dr <= 1; dr++)
        {
            for (let dc = -1; dc <= 1; dc++)
            {
                const nr = this.alienR + dr;
                const nc = this.alienC + dc;

                if (nr >= 1 && nr <= 8 && nc >= 1 && nc <= 8 && this.grid[nr][nc] !== 2)
                {
                    candidates.push({ r: nr, c: nc });
                }
            }
        }

        if (candidates.length === 0)
        {
            return;
        }

        //  Faithful to lines 6145 & 6161: prefer staying away from edges (rows/cols 3..6)
        let chosen = candidates[Phaser.Math.Between(0, candidates.length - 1)];

        for (let tries = 0; tries < 8; tries++)
        {
            const pick = candidates[Phaser.Math.Between(0, candidates.length - 1)];
            const nearEdge = (pick.r < 3 || pick.r > 6 || pick.c < 3 || pick.c > 6);

            if (!nearEdge || Math.random() > 0.7)
            {
                chosen = pick;
                break;
            }
        }

        this.grid[this.alienR][this.alienC] = 0;
        this.alienR = chosen.r;
        this.alienC = chosen.c;
        this.grid[this.alienR][this.alienC] = 1;
    }

    refreshHud ()
    {
        this.timeText.setText(`TIME LEFT: ${this.timeLeft}`).setColor(this.timeLeft <= 6 ? '#ff4d6d' : '#ffe066');
        this.shotsText.setText(`SHOTS: ${this.shots}`);
        this.highText.setText(`HIGH RATING: ${this.highRating}`);
        this.alienPosText.setText(`ALIEN AT: ${this.alienC + 1}, ${this.alienR + 1}`);
        this.dangerTitle.setText(`ALIEN DANGER FACTOR: ${this.dangerFactor} / 8`);
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;

        this.laserFlash = Math.max(0, this.laserFlash - dt);

        const targetX = this.cellCenterX(this.alienC);
        const targetY = this.cellCenterY(this.alienR);
        this.alienVisualX = Phaser.Math.Linear(this.alienVisualX, targetX, 0.24);
        this.alienVisualY = Phaser.Math.Linear(this.alienVisualY, targetY, 0.24);

        this.drawBoard(time);
    }

    drawBoard (time)
    {
        const g = this.gfx;
        const fx = this.fxGfx;
        const hud = this.hudGfx;

        g.clear();
        fx.clear();
        hud.clear();

        //  Right-side Battlestar telemetry panel box
        g.fillStyle(0x0b132b, 0.86);
        g.fillRoundedRect(514, 86, 260, 440, 14);
        g.lineStyle(2, 0x38e8ff, 0.45);
        g.strokeRoundedRect(514, 86, 260, 440, 14);

        //  8-bar Alien Danger Factor LED meter inside right panel
        for (let i = 0; i < 8; i++)
        {
            const bx = 540 + i * 26;
            const lit = (i < this.dangerFactor);
            const col = (i >= 6) ? 0x4ade80 : ((i >= 3) ? 0xffe066 : 0x38e8ff);

            g.fillStyle(lit ? col : 0x1e293b, lit ? 0.95 : 0.7);
            g.fillRoundedRect(bx, 210, 20, 22, 4);
        }

        //  Outer 10x10 cosmic containment frame
        const totalW = 10 * this.cellSize;
        g.fillStyle(0x0a1024, 0.9);
        g.fillRoundedRect(this.boardX - 6, this.boardY - 6, totalW + 12, totalW + 12, 12);
        g.lineStyle(2, 0x4f46e5, 0.75);
        g.strokeRoundedRect(this.boardX - 6, this.boardY - 6, totalW + 12, totalW + 12, 12);

        //  Draw all 100 cells
        for (let r = 0; r < 10; r++)
        {
            for (let c = 0; c < 10; c++)
            {
                const cx = this.boardX + c * this.cellSize;
                const cy = this.boardY + r * this.cellSize;
                const isBorder = (r === 0 || r === 9 || c === 0 || c === 9);
                const val = this.grid[r][c];

                if (isBorder)
                {
                    g.fillStyle(0x1e1b4b, 0.65);
                    g.fillRoundedRect(cx + 3, cy + 3, this.cellSize - 6, this.cellSize - 6, 5);
                }
                else if (val === 2)
                {
                    //  Blasted empty void sector
                    g.fillStyle(0x040712, 0.92);
                    g.fillRoundedRect(cx + 3, cy + 3, this.cellSize - 6, this.cellSize - 6, 6);
                    g.lineStyle(1, 0x1e293b, 0.7);
                    g.strokeRoundedRect(cx + 3, cy + 3, this.cellSize - 6, this.cellSize - 6, 6);
                }
                else
                {
                    //  Intact navigable star sector
                    g.fillStyle(0x172554, 0.85);
                    g.fillRoundedRect(cx + 3, cy + 3, this.cellSize - 6, this.cellSize - 6, 6);
                    g.lineStyle(1.5, 0x3b82f6, 0.45);
                    g.strokeRoundedRect(cx + 3, cy + 3, this.cellSize - 6, this.cellSize - 6, 6);

                    //  Twinkling star asterisk inside each intact sector (nod to original "*" grid!)
                    const tw = 0.55 + 0.35 * Math.sin(time * 0.004 + r * 2.1 + c * 1.7);
                    g.fillStyle(0x93c5fd, tw);
                    g.fillCircle(cx + this.cellSize * 0.5, cy + this.cellSize * 0.5, 2.4);
                }
            }
        }

        //  Targeting reticle over hovered/selected sector
        if (this.state === 'playing')
        {
            const rx = this.boardX + this.cursorCol * this.cellSize;
            const ry = this.boardY + this.cursorRow * this.cellSize;
            const onAlien = (this.cursorRow === this.alienR && this.cursorCol === this.alienC);
            const retCol = onAlien ? 0xff4d6d : 0xffe066;

            g.lineStyle(2.5, retCol, 0.95);
            g.strokeRoundedRect(rx + 2, ry + 2, this.cellSize - 4, this.cellSize - 4, 7);
        }

        //  Pulsing neon Alien entity ("A")
        const ax = this.alienVisualX;
        const ay = this.alienVisualY;
        const pulse = 1 + Math.sin(time * 0.008) * 0.1;

        fx.fillRadialGradient(ax, ay, 3, 22, [
            { color: 0xe879f9, alpha: 0.7, offset: 0 },
            { color: 0x9333ea, alpha: 0.35, offset: 0.55 },
            { color: 0x9333ea, alpha: 0, offset: 1 }
        ]);
        fx.fillCircle(ax, ay, 22 * pulse);

        fx.fillStyle(0xc026d3, 1);
        fx.fillCircle(ax, ay, 12 * pulse);
        fx.lineStyle(2, 0xf5d0fe, 0.9);
        fx.strokeCircle(ax, ay, 12 * pulse);

        //  Glowing twin eyes
        fx.fillStyle(0xffe066, 1);
        fx.fillCircle(ax - 4, ay - 2, 2.6);
        fx.fillCircle(ax + 4, ay - 2, 2.6);

        //  Cruiser plasma beam flash when firing
        if (this.laserFlash > 0)
        {
            const a = this.laserFlash / 0.22;
            fx.lineStyle(8, 0x38e8ff, a * 0.35);
            fx.lineBetween(644, 440, this.laserTarget.x, this.laserTarget.y);
            fx.lineStyle(3, 0xffffff, a);
            fx.lineBetween(644, 440, this.laserTarget.x, this.laserTarget.y);
        }

        //  HUD top/bottom bars
        hud.fillStyle(0x060a18, 0.85);
        hud.fillRect(0, 0, 800, 48);
        hud.fillRect(0, 558, 800, 42);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#050816',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
