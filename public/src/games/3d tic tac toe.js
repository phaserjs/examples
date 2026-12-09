//  ============================================================================
//  3D TIC-TAC-TOE (3D NOUGHTS AND CROSSES)
//  Reimagined in Phaser 4.3 World3D from the 1983 Atari 400/800 BASIC listing
//  "Tic-Tac-Toe" by Roland Marriott, published in:
//      Games for Your Atari Computer (Dell / Virgin Books, 1983), pp. 23-28.
//
//  Back in 1983 you typed coordinates like "B10" across four isometric planes!
//  Now the full 4x4x4 lattice floats in real-time 3D with glow, orbit camera,
//  and 3D raycast picking across all 76 winning lines.
//  ============================================================================

class Example extends Phaser.Scene
{
    create ()
    {
        if (this.renderer.type !== Phaser.WEBGL || !this.add.world3D)
        {
            this.add.text(400, 300, '3D Tic-Tac-Toe requires WebGL (Phaser 4.3 World3D)', {
                fontFamily: 'monospace',
                fontSize: '18px',
                color: '#ffffff'
            }).setOrigin(0.5);

            return;
        }

        //  2x supersampled World3D for razor-sharp edges and radiant mesh glow
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setBackgroundColor(0x0a0f1f);
        world.setAmbientColor(0x3a4668);
        world.setDirectionalLight(-0.45, -1, -0.5, 0xffffff, 0.9);
        world.setGlow(2.4, 1.4, 0.25);

        world.addLight(-6, 5, 6, 18, 0xff4d6d, 1.2);
        world.addLight(6, 4, -5, 18, 0x38e8ff, 1.2);

        world.camera.setPosition(8.2, 5.2, 9.6).lookAt(0, 0, 0);

        this.orbit = world.createOrbitControl({
            target: { x: 0, y: 0, z: 0 },
            minPitch: -1.15,
            maxPitch: 1.15,
            minDistance: 7.5,
            maxDistance: 17,
            autoRotate: 0.14
        });

        this.world = world;
        this.cellSpacing = 1.55;
        this.planeNames = [ 'A', 'B', 'C', 'D' ];
        this.p1Color = 0xff4d6d;
        this.p2Color = 0x38e8ff;
        this.emptyColor = 0x4b5c82;
        this.hoverColor = 0xffe066;

        //  Precompute all 76 four-in-a-row winning lines in a 4x4x4 cube
        this.lines = this.buildWinningLines();

        //  Build the 3D lattice frame, 4 plane decks, and 64 interactive cell orbs
        this.nodes = [];
        this.nodeMeshes = [];
        this.planeDecks = [];
        this.winBeam = null;

        this.buildCubeStructure();

        //  2D HUD overlay
        this.hudGfx = this.add.graphics().setDepth(10);

        this.add.text(20, 14, '3D TIC-TAC-TOE', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffe066'
        }).setDepth(12);

        this.statusText = this.add.text(400, 16, '', {
            fontFamily: 'monospace',
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0).setDepth(12);

        this.coordText = this.add.text(780, 16, 'HOVER NODE', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#94a3b8'
        }).setOrigin(1, 0).setDepth(12);

