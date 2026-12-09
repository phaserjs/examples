//  Mastermaze
//  Inspired by "Mastermaze: Mazing in Three Dimensions" by Kenneth S. Szajda,
//  COMPUTE!'s First Book of Atari Games (COMPUTE! Publications, 1983), Part 2, pp. 21-32.
//  Reimagined in Phaser 4.3 World3D as a glowing stacked multi-level crystal labyrinth.

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.gridSize = 11;
        this.cellSize = 1.65;
        this.floorGap = 4.2;
        this.levelCounts = [ 3, 4, 5 ];
        this.levelCountIdx = 0;
        this.invisibleMode = false;
    }

    create ()
    {
        if (this.renderer.type !== Phaser.WEBGL || !this.add.world3D)
        {
            this.add.text(400, 300, 'Mastermaze requires Phaser 4.3 WebGL World3D.', {
                fontFamily: 'monospace',
                fontSize: '18px',
                color: '#ffffff'
            }).setOrigin(0.5);
            return;
        }

        //  Supersampled 2x World3D viewport for razor-sharp labyrinth geometry
        this.world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);
        this.world.setBackgroundColor(0x090d1a);
        this.world.setAmbientColor(0x3a4868);
        this.world.setDirectionalLight(-0.45, -1.0, -0.35, 0xe8f2ff, 1.15);
        this.world.setFog(0x090d1a, 24, 62);
        this.world.setGlow();

        this.camYaw = 0.0;
        this.camTargetY = 0;
        this.camCurrentY = 0;
        this.demoMode = true;
        this.demoStepTimer = 260;
        this.demoPath = [];
        this.elapsedMs = 0;
        this.won = false;
        this.warpMessageTimer = 0;

        this.buildHud();
        this.setupInput();
        this.buildNewLabyrinth();
    }

    buildHud ()
    {
        const bar = this.add.graphics().setDepth(20);
        bar.fillStyle(0x080c18, 0.82);
        bar.fillRect(0, 0, 800, 56);
        bar.fillRect(0, 550, 800, 50);
        bar.lineStyle(1, 0x38bdf8, 0.45);
        bar.lineBetween(0, 56, 800, 56);
        bar.lineBetween(0, 550, 800, 550);

        this.add.text(400, 22, 'MASTERMAZE 3D', {
            fontFamily: 'monospace',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#7dd3fc'
        }).setOrigin(0.5).setDepth(25);

        this.levelText = this.add.text(20, 14, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#f8fafc'
        }).setDepth(25);

        this.subHudText = this.add.text(20, 35, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#94a3b8'
        }).setDepth(25);

        this.timerText = this.add.text(780, 14, '00:00', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#fde047'
        }).setOrigin(1, 0).setDepth(25);

        this.modeText = this.add.text(780, 35, 'AUTO DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#67e8f9'
        }).setOrigin(1, 0).setDepth(25);

        this.bannerText = this.add.text(400, 74, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#fde047',
            backgroundColor: '#0f172acc',
            padding: { x: 12, y: 5 }
        }).setOrigin(0.5).setDepth(25).setVisible(false);

        //  Interactive side badges for Invisible toggle and Levels count
        this.visBtn = this.add.text(20, 72, 'MODE: VISIBLE [V]', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#c4b5fd',
            backgroundColor: '#1e1b4bcc',
            padding: { x: 8, y: 5 }
        }).setInteractive({ useHandCursor: true }).setDepth(25);

        this.visBtn.on('pointerdown', () =>
        {
            this.claimControl();
            this.invisibleMode = !this.invisibleMode;
            this.updateVisibility();
            this.refreshHud();
        });

        this.lvlBtn = this.add.text(780, 72, 'FLOORS: 3 [L]', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#7dd3fc',
            backgroundColor: '#0c4a6ecc',
            padding: { x: 8, y: 5 }
        }).setOrigin(1, 0).setInteractive({ useHandCursor: true }).setDepth(25);

        this.lvlBtn.on('pointerdown', () =>
        {
            this.claimControl();
            this.levelCountIdx = (this.levelCountIdx + 1) % this.levelCounts.length;
            this.buildNewLabyrinth();
        });

        this.add.text(400, 575, 'Arrows/WASD move  •  SPACE warp on + shaft (one-way!)  •  Q/E rotate  •  V fog  •  L floors  •  R reset', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(25);
    }

    setupInput ()
    {
        this.input.keyboard.addKey('UP').on('down', () => this.handleMove(0, -1));
        this.input.keyboard.addKey('DOWN').on('down', () => this.handleMove(0, 1));
        this.input.keyboard.addKey('LEFT').on('down', () => this.handleMove(-1, 0));
        this.input.keyboard.addKey('RIGHT').on('down', () => this.handleMove(1, 0));
        this.input.keyboard.addKey('W').on('down', () => this.handleMove(0, -1));
        this.input.keyboard.addKey('S').on('down', () => this.handleMove(0, 1));
        this.input.keyboard.addKey('A').on('down', () => this.handleMove(-1, 0));
        this.input.keyboard.addKey('D').on('down', () => this.handleMove(1, 0));

        const tryWarp = () =>
        {
            this.claimControl();
            this.activateTunnel();
        };

        this.input.keyboard.addKey('SPACE').on('down', tryWarp);
        this.input.keyboard.addKey('ENTER').on('down', tryWarp);

        this.input.keyboard.addKey('V').on('down', () =>
        {
            this.claimControl();
            this.invisibleMode = !this.invisibleMode;
            this.updateVisibility();
            this.refreshHud();
        });

        this.input.keyboard.addKey('L').on('down', () =>
        {
            this.claimControl();
            this.levelCountIdx = (this.levelCountIdx + 1) % this.levelCounts.length;
            this.buildNewLabyrinth();
        });

        this.input.keyboard.addKey('R').on('down', () =>
        {
            this.demoMode = false;
            this.buildNewLabyrinth();
        });

        this.keyQ = this.input.keyboard.addKey('Q');
        this.keyE = this.input.keyboard.addKey('E');
    }

    claimControl ()
    {
        if (this.demoMode)
        {
            this.demoMode = false;
            this.demoPath = [];
            this.refreshHud();
        }
    }

    generateMazeGrid (size)
    {
        const grid = [];

        for (let r = 0; r < size; r++)
        {
            grid.push(new Array(size).fill(1));
        }

        const stack = [ { r: 1, c: 1 } ];
        grid[1][1] = 0;

        const dirs = [
            { dr: -2, dc: 0 },
            { dr: 2, dc: 0 },
            { dr: 0, dc: -2 },
            { dr: 0, dc: 2 }
        ];

        while (stack.length > 0)
        {
            const cur = stack[stack.length - 1];
            const choices = [];

            for (let i = 0; i < dirs.length; i++)
            {
                const nr = cur.r + dirs[i].dr;
                const nc = cur.c + dirs[i].dc;

                if (nr > 0 && nr < size - 1 && nc > 0 && nc < size - 1 && grid[nr][nc] === 1)
                {
                    choices.push({ nr, nc, mr: cur.r + dirs[i].dr / 2, mc: cur.c + dirs[i].dc / 2 });
                }
            }

            if (choices.length > 0)
            {
                const pick = Phaser.Utils.Array.GetRandom(choices);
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

    buildNewLabyrinth ()
    {
        this.world.removeAll();
        this.numLevels = this.levelCounts[this.levelCountIdx];
        this.grids = [];
        this.revealed = [];
        this.tunnels = [];
        this.floorMeshes = [];
        this.portalMeshes = [];
        this.elapsedMs = 0;
        this.won = false;
        this.moves = 0;
        this.tunnelsUsed = 0;
        this.player = { lvl: 0, r: 1, c: 1 };

        //  Generate one perfect maze per level
        for (let lvl = 0; lvl < this.numLevels; lvl++)
        {
            this.grids.push(this.generateMazeGrid(this.gridSize));
            const vis = [];
            for (let r = 0; r < this.gridSize; r++)
            {
                vis.push(new Array(this.gridSize).fill(false));
            }
            this.revealed.push(vis);
            this.tunnels.push([]);
        }

        //  Place 5 vertical + tunnels per level, guaranteeing a descending path across all levels
        const oddCoords = [];
        for (let r = 1; r < this.gridSize - 1; r += 2)
        {
            for (let c = 1; c < this.gridSize - 1; c += 2)
            {
                if ((r === 1 && c === 1) || (r === this.gridSize - 2 && c === this.gridSize - 2))
                {
                    continue;
                }
                oddCoords.push({ r, c });
            }
        }

        for (let lvl = 0; lvl < this.numLevels; lvl++)
        {
            const pool = Phaser.Utils.Array.Shuffle(oddCoords.slice());
            const picks = pool.slice(0, 5);

            for (let i = 0; i < picks.length; i++)
            {
                let targetLvl;

                if (i < 2 && lvl < this.numLevels - 1)
                {
                    targetLvl = lvl + 1;
                }
                else if (i === 2 && lvl > 0)
                {
                    targetLvl = lvl - 1;
                }
                else
                {
                    targetLvl = Phaser.Math.Between(0, this.numLevels - 1);
                    if (targetLvl === lvl)
                    {
                        targetLvl = (lvl + 1) % this.numLevels;
                    }
                }

                this.tunnels[lvl].push({
                    r: picks[i].r,
                    c: picks[i].c,
                    targetLvl,
                    used: false
                });
            }
        }

        this.build3DScene();
        this.revealAroundPlayer();
        this.updateVisibility();
        this.positionPlayerMesh(true);
        this.computeDemoPath();
        this.refreshHud();
    }

    cellToWorld (lvl, r, c)
    {
        const half = (this.gridSize - 1) * 0.5;
        return {
            x: (c - half) * this.cellSize,
            y: -lvl * this.floorGap,
            z: (r - half) * this.cellSize
        };
    }

    build3DScene ()
    {
        const floorPalettes = [
            { floor: 0x10203a, wall: 0x38bdf8, trim: 0x7dd3fc },
            { floor: 0x161b3a, wall: 0x818cf8, trim: 0xc4b5fd },
            { floor: 0x122633, wall: 0x2dd4bf, trim: 0x99f6e4 },
            { floor: 0x261836, wall: 0xe879f9, trim: 0xf5d0fe },
            { floor: 0x2a1c16, wall: 0xfb923c, trim: 0xfed7aa }
        ];

        const boardW = this.gridSize * this.cellSize;

        for (let lvl = 0; lvl < this.numLevels; lvl++)
        {
            const pal = floorPalettes[lvl % floorPalettes.length];
            const fy = -lvl * this.floorGap;
            const meshes = { base: null, walls: [], markers: [] };

            //  Floor slab
            const base = this.world.addBox(0, fy - 0.14, 0, boardW + 0.3, 0.24, boardW + 0.3)
                .setTint(pal.floor);
            meshes.base = base;

            //  Maze walls
            for (let r = 0; r < this.gridSize; r++)
            {
                for (let c = 0; c < this.gridSize; c++)
                {
                    if (this.grids[lvl][r][c] === 1)
                    {
                        const pos = this.cellToWorld(lvl, r, c);
                        const box = this.world.addBox(pos.x, fy + 0.55, pos.z, this.cellSize * 0.94, 1.08, this.cellSize * 0.94)
                            .setTint(pal.wall);
                        meshes.walls.push({ mesh: box, r, c });
                    }
                }
            }

            //  Start S marker on top floor
            if (lvl === 0)
            {
                const sp = this.cellToWorld(0, 1, 1);
                const startPad = this.world.addCylinder(sp.x, fy + 0.04, sp.z, 0.58, 0.08, null, null, 12)
                    .setTint(0x22c55e)
                    .setLighting(false)
                    .setGlow(0.7);
                meshes.markers.push(startPad);
            }

            //  Finish F golden beacon on bottom floor
            if (lvl === this.numLevels - 1)
            {
                const fp = this.cellToWorld(lvl, this.gridSize - 2, this.gridSize - 2);
                const finishPad = this.world.addCylinder(fp.x, fy + 0.06, fp.z, 0.64, 0.1, null, null, 16)
                    .setTint(0xfacc15)
                    .setLighting(false)
                    .setGlow(1.0);
                this.finishCrystal = this.world.addMesh(fp.x, fy + 1.0, fp.z, 'sphere8flat')
                    .setScale(0.42, 0.72, 0.42)
                    .setTint(0xfef08a)
                    .setLighting(false)
                    .setGlow(1.0);
                meshes.markers.push(finishPad, this.finishCrystal);
            }

            //  Vertical + tunnel pads and shafts
            const levelPortals = [];

            for (let i = 0; i < this.tunnels[lvl].length; i++)
            {
                const t = this.tunnels[lvl][i];
                const tp = this.cellToWorld(lvl, t.r, t.c);
                const down = t.targetLvl > lvl;
                const col = down ? 0x22d3ee : 0xf472b6;

                const pad = this.world.addCylinder(tp.x, fy + 0.05, tp.z, 0.54, 0.08, null, null, 12)
                    .setTint(col)
                    .setLighting(false)
                    .setGlow(0.85);

                const beam = this.world.addCylinder(tp.x, fy + 0.78, tp.z, 0.16, 1.45, null, null, 10)
                    .setTint(col)
                    .setAlpha(0.65)
                    .setLighting(false)
                    .setGlow(0.9);

                levelPortals.push({ tunnel: t, pad, beam, color: col });
            }

            this.floorMeshes.push(meshes);
            this.portalMeshes.push(levelPortals);
        }

        //  Glowing 3D explorer orb + point light
        this.playerGroup = this.world.addContainer(0, 0, 0);
        this.playerBody = this.world.addSphere(0, 0.58, 0, 0.44, null, null, 14)
            .setTint(0xfffbeb)
            .setLighting(false)
            .setGlow(1.0);
        this.playerRing = this.world.addCylinder(0, 0.14, 0, 0.55, 0.08, null, null, 16)
            .setTint(0x38bdf8)
            .setLighting(false)
            .setGlow(0.9);
        this.playerGroup.add([ this.playerBody, this.playerRing ]);

        this.playerLight = this.world.addLight(0, 1.4, 0, 10, 0x7dd3fc, 2.2);
        this.playerLight.startFollow(this.playerGroup, 0, 1.3, 0);
    }

    positionPlayerMesh (snap)
    {
        const target = this.cellToWorld(this.player.lvl, this.player.r, this.player.c);
        this.camTargetY = target.y;

        if (snap)
        {
            this.playerGroup.setPosition(target.x, target.y, target.z);
            this.camCurrentY = target.y;
        }
        else
        {
            this.tweens.killTweensOf(this.playerGroup);
            this.tweens.add({
                targets: this.playerGroup,
                x: target.x,
                y: target.y,
                z: target.z,
                duration: 130,
                ease: 'Cubic.Out'
            });
        }
    }

    revealAroundPlayer ()
    {
        const lvl = this.player.lvl;

        for (let dr = -1; dr <= 1; dr++)
        {
            for (let dc = -1; dc <= 1; dc++)
            {
                const nr = this.player.r + dr;
                const nc = this.player.c + dc;

                if (nr >= 0 && nr < this.gridSize && nc >= 0 && nc < this.gridSize)
                {
                    this.revealed[lvl][nr][nc] = true;
                }
            }
        }
    }

    updateVisibility ()
    {
        for (let lvl = 0; lvl < this.numLevels; lvl++)
        {
            //  Hide floors above the player so they never obstruct the active level
            const showFloor = lvl >= this.player.lvl;
            const fm = this.floorMeshes[lvl];
            const isCurrent = lvl === this.player.lvl;

            fm.base.setVisible(showFloor);

            for (let i = 0; i < fm.walls.length; i++)
            {
                const w = fm.walls[i];
                if (!showFloor)
                {
                    w.mesh.setVisible(false);
                }
                else if (this.invisibleMode && isCurrent)
                {
                    const isBorder = w.r === 0 || w.c === 0 || w.r === this.gridSize - 1 || w.c === this.gridSize - 1;
                    w.mesh.setVisible(isBorder || this.revealed[lvl][w.r][w.c]);
                }
                else if (this.invisibleMode && !isCurrent)
                {
                    w.mesh.setVisible(false);
                }
                else
                {
                    w.mesh.setVisible(true);
                }
            }

            for (let i = 0; i < fm.markers.length; i++)
            {
                fm.markers[i].setVisible(showFloor);
            }

            const portals = this.portalMeshes[lvl];
            for (let i = 0; i < portals.length; i++)
            {
                const p = portals[i];
                const visiblePad = showFloor && (!this.invisibleMode || !isCurrent ? showFloor && !this.invisibleMode : this.revealed[lvl][p.tunnel.r][p.tunnel.c]);
                p.pad.setVisible(visiblePad);
                p.beam.setVisible(visiblePad && !p.tunnel.used);

                if (p.tunnel.used)
                {
                    p.pad.setTint(0x475569).setGlow(0);
                }
            }
        }
    }

    getTunnelAt (lvl, r, c)
    {
        const list = this.tunnels[lvl];
        for (let i = 0; i < list.length; i++)
        {
            if (list[i].r === r && list[i].c === c)
            {
                return list[i];
            }
        }
        return null;
    }

    handleMove (dc, dr)
    {
        this.claimControl();
        this.stepPlayer(dc, dr);
    }

    stepPlayer (dc, dr)
    {
        if (this.won)
        {
            return false;
        }

        const nr = this.player.r + dr;
        const nc = this.player.c + dc;

        if (nr < 0 || nr >= this.gridSize || nc < 0 || nc >= this.gridSize)
        {
            return false;
        }

        if (this.grids[this.player.lvl][nr][nc] !== 0)
        {
            return false;
        }

        this.player.r = nr;
        this.player.c = nc;
        this.moves++;
        this.revealAroundPlayer();
        this.positionPlayerMesh(false);
        this.updateVisibility();

        //  Check if standing on an active vertical tunnel
        const tunnel = this.getTunnelAt(this.player.lvl, nr, nc);
        if (tunnel && !tunnel.used)
        {
            const arrow = tunnel.targetLvl > this.player.lvl ? 'DOWN' : 'UP';
            this.showBanner('PORTAL TO LEVEL ' + (tunnel.targetLvl + 1) + ' (' + arrow + ') — PRESS SPACE TO WARP', 2400);
        }

        //  Check Finish cell (bottom-right of deepest floor)
        if (this.player.lvl === this.numLevels - 1 && nr === this.gridSize - 2 && nc === this.gridSize - 2)
        {
            this.won = true;
            this.showBanner('MASTERMAZE ESCAPED IN ' + this.formatTime(this.elapsedMs) + '! PRESS R FOR NEW MAZE', 99999);
            if (this.demoMode)
            {
                this.time.delayedCall(1800, () =>
                {
                    if (this.demoMode)
                    {
                        this.buildNewLabyrinth();
                    }
                });
            }
        }

        this.refreshHud();
        return true;
    }

    activateTunnel ()
    {
        if (this.won)
        {
            return false;
        }

        const tunnel = this.getTunnelAt(this.player.lvl, this.player.r, this.player.c);

        if (!tunnel || tunnel.used)
        {
            return false;
        }

        //  Exact original rule: warp to linked floor and permanently seal the tunnel
        tunnel.used = true;
        this.tunnelsUsed++;
        this.player.lvl = tunnel.targetLvl;
        this.revealAroundPlayer();
        this.positionPlayerMesh(false);
        this.updateVisibility();
        this.showBanner('WARPED TO LEVEL ' + (this.player.lvl + 1) + ' — SHAFT SEALED!', 1800);
        this.refreshHud();
        return true;
    }

    showBanner (msg, duration)
    {
        this.bannerText.setText(msg).setVisible(true);
        this.warpMessageTimer = duration;
    }

    formatTime (ms)
    {
        const totalSec = Math.floor(ms / 1000);
        const mins = Math.floor(totalSec / 60);
        const secs = totalSec % 60;
        return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
    }

    refreshHud ()
    {
        const openCount = this.tunnels[this.player.lvl].filter(t => !t.used).length;
        this.levelText.setText('LEVEL ' + (this.player.lvl + 1) + ' / ' + this.numLevels);
        this.subHudText.setText('ACTIVE SHAFTS: ' + openCount + '   MOVES: ' + this.moves);
        this.timerText.setText(this.formatTime(this.elapsedMs));
        this.modeText.setText(this.demoMode ? 'AUTO DEMO' : (this.invisibleMode ? 'FOG MODE' : 'EXPLORING'));
        this.visBtn.setText('MODE: ' + (this.invisibleMode ? 'INVISIBLE [V]' : 'VISIBLE [V]'));
        this.lvlBtn.setText('FLOORS: ' + this.numLevels + ' [L]');
    }

    computeDemoPath ()
    {
        //  BFS across floors using downward/linking tunnels so auto-demo showcases real 3D maze solving
        this.demoPath = [];
        const goalLvl = this.numLevels - 1;
        const goalR = this.gridSize - 2;
        const goalC = this.gridSize - 2;

        const key = (l, r, c) => l + ',' + r + ',' + c;
        const start = { l: this.player.lvl, r: this.player.r, c: this.player.c };
        const queue = [ start ];
        const parent = {};
        parent[key(start.l, start.r, start.c)] = null;

        let foundKey = null;

        while (queue.length > 0)
        {
            const cur = queue.shift();
            const ck = key(cur.l, cur.r, cur.c);

            if (cur.l === goalLvl && cur.r === goalR && cur.c === goalC)
            {
                foundKey = ck;
                break;
            }

            const neighbors = [
                { l: cur.l, r: cur.r - 1, c: cur.c, action: { type: 'move', dc: 0, dr: -1 } },
                { l: cur.l, r: cur.r + 1, c: cur.c, action: { type: 'move', dc: 0, dr: 1 } },
                { l: cur.l, r: cur.r, c: cur.c - 1, action: { type: 'move', dc: -1, dr: 0 } },
                { l: cur.l, r: cur.r, c: cur.c + 1, action: { type: 'move', dc: 1, dr: 0 } }
            ];

            const tun = this.getTunnelAt(cur.l, cur.r, cur.c);
            if (tun && !tun.used)
            {
                neighbors.push({ l: tun.targetLvl, r: cur.r, c: cur.c, action: { type: 'warp' } });
            }

            for (let i = 0; i < neighbors.length; i++)
            {
                const nb = neighbors[i];
                if (nb.r < 0 || nb.r >= this.gridSize || nb.c < 0 || nb.c >= this.gridSize)
                {
                    continue;
                }
                if (this.grids[nb.l][nb.r][nb.c] !== 0)
                {
                    continue;
                }

                const nk = key(nb.l, nb.r, nb.c);
                if (!(nk in parent))
                {
                    parent[nk] = { prev: ck, action: nb.action };
                    queue.push(nb);
                }
            }
        }

        if (foundKey)
        {
            let cur = foundKey;
            while (parent[cur] !== null)
            {
                this.demoPath.unshift(parent[cur].action);
                cur = parent[cur].prev;
            }
        }
    }

    update (time, delta)
    {
        if (!this.world)
        {
            return;
        }

        if (!this.won)
        {
            this.elapsedMs += delta;
            this.timerText.setText(this.formatTime(this.elapsedMs));
        }

        if (this.warpMessageTimer > 0)
        {
            this.warpMessageTimer -= delta;
            if (this.warpMessageTimer <= 0 && !this.won)
            {
                this.bannerText.setVisible(false);
            }
        }

        //  Optional Q/E orbit rotation
        if (this.keyQ.isDown)
        {
            this.claimControl();
            this.camYaw -= delta * 0.0016;
        }
        if (this.keyE.isDown)
        {
            this.claimControl();
            this.camYaw += delta * 0.0016;
        }
        if (this.demoMode)
        {
            this.camYaw = Math.sin(time * 0.00035) * 0.34;
        }

        //  Smoothly follow player's current floor elevation
        this.camCurrentY = Phaser.Math.Linear(this.camCurrentY, this.camTargetY, 0.08);
        const radius = 14.5;
        const cx = Math.sin(this.camYaw) * radius;
        const cz = Math.cos(this.camYaw) * radius;

        this.world.camera.setPosition(cx, this.camCurrentY + 17.5, cz).lookAt(0, this.camCurrentY - 1.2, 0.5);

        //  Pulse finish crystal and player halo
        if (this.finishCrystal)
        {
            this.finishCrystal.rotationY += delta * 0.002;
        }
        if (this.playerRing)
        {
            this.playerRing.rotationY -= delta * 0.003;
            this.playerBody.y = 0.58 + Math.sin(time * 0.006) * 0.08;
        }

        //  Auto-demo navigation
        if (this.demoMode && !this.won)
        {
            this.demoStepTimer -= delta;
            if (this.demoStepTimer <= 0)
            {
                this.demoStepTimer = 250;
                if (this.demoPath.length > 0)
                {
                    const act = this.demoPath.shift();
                    if (act.type === 'warp')
                    {
                        this.activateTunnel();
                        this.demoStepTimer = 600;
                    }
                    else
                    {
                        this.stepPlayer(act.dc, act.dr);
                    }
                }
                else
                {
                    this.buildNewLabyrinth();
                }
            }
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#090d1a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
