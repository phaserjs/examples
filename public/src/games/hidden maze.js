//  Hidden Maze
//  Inspired by "Hidden Maze" by Gary Boden (translated for Atari by Charles Brannon),
//  COMPUTE!'s First Book of Atari Games (COMPUTE! Publications, 1983), Part 2, pp. 41-44.
//  Reimagined in Phaser 4 with SDF torchlight fog-of-war, permanent corridor reveal, and sonar peek penalties.

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.gridSize = 19;
        this.cellSize = 24;
        this.boardX = Math.floor((800 - this.gridSize * this.cellSize) / 2);
        this.boardY = 78;
    }

    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.demoMode = true;
        this.demoStepTimer = 220;

        this.bgGraphics = this.add.graphics().setDepth(0);
        this.mazeGraphics = this.add.graphics().setDepth(5);
        this.fxGraphics = this.add.graphics().setDepth(12);

        this.particles = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'white' ],
            lifespan: { min: 400, max: 850 },
            speed: { min: 45, max: 180 },
            scale: { start: 0.4, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(20);

        this.drawFrame();
        this.buildHud();
        this.setupInput();
        this.startNewMaze();
    }

    drawFrame ()
    {
        const g = this.bgGraphics;
        g.fillLinearGradient(0, 0, 0, 600, [ 0x0b101d, 0x05070e ]);
        g.fillRect(0, 0, 800, 600);

        const bw = this.gridSize * this.cellSize;
        g.fillStyle(0x060810, 1);
        g.fillRoundedRect(this.boardX - 8, this.boardY - 8, bw + 16, bw + 16, 12);
        g.lineStyle(2, 0x38bdf8, 0.55);
        g.strokeRoundedRect(this.boardX - 8, this.boardY - 8, bw + 16, bw + 16, 12);

        //  Left and right telemetry panels
        const drawPanel = (px, py, pw, ph) =>
        {
            g.fillLinearGradient(px, py, px, py + ph, [ { color: 0x16223a, alpha: 0.94 }, { color: 0x0c1222, alpha: 0.96 } ]);
            g.fillRoundedRect(px, py, pw, ph, 12);
            g.lineStyle(1.5, 0x334155, 0.9);
            g.strokeRoundedRect(px, py, pw, ph, 12);
        };

        drawPanel(16, 78, 136, 224);
        drawPanel(648, 78, 136, 224);
    }

    buildHud ()
    {
        this.add.text(400, 26, 'HIDDEN MAZE', {
            fontFamily: 'monospace',
            fontSize: '26px',
            fontStyle: 'bold',
            color: '#facc15'
        }).setOrigin(0.5).setDepth(25);

        this.subTitle = this.add.text(400, 52, 'ESCAPE FROM CENTER TO UPPER-LEFT EXIT', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#94a3b8'
        }).setOrigin(0.5).setDepth(25);

        //  Left panel: Run stats
        this.add.text(84, 94, 'RUN TELEMETRY', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#7dd3fc'
        }).setOrigin(0.5, 0).setDepth(25);

        this.timeText = this.add.text(84, 122, '00:00', {
            fontFamily: 'monospace',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#fde047'
        }).setOrigin(0.5, 0).setDepth(25);

        this.stepsText = this.add.text(84, 162, 'STEPS: 0', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#e2e8f0'
        }).setOrigin(0.5, 0).setDepth(25);

        this.exploredText = this.add.text(84, 188, 'MAP: 0%', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#6ee7b7'
        }).setOrigin(0.5, 0).setDepth(25);

        this.peeksText = this.add.text(84, 214, 'PEEKS: 0', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#f9a8d4'
        }).setOrigin(0.5, 0).setDepth(25);

        this.modeText = this.add.text(84, 258, 'AUTO DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#38bdf8'
        }).setOrigin(0.5, 0).setDepth(25);

        //  Right panel: Sonar Peek button & penalty gauge
        this.add.text(716, 94, 'SONAR PEEK', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fde047'
        }).setOrigin(0.5, 0).setDepth(25);

        this.add.text(716, 118, 'Reveals full\nmaze for 3s,\nthen 3s lock!', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#cbd5e1',
            align: 'center'
        }).setOrigin(0.5, 0).setDepth(25);

        this.peekBtnBg = this.add.graphics().setDepth(24);
        this.drawPeekButton(0x2563eb, 0x1d4ed8);

        this.peekBtnLabel = this.add.text(716, 198, 'PEEK [SPACE]', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5).setDepth(26);

        const peekHit = this.add.rectangle(716, 198, 112, 38, 0x000000, 0)
            .setInteractive({ useHandCursor: true })
            .setDepth(28);

        peekHit.on('pointerdown', () =>
        {
            this.claimControl();
            this.triggerPeek();
        });

        this.peekStateText = this.add.text(716, 240, 'READY', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#6ee7b7'
        }).setOrigin(0.5, 0).setDepth(25);

        this.winBanner = this.add.text(400, 304, '', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#fef08a',
            backgroundColor: '#0f172aee',
            padding: { x: 18, y: 12 },
            align: 'center'
        }).setOrigin(0.5).setDepth(30).setVisible(false);

        this.add.text(400, 568, 'Arrows / WASD move through darkness  •  SPACE Sonar Peek (3s view + 3s freeze)  •  R new maze', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(25);
    }

    drawPeekButton (c1, c2)
    {
        const g = this.peekBtnBg;
        g.clear();
        g.fillLinearGradient(660, 179, 660, 217, [ c1, c2 ]);
        g.fillRoundedRect(660, 179, 112, 38, 8);
        g.lineStyle(1.5, 0xffffff, 0.55);
        g.strokeRoundedRect(660, 179, 112, 38, 8);
    }

    setupInput ()
    {
        this.input.keyboard.addKey('UP').on('down', () => this.tryHumanMove(0, -1));
        this.input.keyboard.addKey('DOWN').on('down', () => this.tryHumanMove(0, 1));
        this.input.keyboard.addKey('LEFT').on('down', () => this.tryHumanMove(-1, 0));
        this.input.keyboard.addKey('RIGHT').on('down', () => this.tryHumanMove(1, 0));
        this.input.keyboard.addKey('W').on('down', () => this.tryHumanMove(0, -1));
        this.input.keyboard.addKey('S').on('down', () => this.tryHumanMove(0, 1));
        this.input.keyboard.addKey('A').on('down', () => this.tryHumanMove(-1, 0));
        this.input.keyboard.addKey('D').on('down', () => this.tryHumanMove(1, 0));

        this.input.keyboard.addKey('SPACE').on('down', () =>
        {
            this.claimControl();
            this.triggerPeek();
        });

        this.input.keyboard.addKey('R').on('down', () =>
        {
            this.demoMode = false;
            this.startNewMaze();
        });
    }

    claimControl ()
    {
        if (this.demoMode)
        {
            this.demoMode = false;
            this.startNewMaze();
        }
    }

    generateMaze (size)
    {
        const grid = [];
        for (let r = 0; r < size; r++)
        {
            grid.push(new Array(size).fill(1));
        }

        const startR = 9;
        const startC = 9;
        const stack = [ { r: startR, c: startC } ];
        grid[startR][startC] = 0;

        const dirs = [
            { dr: -2, dc: 0 },
            { dr: 2, dc: 0 },
            { dr: 0, dc: -2 },
            { dr: 0, dc: 2 }
        ];

        while (stack.length > 0)
        {
            const cur = stack[stack.length - 1];
            const options = [];

            for (let i = 0; i < dirs.length; i++)
            {
                const nr = cur.r + dirs[i].dr;
                const nc = cur.c + dirs[i].dc;

                if (nr > 0 && nr < size - 1 && nc > 0 && nc < size - 1 && grid[nr][nc] === 1)
                {
                    options.push({ nr, nc, mr: cur.r + dirs[i].dr / 2, mc: cur.c + dirs[i].dc / 2 });
                }
            }

            if (options.length > 0)
            {
                const pick = Phaser.Utils.Array.GetRandom(options);
                grid[pick.mr][pick.mc] = 0;
                grid[pick.nr][pick.nc] = 0;
                stack.push({ r: pick.nr, c: pick.nc });
            }
            else
            {
                stack.pop();
            }
        }

        return grid;
    }

    startNewMaze ()
    {
        this.grid = this.generateMaze(this.gridSize);
        this.revealed = [];
        this.visited = [];

        for (let r = 0; r < this.gridSize; r++)
        {
            this.revealed.push(new Array(this.gridSize).fill(false));
            this.visited.push(new Array(this.gridSize).fill(false));
        }

        //  Start at center (9, 9); goal is upper-left corner (1, 1)
        this.player = { r: 9, c: 9 };
        this.goal = { r: 1, c: 1 };
        this.steps = 0;
        this.peeks = 0;
        this.elapsedMs = 0;
        this.peekTimer = 0;
        this.blackoutTimer = 0;
        this.sonarRadius = 0;
        this.won = false;
        this.winBanner.setVisible(false);

        this.revealAround(this.player.r, this.player.c);
        this.visited[this.player.r][this.player.c] = true;
        this.computeSolutionPath();
        this.refreshHud();
    }

    revealAround (r, c)
    {
        //  Faithful 8-neighbor permanent reveal around the player
        for (let dr = -1; dr <= 1; dr++)
        {
            for (let dc = -1; dc <= 1; dc++)
            {
                const nr = r + dr;
                const nc = c + dc;
                if (nr >= 0 && nr < this.gridSize && nc >= 0 && nc < this.gridSize)
                {
                    this.revealed[nr][nc] = true;
                }
            }
        }
    }

    tryHumanMove (dc, dr)
    {
        this.claimControl();
        this.stepPlayer(dc, dr);
    }

    stepPlayer (dc, dr)
    {
        if (this.won || this.blackoutTimer > 0)
        {
            return false;
        }

        const nr = this.player.r + dr;
        const nc = this.player.c + dc;

        if (nr < 0 || nr >= this.gridSize || nc < 0 || nc >= this.gridSize)
        {
            return false;
        }

        //  Reveal even a bumped wall so the player feels the obstacle
        this.revealed[nr][nc] = true;

        if (this.grid[nr][nc] !== 0)
        {
            return false;
        }

        this.player.r = nr;
        this.player.c = nc;
        this.steps++;
        this.visited[nr][nc] = true;
        this.revealAround(nr, nc);

        if (nr === this.goal.r && nc === this.goal.c)
        {
            this.won = true;
            const px = this.boardX + (nc + 0.5) * this.cellSize;
            const py = this.boardY + (nr + 0.5) * this.cellSize;
            this.particles.explode(36, px, py);
            this.winBanner.setText('ESCAPED IN ' + this.formatTime(this.elapsedMs) + '!\nSTEPS: ' + this.steps + '  •  PEEKS: ' + this.peeks + '\nPRESS R FOR NEW MAZE').setVisible(true);

            if (this.demoMode)
            {
                this.time.delayedCall(1800, () =>
                {
                    if (this.demoMode)
                    {
                        this.startNewMaze();
                    }
                });
            }
        }

        this.refreshHud();
        return true;
    }

    triggerPeek ()
    {
        if (this.won || this.peekTimer > 0 || this.blackoutTimer > 0)
        {
            return;
        }

        this.peeks++;
        this.peekTimer = 3000;
        this.sonarRadius = 10;
        this.refreshHud();
    }

    computeSolutionPath ()
    {
        this.demoPath = [];
        const queue = [ { r: this.player.r, c: this.player.c } ];
        const parent = {};
        const key = (r, c) => r + ',' + c;
        parent[key(this.player.r, this.player.c)] = null;

        while (queue.length > 0)
        {
            const cur = queue.shift();
            if (cur.r === this.goal.r && cur.c === this.goal.c)
            {
                break;
            }

            const dirs = [
                { dr: -1, dc: 0 },
                { dr: 1, dc: 0 },
                { dr: 0, dc: -1 },
                { dr: 0, dc: 1 }
            ];

            for (let i = 0; i < dirs.length; i++)
            {
                const nr = cur.r + dirs[i].dr;
                const nc = cur.c + dirs[i].dc;
                const nk = key(nr, nc);

                if (nr >= 0 && nr < this.gridSize && nc >= 0 && nc < this.gridSize && this.grid[nr][nc] === 0 && !(nk in parent))
                {
                    parent[nk] = { prev: key(cur.r, cur.c), dr: dirs[i].dr, dc: dirs[i].dc };
                    queue.push({ r: nr, c: nc });
                }
            }
        }

        let k = key(this.goal.r, this.goal.c);
        while (parent[k])
        {
            this.demoPath.unshift({ dr: parent[k].dr, dc: parent[k].dc });
            k = parent[k].prev;
        }
    }

    formatTime (ms)
    {
        const total = Math.floor(ms / 1000);
        const m = Math.floor(total / 60);
        const s = total % 60;
        return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    }

    refreshHud ()
    {
        let revealedCount = 0;
        const total = this.gridSize * this.gridSize;
        for (let r = 0; r < this.gridSize; r++)
        {
            for (let c = 0; c < this.gridSize; c++)
            {
                if (this.revealed[r][c])
                {
                    revealedCount++;
                }
            }
        }

        this.timeText.setText(this.formatTime(this.elapsedMs));
        this.stepsText.setText('STEPS: ' + this.steps);
        this.exploredText.setText('MAP: ' + Math.round((revealedCount / total) * 100) + '%');
        this.peeksText.setText('PEEKS: ' + this.peeks);
        this.modeText.setText(this.demoMode ? 'AUTO DEMO' : 'LIVE RUN');

        if (this.peekTimer > 0)
        {
            this.peekStateText.setText('PEEK ' + (this.peekTimer / 1000).toFixed(1) + 's').setColor('#fde047');
            this.drawPeekButton(0xd97706, 0x92400e);
        }
        else if (this.blackoutTimer > 0)
        {
            this.peekStateText.setText('LOCK ' + (this.blackoutTimer / 1000).toFixed(1) + 's').setColor('#f87171');
            this.drawPeekButton(0x991b1b, 0x7f1d1d);
        }
        else
        {
            this.peekStateText.setText('READY').setColor('#6ee7b7');
            this.drawPeekButton(0x2563eb, 0x1d4ed8);
        }
    }

    update (time, delta)
    {
        if (!this.won)
        {
            this.elapsedMs += delta;
            this.timeText.setText(this.formatTime(this.elapsedMs));
        }

        if (this.peekTimer > 0)
        {
            this.peekTimer -= delta;
            this.sonarRadius += delta * 0.42;
            if (this.peekTimer <= 0)
            {
                this.peekTimer = 0;
                this.blackoutTimer = 3000;
            }
            this.refreshHud();
        }
        else if (this.blackoutTimer > 0)
        {
            this.blackoutTimer -= delta;
            if (this.blackoutTimer <= 0)
            {
                this.blackoutTimer = 0;
            }
            this.refreshHud();
        }

        if (this.demoMode && !this.won && this.blackoutTimer <= 0)
        {
            this.demoStepTimer -= delta;
            if (this.demoStepTimer <= 0)
            {
                this.demoStepTimer = 210;
                if (this.demoPath.length > 0)
                {
                    const step = this.demoPath.shift();
                    this.stepPlayer(step.dc, step.dr);
                }
            }
        }

        this.renderMaze(time);
    }

    renderMaze (time)
    {
        const g = this.mazeGraphics;
        const fx = this.fxGraphics;
        g.clear();
        fx.clear();

        const peeking = this.peekTimer > 0;
        const blackout = this.blackoutTimer > 0;
        const cs = this.cellSize;

        for (let r = 0; r < this.gridSize; r++)
        {
            for (let c = 0; c < this.gridSize; c++)
            {
                const x = this.boardX + c * cs;
                const y = this.boardY + r * cs;
                const isKnown = this.revealed[r][c] || peeking || this.won;

                if (blackout && !(r === this.player.r && c === this.player.c))
                {
                    g.fillStyle(0x09040a, 1);
                    g.fillRect(x, y, cs, cs);
                    continue;
                }

                if (!isKnown)
                {
                    //  Unexplored fog tile
                    g.fillStyle(0x080c17, 1);
                    g.fillRect(x, y, cs, cs);
                    continue;
                }

                if (this.grid[r][c] === 1)
                {
                    const wallTop = peeking && !this.revealed[r][c] ? 0x6b5b2a : 0x3c5b82;
                    const wallBot = peeking && !this.revealed[r][c] ? 0x3d3115 : 0x1c2b42;
                    g.fillLinearGradient(x, y, x, y + cs, [ wallTop, wallBot ]);
                    g.fillRoundedRect(x + 1, y + 1, cs - 2, cs - 2, 4);
                    g.lineStyle(1, 0x7dd3fc, peeking ? 0.35 : 0.28);
                    g.strokeRoundedRect(x + 1, y + 1, cs - 2, cs - 2, 4);
                }
                else
                {
                    g.fillStyle(this.visited[r][c] ? 0x162238 : 0x101829, 1);
                    g.fillRect(x, y, cs, cs);

                    if (this.visited[r][c])
                    {
                        g.fillStyle(0x38bdf8, 0.22);
                        g.fillCircle(x + cs * 0.5, y + cs * 0.5, 2.5);
                    }
                }
            }
        }

        //  Subtle exit beacon in top-left corner (always faintly pulsing so the player knows which way to head)
        const gx = this.boardX + (this.goal.c + 0.5) * cs;
        const gy = this.boardY + (this.goal.r + 0.5) * cs;
        const exitPulse = 8 + Math.sin(time * 0.006) * 2.5;
        fx.fillRadialGradient(gx, gy, 2, exitPulse + 8, [ { color: 0x4ade80, alpha: 0.9 }, { color: 0x166534, alpha: 0 } ]);
        fx.fillCircle(gx, gy, exitPulse + 8);
        fx.fillStyle(0x86efac, 1);
        fx.fillCircle(gx, gy, 5.5);

        //  Player torchlight aura and avatar
        const px = this.boardX + (this.player.c + 0.5) * cs;
        const py = this.boardY + (this.player.r + 0.5) * cs;

        if (!blackout)
        {
            fx.fillRadialGradient(px, py, 4, cs * 2.4, [ { color: 0xfef08a, alpha: 0.42 }, { color: 0xf59e0b, alpha: 0.14 }, { color: 0xf59e0b, alpha: 0 } ]);
            fx.fillCircle(px, py, cs * 2.4);
        }
        else
        {
            //  Red blackout penalty ring
            const frac = this.blackoutTimer / 3000;
            fx.lineStyle(3, 0xf87171, 0.9);
            fx.beginPath();
            fx.arc(px, py, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
            fx.strokePath();
        }

        fx.fillRadialGradient(px - 2, py - 2, 1, 9, [ 0xffffff, 0xfacc15 ]);
        fx.fillCircle(px, py, 7.5);
        fx.lineStyle(1.5, 0xffffff, 0.95);
        fx.strokeCircle(px, py, 7.5);

        //  Sonar sweep ring when Peeking
        if (peeking && this.sonarRadius < 380)
        {
            fx.lineStyle(2.5, 0xfde047, Math.max(0, 1 - this.sonarRadius / 380));
            fx.strokeCircle(px, py, this.sonarRadius);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#070a14',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