        this.footerText = this.add.text(400, 576, 'DRAG: Orbit   |   CLICK NODE: Place   |   1-4 / 0: Filter Plane   |   M: 1P/2P   |   R: Reset', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(12);

        //  Clickable 2D controls: Mode toggle + Plane filter buttons
        this.modeButton = this.createHudButton(84, 70, 128, 28, '1P VS AI', () =>
        {
            this.vsAI = !this.vsAI;
            this.startGame(false);
        });

        this.filterButtons = [];
        const filterLabels = [ 'ALL', 'A', 'B', 'C', 'D' ];

        for (let i = 0; i < filterLabels.length; i++)
        {
            const planeIdx = i - 1;
            const btn = this.createHudButton(602 + i * 42, 70, 36, 28, filterLabels[i], () =>
            {
                this.setPlaneFilter(planeIdx);
            });
            this.filterButtons.push({ planeIdx, btn });
        }

        //  State
        this.vsAI = true;
        this.activePlaneFilter = -1;
        this.hoveredNode = null;
        this.dragStart = null;
        this.aiTimer = null;

        //  Pointer picking (distinguish click from orbit drag)
        this.input.on('pointerdown', (pointer) =>
        {
            this.dragStart = { x: pointer.x, y: pointer.y };
        });

        this.input.on('pointerup', (pointer) =>
        {
            if (!this.dragStart)
            {
                return;
            }

            const moved = Phaser.Math.Distance.Between(this.dragStart.x, this.dragStart.y, pointer.x, pointer.y);
            this.dragStart = null;

            if (moved > 7 || pointer.y < 94 || pointer.y > 556)
            {
                return;
            }

            this.handleBoardClick(pointer);
        });

        //  Keyboard shortcuts
        this.input.keyboard.on('keydown-R', () => this.startGame(false));
        this.input.keyboard.on('keydown-M', () =>
        {
            this.vsAI = !this.vsAI;
            this.startGame(false);
        });
        this.input.keyboard.on('keydown-ZERO', () => this.setPlaneFilter(-1));
        this.input.keyboard.on('keydown-ONE', () => this.setPlaneFilter(0));
        this.input.keyboard.on('keydown-TWO', () => this.setPlaneFilter(1));
        this.input.keyboard.on('keydown-THREE', () => this.setPlaneFilter(2));
        this.input.keyboard.on('keydown-FOUR', () => this.setPlaneFilter(3));

        //  Start with an attract preview showing a lively mid-game 3D cube that hands over on click
        this.startGame(true);
    }

    createHudButton (x, y, w, h, label, callback)
    {
        const bg = this.add.rectangle(x, y, w, h, 0x1e293b, 0.88)
            .setStrokeStyle(1.5, 0x475569)
            .setDepth(12)
            .setInteractive({ useHandCursor: true });

        const text = this.add.text(x, y, label, {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#e2e8f0'
        }).setOrigin(0.5).setDepth(13);

        bg.on('pointerdown', () =>
        {
            callback();
        });

        return { bg, text };
    }

    buildWinningLines ()
    {
        const lines = [];
        const idx = (x, y, z) => (y * 16) + (z * 4) + x;

        //  Axis-aligned lines along X, Y, Z (48 lines)
        for (let a = 0; a < 4; a++)
        {
            for (let b = 0; b < 4; b++)
            {
                lines.push([ idx(0, a, b), idx(1, a, b), idx(2, a, b), idx(3, a, b) ]);
                lines.push([ idx(a, 0, b), idx(a, 1, b), idx(a, 2, b), idx(a, 3, b) ]);
                lines.push([ idx(a, b, 0), idx(a, b, 1), idx(a, b, 2), idx(a, b, 3) ]);
            }
        }

        //  Planar diagonals across XY, XZ, YZ slices (24 lines)
        for (let a = 0; a < 4; a++)
        {
            lines.push([ idx(0, a, 0), idx(1, a, 1), idx(2, a, 2), idx(3, a, 3) ]);
            lines.push([ idx(3, a, 0), idx(2, a, 1), idx(1, a, 2), idx(0, a, 3) ]);

            lines.push([ idx(0, 0, a), idx(1, 1, a), idx(2, 2, a), idx(3, 3, a) ]);
            lines.push([ idx(3, 0, a), idx(2, 1, a), idx(1, 2, a), idx(0, 3, a) ]);

            lines.push([ idx(a, 0, 0), idx(a, 1, 1), idx(a, 2, 2), idx(a, 3, 3) ]);
            lines.push([ idx(a, 3, 0), idx(a, 2, 1), idx(a, 1, 2), idx(a, 0, 3) ]);
        }

        //  4 main 3D space diagonals
        lines.push([ idx(0, 0, 0), idx(1, 1, 1), idx(2, 2, 2), idx(3, 3, 3) ]);
        lines.push([ idx(3, 0, 0), idx(2, 1, 1), idx(1, 2, 2), idx(0, 3, 3) ]);
        lines.push([ idx(0, 3, 0), idx(1, 2, 1), idx(2, 1, 2), idx(3, 0, 3) ]);
        lines.push([ idx(3, 3, 0), idx(2, 2, 1), idx(1, 1, 2), idx(0, 0, 3) ]);

        return lines;
    }

