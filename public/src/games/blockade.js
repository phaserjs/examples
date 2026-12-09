//  Blockade
//  Inspired by "Blockade" by Douglas Pinho,
//  COMPUTE!'s First Book of Atari Games (COMPUTE! Publications, 1983), Part 3, pp. 47-50.
//  Reimagined in Phaser 4.3 World3D as a neon light-cycle arena with glowing trails and 1P/2P duels.

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.cols = 34;
        this.rows = 24;
        this.targetScore = 9;
        this.stepInterval = 86;
    }

    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        if (this.renderer.type !== Phaser.WEBGL || !this.add.world3D)
        {
            this.add.text(400, 300, 'Blockade 3D requires Phaser 4.3 WebGL World3D.', {
                fontFamily: 'monospace',
                fontSize: '18px',
                color: '#ffffff'
            }).setOrigin(0.5);
            return;
        }

        this.createGridTexture();

        this.world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);
        this.world.setBackgroundColor(0x060914);
        this.world.setAmbientColor(0x283450);
        this.world.setDirectionalLight(-0.35, -1.0, -0.45, 0xdbeafe, 1.0);
        this.world.setFog(0x060914, 30, 72);
        this.world.setGlow();

        this.twoPlayer = false;
        this.demoMode = true;
        this.scores = [ 0, 0 ];
        this.matchOver = false;
        this.roundState = 'playing';
        this.blinkTimer = 0;
        this.blinkLoser = -1;
        this.stepAccum = 0;
        this.camSwing = 0;

        this.buildHud();
        this.setupInput();
        this.startRound();
    }

    createGridTexture ()
    {
        if (this.textures.exists('cyberGrid'))
        {
            return;
        }

        const tex = this.textures.createCanvas('cyberGrid', 64, 64);
        const ctx = tex.getContext();
        ctx.fillStyle = '#0c1326';
        ctx.fillRect(0, 0, 64, 64);
        ctx.strokeStyle = '#1e3a6e';
        ctx.lineWidth = 3;
        ctx.strokeRect(1.5, 1.5, 61, 61);
        ctx.strokeStyle = '#2563eb';
        ctx.lineWidth = 1;
        ctx.strokeRect(0.5, 0.5, 63, 63);
        tex.refresh();
    }

    buildHud ()
    {
        const bar = this.add.graphics().setDepth(20);
        bar.fillStyle(0x050814, 0.82);
        bar.fillRect(0, 0, 800, 56);
        bar.fillRect(0, 552, 800, 48);
        bar.lineStyle(1, 0x22d3ee, 0.45);
        bar.lineBetween(0, 56, 800, 56);
        bar.lineBetween(0, 552, 800, 552);

        this.add.text(400, 22, 'BLOCKADE 3D', {
            fontFamily: 'monospace',
            fontSize: '23px',
            fontStyle: 'bold',
            color: '#67e8f9'
        }).setOrigin(0.5).setDepth(25);

        this.p1Text = this.add.text(24, 15, 'P1: 0 / 9', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#22d3ee'
        }).setDepth(25);

        this.p2Text = this.add.text(776, 15, 'CPU: 0 / 9', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#fb7185'
        }).setOrigin(1, 0).setDepth(25);

        this.modeBtn = this.add.text(24, 38, 'MODE: 1P vs CPU [M]', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#bae6fd'
        }).setInteractive({ useHandCursor: true }).setDepth(25);

        this.modeBtn.on('pointerdown', () =>
        {
            this.demoMode = false;
            this.twoPlayer = !this.twoPlayer;
            this.scores = [ 0, 0 ];
            this.matchOver = false;
            this.startRound();
        });

        this.statusBadge = this.add.text(776, 38, 'AUTO DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#fde047'
        }).setOrigin(1, 0).setDepth(25);

        this.bannerText = this.add.text(400, 300, '', {
            fontFamily: 'monospace',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#050814dd',
            padding: { x: 18, y: 10 }
        }).setOrigin(0.5).setDepth(30).setVisible(false);

        this.add.text(400, 576, '1P: WASD or Arrows steer  •  2P: P1 WASD, P2 Arrows  •  M switch 1P/2P  •  First to 9 wins  •  R restart', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(25);
    }

    setupInput ()
    {
        const bindDir = (keyName, playerIdx, dx, dz) =>
        {
            this.input.keyboard.addKey(keyName).on('down', () =>
            {
                if (this.demoMode)
                {
                    this.demoMode = false;
                    this.scores = [ 0, 0 ];
                    this.matchOver = false;
                    this.startRound();
                    return;
                }

                const target = this.twoPlayer ? playerIdx : 0;
                this.queueTurn(target, dx, dz);
            });
        };

        bindDir('W', 0, 0, -1);
        bindDir('S', 0, 0, 1);
        bindDir('A', 0, -1, 0);
        bindDir('D', 0, 1, 0);

        bindDir('UP', 1, 0, -1);
        bindDir('DOWN', 1, 0, 1);
        bindDir('LEFT', 1, -1, 0);
        bindDir('RIGHT', 1, 1, 0);

        this.input.keyboard.addKey('M').on('down', () =>
        {
            this.demoMode = false;
            this.twoPlayer = !this.twoPlayer;
            this.scores = [ 0, 0 ];
            this.matchOver = false;
            this.startRound();
        });

        this.input.keyboard.addKey('R').on('down', () =>
        {
            this.demoMode = false;
            this.scores = [ 0, 0 ];
            this.matchOver = false;
            this.startRound();
        });
    }

    queueTurn (idx, dx, dz)
    {
        if (this.roundState !== 'playing')
        {
            return;
        }

        const r = this.racers[idx];
        //  Disallow 180-degree instant self-reversal
        if (r.dx === -dx && r.dz === -dz)
        {
            return;
        }
        r.nextDx = dx;
        r.nextDz = dz;
    }

    cellToWorld (col, row)
    {
        return {
            x: col - (this.cols - 1) * 0.5,
            z: row - (this.rows - 1) * 0.5
        };
    }

    buildCycleModel (color, accent)
    {
        const grp = this.world.addContainer(0, 0, 0);
        const body = this.world.addBox(0, 0.36, 0, 0.62, 0.38, 1.15).setTint(color).setLighting(false).setGlow(0.75);
        const canopy = this.world.addBox(0, 0.62, -0.08, 0.44, 0.24, 0.6).setTint(accent).setLighting(false).setGlow(1.0);
        const rearWheel = this.world.addBox(0, 0.26, 0.45, 0.72, 0.42, 0.35).setTint(0x1e293b);
        const frontWheel = this.world.addBox(0, 0.24, -0.46, 0.52, 0.38, 0.32).setTint(0x1e293b);
        grp.add([ body, canopy, rearWheel, frontWheel ]);
        return grp;
    }

    startRound ()
    {
        this.world.removeAll();
        this.bannerText.setVisible(false);
        this.roundState = 'playing';
        this.blinkTimer = 0;
        this.blinkLoser = -1;
        this.stepAccum = 0;

        //  Arena floor and neon perimeter borders
        const floor = this.world.addPlane(0, 0, 0, this.cols, this.rows, 'cyberGrid');
        floor.setTextureRepeat(this.cols, this.rows);

        const wallH = 1.05;
        const borderCol = 0x3b82f6;
        this.world.addBox(0, wallH * 0.5, -this.rows * 0.5 - 0.3, this.cols + 1.2, wallH, 0.6).setTint(borderCol).setLighting(false).setGlow(0.5);
        this.world.addBox(0, wallH * 0.5, this.rows * 0.5 + 0.3, this.cols + 1.2, wallH, 0.6).setTint(borderCol).setLighting(false).setGlow(0.5);
        this.world.addBox(-this.cols * 0.5 - 0.3, wallH * 0.5, 0, 0.6, wallH, this.rows).setTint(borderCol).setLighting(false).setGlow(0.5);
        this.world.addBox(this.cols * 0.5 + 0.3, wallH * 0.5, 0, 0.6, wallH, this.rows).setTint(borderCol).setLighting(false).setGlow(0.5);

        //  Occupancy grid: 0 = free, 1 = P1 trail, 2 = P2 trail
        this.grid = [];
        for (let r = 0; r < this.rows; r++)
        {
            this.grid.push(new Array(this.cols).fill(0));
        }

        const p1Col = 7;
        const p2Col = this.cols - 8;
        const startRow = Math.floor(this.rows / 2);

        this.racers = [
            {
                id: 1,
                col: p1Col,
                row: startRow,
                dx: 1,
                dz: 0,
                nextDx: 1,
                nextDz: 0,
                color: 0x06b6d4,
                accent: 0xa5f3fc,
                trailMeshes: [],
                mesh: this.buildCycleModel(0x06b6d4, 0xa5f3fc)
            },
            {
                id: 2,
                col: p2Col,
                row: startRow,
                dx: -1,
                dz: 0,
                nextDx: -1,
                nextDz: 0,
                color: 0xf43f5e,
                accent: 0xfecdd3,
                trailMeshes: [],
                mesh: this.buildCycleModel(0xf43f5e, 0xfecdd3)
            }
        ];

        this.sparks = this.world.addParticles(0, 1, 0, 'flares', {
            frame: [ 'yellow', 'white', 'blue', 'red' ],
            lifespan: { min: 450, max: 900 },
            speed: { min: 3, max: 9 },
            spread: 180,
            size: { start: 0.7, end: 0.05 },
            alpha: { start: 1, end: 0 },
            gravityY: -8,
            blendMode: 'ADD',
            frequency: -1,
            maxParticles: 90
        });

        for (let i = 0; i < 2; i++)
        {
            const r = this.racers[i];
            this.grid[r.row][r.col] = r.id;
            const pos = this.cellToWorld(r.col, r.row);
            r.mesh.setPosition(pos.x, 0, pos.z);
            this.orientCycle(r);
            const light = this.world.addLight(pos.x, 1.4, pos.z, 9, r.color, 2.2);
            light.startFollow(r.mesh, 0, 1.4, 0);
        }

        this.refreshHud();
    }

    orientCycle (racer)
    {
        //  World3D models face -Z when rotationY = 0
        if (racer.dx === 1)
        {
            racer.mesh.rotationY = -Math.PI / 2;
        }
        else if (racer.dx === -1)
        {
            racer.mesh.rotationY = Math.PI / 2;
        }
        else if (racer.dz === -1)
        {
            racer.mesh.rotationY = 0;
        }
        else
        {
            racer.mesh.rotationY = Math.PI;
        }
    }

    refreshHud ()
    {
        this.p1Text.setText('P1: ' + this.scores[0] + ' / ' + this.targetScore);
        this.p2Text.setText((this.twoPlayer ? 'P2' : 'CPU') + ': ' + this.scores[1] + ' / ' + this.targetScore);
        this.modeBtn.setText('MODE: ' + (this.twoPlayer ? '2P LOCAL [M]' : '1P vs CPU [M]'));
        this.statusBadge.setText(this.demoMode ? 'AUTO DEMO (PRESS KEY TO PLAY)' : 'FIRST TO ' + this.targetScore);
    }

    isCellFree (col, row)
    {
        return col >= 0 && col < this.cols && row >= 0 && row < this.rows && this.grid[row][col] === 0;
    }

    floodSpace (startCol, startRow, limit)
    {
        if (!this.isCellFree(startCol, startRow))
        {
            return 0;
        }

        const visited = new Set();
        const queue = [ [ startCol, startRow ] ];
        visited.add(startCol + ',' + startRow);
        let count = 0;

        while (queue.length > 0 && count < limit)
        {
            const [ c, r ] = queue.shift();
            count++;

            const dirs = [ [ 1, 0 ], [ -1, 0 ], [ 0, 1 ], [ 0, -1 ] ];
            for (let i = 0; i < dirs.length; i++)
            {
                const nc = c + dirs[i][0];
                const nr = r + dirs[i][1];
                const k = nc + ',' + nr;
                if (this.isCellFree(nc, nr) && !visited.has(k))
                {
                    visited.add(k);
                    queue.push([ nc, nr ]);
                }
            }
        }

        return count;
    }

    chooseAiMove (idx)
    {
        const r = this.racers[idx];
        const enemy = this.racers[1 - idx];
        const candidates = [
            { dx: r.dx, dz: r.dz },
            { dx: -r.dz, dz: r.dx },
            { dx: r.dz, dz: -r.dx }
        ];

        let best = candidates[0];
        let bestScore = -1e9;

        for (let i = 0; i < candidates.length; i++)
        {
            const d = candidates[i];
            const nc = r.col + d.dx;
            const nr = r.row + d.dz;

            if (!this.isCellFree(nc, nr))
            {
                continue;
            }

            const space = this.floodSpace(nc, nr, 42);
            const distEnemy = Math.abs(nc - enemy.col) + Math.abs(nr - enemy.row);
            const straightBonus = (d.dx === r.dx && d.dz === r.dz) ? 2.5 : 0;
            const centerBonus = -0.15 * (Math.abs(nc - this.cols * 0.5) + Math.abs(nr - this.rows * 0.5));
            const pressureBonus = distEnemy < 10 ? (10 - distEnemy) * 0.55 : 0;
            const score = space * 4 + straightBonus + centerBonus + pressureBonus + Phaser.Math.FloatBetween(0, 1.8);

            if (score > bestScore)
            {
                bestScore = score;
                best = d;
            }
        }

        r.nextDx = best.dx;
        r.nextDz = best.dz;
    }

    stepSimulation ()
    {
        if (this.demoMode)
        {
            this.chooseAiMove(0);
            this.chooseAiMove(1);
        }
        else if (!this.twoPlayer)
        {
            this.chooseAiMove(1);
        }

        const nextPos = [];
        const crashed = [ false, false ];

        for (let i = 0; i < 2; i++)
        {
            const r = this.racers[i];
            r.dx = r.nextDx;
            r.dz = r.nextDz;
            this.orientCycle(r);

            //  Spawn permanent neon wall behind previous position
            const oldW = this.cellToWorld(r.col, r.row);
            const seg = this.world.addBox(oldW.x, 0.38, oldW.z, 0.84, 0.72, 0.84)
                .setTint(r.color)
                .setLighting(false)
                .setGlow(0.75);
            r.trailMeshes.push(seg);

            const nc = r.col + r.dx;
            const nr = r.row + r.dz;
            nextPos.push({ col: nc, row: nr });

            if (!this.isCellFree(nc, nr))
            {
                crashed[i] = true;
            }
        }

        //  Head-on collision into the exact same tile
        if (nextPos[0].col === nextPos[1].col && nextPos[0].row === nextPos[1].row)
        {
            crashed[0] = true;
            crashed[1] = true;
        }

        if (crashed[0] || crashed[1])
        {
            this.handleCrash(crashed);
            return;
        }

        for (let i = 0; i < 2; i++)
        {
            const r = this.racers[i];
            r.col = nextPos[i].col;
            r.row = nextPos[i].row;
            this.grid[r.row][r.col] = r.id;
            const pos = this.cellToWorld(r.col, r.row);
            r.mesh.setPosition(pos.x, 0, pos.z);
        }
    }

    handleCrash (crashed)
    {
        this.roundState = 'crashed';
        this.blinkTimer = 1400;

        for (let i = 0; i < 2; i++)
        {
            if (crashed[i])
            {
                const p = this.racers[i].mesh;
                this.sparks.explode(45, p.x, 0.6, p.z);
            }
        }

        let msg = 'HEAD-ON COLLISION!';

        if (crashed[0] && crashed[1])
        {
            this.blinkLoser = 2;
        }
        else if (crashed[0])
        {
            this.scores[1]++;
            this.blinkLoser = 0;
            msg = (this.twoPlayer ? 'PLAYER 2' : 'CPU') + ' SCORES!';
        }
        else
        {
            this.scores[0]++;
            this.blinkLoser = 1;
            msg = 'PLAYER 1 SCORES!';
        }

        this.refreshHud();

        if (this.scores[0] >= this.targetScore || this.scores[1] >= this.targetScore)
        {
            if (this.demoMode)
            {
                this.scores = [ 0, 0 ];
            }
            else
            {
                this.matchOver = true;
                const champ = this.scores[0] >= this.targetScore ? 'PLAYER 1' : (this.twoPlayer ? 'PLAYER 2' : 'CPU');
                this.bannerText.setText(champ + ' WINS THE MATCH! PRESS R').setVisible(true);
                return;
            }
        }

        this.bannerText.setText(msg).setVisible(true);
    }

    update (time, delta)
    {
        if (!this.world)
        {
            return;
        }

        //  Subtle sweeping arena perspective camera
        this.camSwing = Math.sin(time * 0.0004) * 3.0;
        this.world.camera.setPosition(this.camSwing, 25.5, 22.0).lookAt(0, 0, 0.8);

        if (this.roundState === 'playing')
        {
            this.stepAccum += delta;
            while (this.stepAccum >= this.stepInterval && this.roundState === 'playing')
            {
                this.stepAccum -= this.stepInterval;
                this.stepSimulation();
            }
        }
        else if (this.roundState === 'crashed')
        {
            //  Faithful to Pinho's original: blink the losing player's trail walls!
            const flashOn = Math.floor(time / 95) % 2 === 0;
            for (let i = 0; i < 2; i++)
            {
                if (this.blinkLoser === i || this.blinkLoser === 2)
                {
                    const col = flashOn ? 0xffffff : 0x1e293b;
                    const list = this.racers[i].trailMeshes;
                    for (let j = 0; j < list.length; j++)
                    {
                        list[j].setTint(col);
                    }
                }
            }

            if (!this.matchOver)
            {
                this.blinkTimer -= delta;
                if (this.blinkTimer <= 0)
                {
                    this.startRound();
                }
            }
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#060914',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