    buildCubeStructure ()
    {
        const world = this.world;
        const sp = this.cellSpacing;
        const half = 1.5 * sp;
        const deckSpan = sp * 3.45;

        //  Corner support pillars for the 4x4x4 tower
        const pillarPos = [ -half - 0.35, half + 0.35 ];

        for (const px of pillarPos)
        {
            for (const pz of pillarPos)
            {
                world.addCylinder(px, 0, pz, 0.04, sp * 3.25, null, null, 8).setTint(0x3b4d78);
            }
        }

        //  4 vertical planes (A = bottom to D = top)
        for (let py = 0; py < 4; py++)
        {
            const wy = (py - 1.5) * sp;
            const deck = world.addContainer(0, wy, 0);

            //  Subtle perimeter rails for each plane
            const railTint = 0x2f4169;
            const edge = deckSpan / 2;

            deck.add([
                world.addBox(0, -0.22, -edge, deckSpan, 0.04, 0.05).setTint(railTint),
                world.addBox(0, -0.22, edge, deckSpan, 0.04, 0.05).setTint(railTint),
                world.addBox(-edge, -0.22, 0, 0.05, 0.04, deckSpan).setTint(railTint),
                world.addBox(edge, -0.22, 0, 0.05, 0.04, deckSpan).setTint(railTint)
            ]);

            this.planeDecks.push(deck);

            for (let pz = 0; pz < 4; pz++)
            {
                for (let px = 0; px < 4; px++)
                {
                    const wx = (px - 1.5) * sp;
                    const wz = (pz - 1.5) * sp;
                    const index = (py * 16) + (pz * 4) + px;
                    const cellNum = (pz * 4) + px + 1;
                    const label = `${this.planeNames[py]}${String(cellNum).padStart(2, '0')}`;

                    const mesh = world.addSphere(wx, wy, wz, 0.24, null, null, 14)
                        .setTint(this.emptyColor)
                        .setAlpha(0.55);

                    const node = {
                        index,
                        plane: py,
                        row: pz,
                        col: px,
                        wx,
                        wy,
                        wz,
                        label,
                        owner: 0,
                        mesh
                    };

                    mesh.data = node;
                    this.nodes.push(node);
                    this.nodeMeshes.push(mesh);
                }
            }
        }
    }

    startGame (isAutoDemo)
    {
        if (this.aiTimer)
        {
            this.aiTimer.remove(false);
            this.aiTimer = null;
        }

        if (this.winBeam)
        {
            this.winBeam.destroy();
            this.winBeam = null;
        }

        this.autoDemo = isAutoDemo;
        this.turn = 1;
        this.winner = 0;
        this.winningLine = null;
        this.movesCount = 0;
        this.hoveredNode = null;
        this.activePlaneFilter = -1;

        for (const node of this.nodes)
        {
            node.owner = 0;
            node.mesh.setScale(1, 1, 1);
            node.mesh.setLighting(true);
            node.mesh.setGlow(0);
        }

        this.modeButton.text.setText(this.vsAI ? '1P VS AI' : '2P LOCAL');

        //  Pre-populate 8 alternating moves in attract demo so the cube glows on frame 1
        if (this.autoDemo)
        {
            const seedMoves = [ 21, 42, 22, 25, 37, 10, 5, 58 ];

            for (let i = 0; i < seedMoves.length; i++)
            {
                this.placePiece(this.nodes[seedMoves[i]], (i % 2) + 1, false);
            }

            this.scheduleDemoStep();
        }

        this.setPlaneFilter(-1);
        this.refreshStatus();
    }

    scheduleDemoStep ()
    {
        if (!this.autoDemo)
        {
            return;
        }

        this.aiTimer = this.time.delayedCall(1200, () =>
        {
            if (!this.autoDemo)
            {
                return;
            }

            if (this.winner !== 0 || this.movesCount >= 64)
            {
                this.startGame(true);

                return;
            }

            const pick = this.chooseAIMove(this.turn);

            if (pick !== -1)
            {
                this.placePiece(this.nodes[pick], this.turn, true);
            }

            this.scheduleDemoStep();
        });
    }

    setPlaneFilter (planeIdx)
    {
        this.activePlaneFilter = planeIdx;

        for (const item of this.filterButtons)
        {
            const active = (item.planeIdx === planeIdx);
            item.btn.bg.setFillStyle(active ? 0xffe066 : 0x1e293b, 0.92);
            item.btn.text.setColor(active ? '#0a0f1f' : '#e2e8f0');
        }

        for (let py = 0; py < 4; py++)
        {
            const focused = (planeIdx === -1 || planeIdx === py);
            this.planeDecks[py].setVisible(focused);
        }

        this.refreshNodeVisuals();
    }

    refreshNodeVisuals ()
    {
        for (const node of this.nodes)
        {
            const focused = (this.activePlaneFilter === -1 || node.plane === this.activePlaneFilter);
            const isWin = this.winningLine && this.winningLine.includes(node.index);

            if (node.owner === 1)
            {
                node.mesh
                    .setTint(this.p1Color)
                    .setLighting(false)
                    .setGlow(isWin ? 1.8 : (focused ? 0.95 : 0.25))
                    .setAlpha(focused ? 1 : 0.22);
            }
            else if (node.owner === 2)
            {
                node.mesh
                    .setTint(this.p2Color)
                    .setLighting(false)
                    .setGlow(isWin ? 1.8 : (focused ? 0.95 : 0.25))
                    .setAlpha(focused ? 1 : 0.22);
            }
            else
            {
                const isHover = (this.hoveredNode === node);
                node.mesh
                    .setTint(isHover ? this.hoverColor : this.emptyColor)
                    .setLighting(!isHover)
                    .setGlow(isHover ? 1.1 : 0)
                    .setAlpha(isHover ? 0.95 : (focused ? 0.52 : 0.1));
            }
        }
    }

    getPickableMeshes ()
    {
        const list = [];

        for (const node of this.nodes)
        {
            if (this.activePlaneFilter !== -1 && node.plane !== this.activePlaneFilter)
            {
                continue;
            }

            if (node.owner === 0)
            {
                list.push(node.mesh);
            }
        }

        return list;
    }

    handleBoardClick (pointer)
    {
        if (this.autoDemo)
        {
            this.orbit.autoRotate = 0;
            this.startGame(false);

            return;
        }

        if (this.winner !== 0 || this.movesCount >= 64)
        {
            this.startGame(false);

            return;
        }

        if (this.vsAI && this.turn === 2)
        {
            return;
        }

        const hit = this.world.hitTestPointer(pointer, undefined, this.getPickableMeshes());

        if (!hit || !hit.mesh || !hit.mesh.data)
        {
            return;
        }

        const node = hit.mesh.data;

        if (node.owner !== 0)
        {
            return;
        }

        this.orbit.autoRotate = 0;
        this.placePiece(node, this.turn, true);

        if (this.winner === 0 && this.movesCount < 64 && this.vsAI && this.turn === 2)
        {
            this.aiTimer = this.time.delayedCall(420, () =>
            {
                if (this.winner !== 0 || this.autoDemo)
                {
                    return;
                }

                const aiIndex = this.chooseAIMove(2);

                if (aiIndex !== -1)
                {
                    this.placePiece(this.nodes[aiIndex], 2, true);
                }
            });
        }
    }

    placePiece (node, player, animate)
    {
        node.owner = player;
        this.movesCount++;

        if (animate)
        {
            node.mesh.setScale(0.2, 0.2, 0.2);
            this.tweens.add({
                targets: node.mesh,
                scaleX: 1.48,
                scaleY: 1.48,
                scaleZ: 1.48,
                duration: 240,
                ease: 'Back.easeOut'
            });
        }
        else
        {
            node.mesh.setScale(1.48, 1.48, 1.48);
        }

        const winLine = this.findWinningLine(player);

        if (winLine)
        {
            this.winner = player;
            this.winningLine = winLine;
            this.spawnWinBeam(winLine, player === 1 ? this.p1Color : this.p2Color);
        }
        else
        {
            this.turn = (player === 1) ? 2 : 1;
        }

        this.refreshNodeVisuals();
        this.refreshStatus();
    }

    findWinningLine (player)
    {
        for (const line of this.lines)
        {
            if (
                this.nodes[line[0]].owner === player &&
                this.nodes[line[1]].owner === player &&
                this.nodes[line[2]].owner === player &&
                this.nodes[line[3]].owner === player
            )
            {
                return line;
            }
        }

        return null;
    }

    spawnWinBeam (line, color)
    {
        const a = this.nodes[line[0]];
        const b = this.nodes[line[3]];
        const mx = (a.wx + b.wx) * 0.5;
        const my = (a.wy + b.wy) * 0.5;
        const mz = (a.wz + b.wz) * 0.5;
        const dx = b.wx - a.wx;
        const dy = b.wy - a.wy;
        const dz = b.wz - a.wz;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

        //  Align a slim glowing beam from the first winning sphere to the fourth
        const holder = this.world.addContainer(mx, my, mz);
        const beam = this.world.addBox(0, 0, 0, 0.14, 0.14, dist + 0.5)
            .setTint(color)
            .setLighting(false)
            .setGlow(2.0);

        holder.add(beam);
        holder.lookAt(b.wx, b.wy, b.wz);
        this.winBeam = holder;
    }

    //  Faithful upgrade of Roland Marriott's machine logic (lines 1600-2050):
    //  1) Immediate win, 2) Block immediate loss, 3) Fork intersection, 4) Best tactical cell
    chooseAIMove (aiPlayer)
    {
        const opp = (aiPlayer === 1) ? 2 : 1;

        //  1. Complete a 4-in-a-row immediately
        for (const line of this.lines)
        {
            let aiCount = 0;
            let emptyIdx = -1;

            for (const i of line)
            {
                if (this.nodes[i].owner === aiPlayer)
                {
                    aiCount++;
                }
                else if (this.nodes[i].owner === 0)
                {
                    emptyIdx = i;
                }
            }

            if (aiCount === 3 && emptyIdx !== -1)
            {
                return emptyIdx;
            }
        }

        //  2. Block opponent's 3-in-a-row
        for (const line of this.lines)
        {
            let oppCount = 0;
            let emptyIdx = -1;

            for (const i of line)
            {
                if (this.nodes[i].owner === opp)
                {
                    oppCount++;
                }
                else if (this.nodes[i].owner === 0)
                {
                    emptyIdx = i;
                }
            }

            if (oppCount === 3 && emptyIdx !== -1)
            {
                return emptyIdx;
            }
        }

        //  3. Score every open cell by fork pressure, line potential, and cube centrality
        let bestScore = -1;
        let bestCells = [];

        for (let i = 0; i < 64; i++)
        {
            if (this.nodes[i].owner !== 0)
            {
                continue;
            }

            let score = 0;
            let aiTwoLines = 0;
            let oppTwoLines = 0;

            for (const line of this.lines)
            {
                if (!line.includes(i))
                {
                    continue;
                }

                let aiC = 0;
                let oppC = 0;

                for (const c of line)
                {
                    if (this.nodes[c].owner === aiPlayer)
                    {
                        aiC++;
                    }
                    else if (this.nodes[c].owner === opp)
                    {
                        oppC++;
                    }
                }

                if (aiC > 0 && oppC > 0)
                {
                    continue;
                }

                if (aiC === 2)
                {
                    aiTwoLines++;
                    score += 36;
                }
                else if (oppC === 2)
                {
                    oppTwoLines++;
                    score += 30;
                }
                else if (aiC === 1)
                {
                    score += 7;
                }
                else if (oppC === 1)
                {
                    score += 5;
                }
                else
                {
                    score += 2;
                }
            }

            //  Fork bonuses (Roland Marriott lines 1746-1765 double-threat intersection check)
            if (aiTwoLines >= 2)
            {
                score += 180;
            }

            if (oppTwoLines >= 2)
            {
                score += 140;
            }

            if (score > bestScore)
            {
                bestScore = score;
                bestCells = [ i ];
            }
            else if (score === bestScore)
            {
                bestCells.push(i);
            }
        }

        if (bestCells.length === 0)
        {
            return -1;
        }

        return bestCells[Phaser.Math.Between(0, bestCells.length - 1)];
    }

    refreshStatus ()
    {
        if (this.autoDemo)
        {
            this.statusText.setText('AUTO-DEMO  •  CLICK CUBE TO PLAY').setColor('#ffe066');

            return;
        }

        if (this.winner === 1)
        {
            this.statusText.setText('CORAL (PLAYER 1) WINS!  CLICK TO PLAY AGAIN').setColor('#ff4d6d');
        }
        else if (this.winner === 2)
        {
            const name = this.vsAI ? 'ATARI AI (CYAN)' : 'CYAN (PLAYER 2)';
            this.statusText.setText(`${name} WINS!  CLICK TO PLAY AGAIN`).setColor('#38e8ff');
        }
        else if (this.movesCount >= 64)
        {
            this.statusText.setText('DRAW!  CLICK TO PLAY AGAIN').setColor('#ffe066');
        }
        else if (this.turn === 1)
        {
            this.statusText.setText('CORAL (PLAYER 1) TURN').setColor('#ff4d6d');
        }
        else
        {
            this.statusText.setText(this.vsAI ? 'ATARI AI THINKING...' : 'CYAN (PLAYER 2) TURN').setColor('#38e8ff');
        }
    }

    update (time)
    {
        if (!this.world)
        {
            return;
        }

        //  Draw translucent top/bottom HUD frames
        this.hudGfx.clear();
        this.hudGfx.fillStyle(0x090e1c, 0.72);
        this.hudGfx.fillRect(0, 0, 800, 48);
        this.hudGfx.fillRect(0, 558, 800, 42);

        //  Pulse winning spheres smoothly
        if (this.winningLine)
        {
            const pulse = 1.48 + Math.sin(time * 0.009) * 0.2;

            for (const i of this.winningLine)
            {
                this.nodes[i].mesh.setScale(pulse, pulse, pulse);
            }
        }

        //  Update live 3D hover highlight under cursor
        const pointer = this.input.activePointer;
        let nextHover = null;

        if (!this.winner && pointer.y >= 94 && pointer.y <= 556)
        {
            const hit = this.world.hitTestPointer(pointer, undefined, this.getPickableMeshes());

            if (hit && hit.mesh && hit.mesh.data && hit.mesh.data.owner === 0)
            {
                nextHover = hit.mesh.data;
            }
        }

        if (nextHover !== this.hoveredNode)
        {
            this.hoveredNode = nextHover;
            this.refreshNodeVisuals();

            if (nextHover)
            {
                this.coordText.setText(`CELL ${nextHover.label}`).setColor('#ffe066');
            }
            else
            {
                const filterLabel = (this.activePlaneFilter === -1) ? 'ALL PLANES' : `PLANE ${this.planeNames[this.activePlaneFilter]}`;
                this.coordText.setText(filterLabel).setColor('#94a3b8');
            }
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#0a0f1f',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
