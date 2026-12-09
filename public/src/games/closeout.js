//  Closeout
//  Inspired by "Closeout" by L. L. Beh,
//  COMPUTE!'s First Book of Atari Games (COMPUTE! Publications, 1983), Part 5, pp. 170-178.
//  Reimagined in Phaser 4 as a vibrant multistory department store bargain scramble with rival ray-guns and a 25-pt slingshot.

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.numFloors = 8;
        this.storeLeft = 86;
        this.storeRight = 758;
        this.topFloorY = 104;
        this.floorStep = 58;

        //  Stair X coordinates & floor spans (0 = top floor, 7 = ground floor)
        this.stairs = [
            { x: 112, minF: 0, maxF: 1 },
            { x: 112, minF: 2, maxF: 3 },
            { x: 112, minF: 4, maxF: 7 },
            { x: 422, minF: 0, maxF: 6 },
            { x: 732, minF: 0, maxF: 4 },
            { x: 732, minF: 5, maxF: 7 }
        ];
    }

    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.demoMode = true;
        this.highScore = 0;

        this.storeGraphics = this.add.graphics().setDepth(2);
        this.itemGraphics = this.add.graphics().setDepth(6);
        this.actorGraphics = this.add.graphics().setDepth(12);
        this.fxGraphics = this.add.graphics().setDepth(18);

        this.particles = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'red', 'white' ],
            lifespan: { min: 250, max: 600 },
            speed: { min: 55, max: 190 },
            scale: { start: 0.36, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(22);

        this.buildHud();
        this.setupInput();
        this.startNewGame(true);
    }

    floorY (idx)
    {
        return this.topFloorY + idx * this.floorStep;
    }

    buildHud ()
    {
        const bar = this.add.graphics().setDepth(24);
        bar.fillStyle(0x0c1122, 0.94);
        bar.fillRect(0, 0, 800, 62);
        bar.fillRect(0, 548, 800, 52);
        bar.lineStyle(2, 0xf472b6, 0.7);
        bar.lineBetween(0, 62, 800, 62);
        bar.lineBetween(0, 548, 800, 548);

        this.add.text(400, 20, 'CLOSEOUT', {
            fontFamily: 'monospace',
            fontSize: '25px',
            fontStyle: 'bold',
            color: '#f9a8d4'
        }).setOrigin(0.5).setDepth(26);

        this.scoreText = this.add.text(28, 15, 'BARGAINS: 0', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#fde047'
        }).setDepth(26);

        this.bonusText = this.add.text(28, 37, 'EXTRA TIME AT 120', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#6ee7b7'
        }).setDepth(26);

        this.slingshotText = this.add.text(772, 15, 'SLINGSHOT: NEED 25', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#94a3b8'
        }).setOrigin(1, 0).setDepth(26);

        this.modeBadge = this.add.text(772, 37, 'AUTO DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#7dd3fc'
        }).setOrigin(1, 0).setDepth(26);

        this.add.text(44, 72, 'TIME', {
            fontFamily: 'monospace',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#fde047'
        }).setOrigin(0.5).setDepth(26);

        this.bannerText = this.add.text(422, 300, '', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#fef08a',
            backgroundColor: '#0f172aee',
            padding: { x: 18, y: 12 },
            align: 'center'
        }).setOrigin(0.5).setDepth(30).setVisible(false);

        this.add.text(400, 574, 'Arrows / WASD run & climb stairs  •  SPACE fire Slingshot (costs 25 pts!)  •  Dodge rival ray guns  •  R reset', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(26);
    }

    setupInput ()
    {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');

        this.input.keyboard.addKey('SPACE').on('down', () =>
        {
            if (this.demoMode)
            {
                this.startNewGame(false);
                return;
            }
            if (this.gameOver)
            {
                this.startNewGame(false);
            }
            else
            {
                this.fireSlingshot();
            }
        });

        this.input.keyboard.addKey('R').on('down', () => this.startNewGame(false));
    }

    startNewGame (asDemo)
    {
        this.demoMode = asDemo;
        this.score = 0;
        this.nextTimeBonus = 120;
        this.bonusStep = 160;
        this.maxTime = 90000;
        this.timeLeft = this.maxTime;
        this.paletteShift = 0;
        this.gameOver = false;
        this.beams = [];
        this.bannerText.setVisible(false);

        //  Shopper starts on ground floor, bottom-left (exact p. 171!)
        this.player = {
            x: this.storeLeft + 36,
            y: this.floorY(7),
            facing: 1,
            onStairs: false
        };

        //  3 rival shoppers with distinct ray-gun ranges (exact lines 93-95!)
        this.hunters = [
            { x: 240, y: this.floorY(1), dir: 1, speed: 108, range: 175, color: 0xf43f5e, charge: 0, climbing: false, targetY: this.floorY(1) },
            { x: 590, y: this.floorY(3), dir: -1, speed: 118, range: 150, color: 0xa855f7, charge: 0, climbing: false, targetY: this.floorY(3) },
            { x: 480, y: this.floorY(5), dir: -1, speed: 126, range: 130, color: 0xfb923c, charge: 0, climbing: false, targetY: this.floorY(5) }
        ];

        this.restockBargains();
        this.refreshHud();
    }

    restockBargains ()
    {
        this.items = [];
        for (let f = 0; f < this.numFloors; f++)
        {
            const fy = this.floorY(f);
            for (let x = this.storeLeft + 52; x <= this.storeRight - 52; x += 38)
            {
                this.items.push({ x, y: fy - 10, alive: true });
            }
        }
        this.paletteShift = (this.paletteShift + 1) % 5;
    }

    getStairAt (x, y, dirY)
    {
        for (let i = 0; i < this.stairs.length; i++)
        {
            const st = this.stairs[i];
            if (Math.abs(x - st.x) > 18)
            {
                continue;
            }
            const topY = this.floorY(st.minF);
            const botY = this.floorY(st.maxF);
            if (dirY < 0 && y > topY + 1 && y <= botY + 3)
            {
                return st;
            }
            if (dirY > 0 && y >= topY - 3 && y < botY - 1)
            {
                return st;
            }
        }
        return null;
    }

    nearestFloorIndex (y)
    {
        return Phaser.Math.Clamp(Math.round((y - this.topFloorY) / this.floorStep), 0, this.numFloors - 1);
    }

    isOnFloor (y)
    {
        const f = this.nearestFloorIndex(y);
        return Math.abs(y - this.floorY(f)) < 5;
    }

    fireSlingshot ()
    {
        //  Exact original mechanic: requires > 25 points, costs 25 bargains to fire horizontally!
        if (this.score < 25 || this.gameOver || !this.isOnFloor(this.player.y))
        {
            return;
        }

        const pFloor = this.nearestFloorIndex(this.player.y);
        let target = null;
        let bestDist = 1e9;

        for (let i = 0; i < this.hunters.length; i++)
        {
            const h = this.hunters[i];
            if (this.isOnFloor(h.y) && this.nearestFloorIndex(h.y) === pFloor)
            {
                const d = Math.abs(h.x - this.player.x);
                if (d < bestDist)
                {
                    bestDist = d;
                    target = h;
                }
            }
        }

        this.score -= 25;
        const endX = target ? target.x : (this.player.facing > 0 ? this.storeRight - 10 : this.storeLeft + 10);
        this.beams.push({ x1: this.player.x, y1: this.player.y - 12, x2: endX, y2: this.player.y - 12, color: 0xfde047, timer: 240 });

        if (target)
        {
            this.particles.explode(24, target.x, target.y - 12);
            //  Respawn zapped hunter on a distant floor!
            const farFloor = pFloor >= 4 ? Phaser.Math.Between(0, 2) : Phaser.Math.Between(5, 7);
            target.y = this.floorY(farFloor);
            target.x = this.storeRight - 36;
            target.dir = -1;
            target.charge = 0;
            target.climbing = false;
        }

        this.refreshHud();
    }

    triggerLoss (reason)
    {
        if (this.score > this.highScore && !this.demoMode)
        {
            this.highScore = this.score;
        }

        this.particles.explode(30, this.player.x, this.player.y - 12);

        if (this.demoMode)
        {
            this.startNewGame(true);
            return;
        }

        this.gameOver = true;
        this.bannerText.setText(reason + '\nBARGAINS COLLECTED: ' + this.score + '  (HI: ' + this.highScore + ')\nPRESS SPACE OR R TO SHOP AGAIN').setVisible(true);
        this.refreshHud();
    }

    refreshHud ()
    {
        this.scoreText.setText('BARGAINS: ' + this.score + (this.highScore > 0 ? '  HI: ' + this.highScore : ''));
        this.bonusText.setText('EXTRA TIME AT ' + this.nextTimeBonus);
        this.slingshotText.setText(this.score >= 25 ? 'SLINGSHOT READY (-25)' : 'SLINGSHOT: NEED 25')
            .setColor(this.score >= 25 ? '#4ade80' : '#94a3b8');
        this.modeBadge.setText(this.demoMode ? 'AUTO DEMO (MOVE TO PLAY)' : 'STORE SALE LIVE');
    }

    computeDemoControls ()
    {
        const p = this.player;
        const pFloor = this.nearestFloorIndex(p.y);

        //  Fire slingshot if a hunter is close on our floor and we have spare points
        for (let i = 0; i < this.hunters.length; i++)
        {
            const h = this.hunters[i];
            if (this.isOnFloor(h.y) && this.nearestFloorIndex(h.y) === pFloor && Math.abs(h.x - p.x) < h.range + 20)
            {
                if (this.score >= 25)
                {
                    this.fireSlingshot();
                }
                else
                {
                    return { dx: Math.sign(p.x - h.x) || 1, dy: -1 };
                }
            }
        }

        //  Otherwise grab nearest bargain on current floor, or walk toward nearest stair
        let bestItem = null;
        let bestD = 1e9;
        for (let i = 0; i < this.items.length; i++)
        {
            const it = this.items[i];
            if (it.alive && Math.abs(it.y + 10 - p.y) < 12)
            {
                const d = Math.abs(it.x - p.x);
                if (d < bestD)
                {
                    bestD = d;
                    bestItem = it;
                }
            }
        }

        if (bestItem)
        {
            return { dx: Math.sign(bestItem.x - p.x), dy: 0 };
        }

        //  Find a stair connecting from this floor
        for (let i = 0; i < this.stairs.length; i++)
        {
            const st = this.stairs[i];
            if (pFloor >= st.minF && pFloor <= st.maxF)
            {
                if (Math.abs(p.x - st.x) < 12)
                {
                    return { dx: 0, dy: pFloor > st.minF ? -1 : 1 };
                }
                return { dx: Math.sign(st.x - p.x), dy: 0 };
            }
        }

        return { dx: 1, dy: 0 };
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 36) / 1000;

        for (let i = this.beams.length - 1; i >= 0; i--)
        {
            this.beams[i].timer -= delta;
            if (this.beams[i].timer <= 0)
            {
                this.beams.splice(i, 1);
            }
        }

        if (!this.gameOver)
        {
            const left = this.cursors.left.isDown || this.wasd.A.isDown;
            const right = this.cursors.right.isDown || this.wasd.D.isDown;
            const up = this.cursors.up.isDown || this.wasd.W.isDown;
            const down = this.cursors.down.isDown || this.wasd.S.isDown;

            if ((left || right || up || down) && this.demoMode)
            {
                this.startNewGame(false);
                return;
            }

            //  Countdown timer + extra time award
            this.timeLeft -= delta;
            if (this.timeLeft <= 0)
            {
                this.triggerLoss('STORE CLOSED! TIME EXPIRED');
                return;
            }

            const ctrl = this.demoMode
                ? this.computeDemoControls()
                : { dx: (right ? 1 : 0) - (left ? 1 : 0), dy: (down ? 1 : 0) - (up ? 1 : 0) };

            const p = this.player;
            const speedX = 185;
            const speedY = 148;

            //  Vertical stair climbing with smooth horizontal auto-alignment
            if (ctrl.dy !== 0)
            {
                const st = this.getStairAt(p.x, p.y, ctrl.dy);
                if (st)
                {
                    p.x = Phaser.Math.Linear(p.x, st.x, 0.35);
                    p.y = Phaser.Math.Clamp(p.y + ctrl.dy * speedY * dt, this.floorY(st.minF), this.floorY(st.maxF));
                    p.onStairs = !this.isOnFloor(p.y);
                }
            }

            //  Horizontal floor running (snap neatly onto floor when close!)
            if (ctrl.dx !== 0 && this.isOnFloor(p.y))
            {
                p.y = this.floorY(this.nearestFloorIndex(p.y));
                p.onStairs = false;
                p.facing = ctrl.dx;
                p.x = Phaser.Math.Clamp(p.x + ctrl.dx * speedX * dt, this.storeLeft + 18, this.storeRight - 18);
            }

            //  Collect sale items
            let aliveCount = 0;
            for (let i = 0; i < this.items.length; i++)
            {
                const it = this.items[i];
                if (!it.alive)
                {
                    continue;
                }
                aliveCount++;
                if (Math.abs(p.x - it.x) < 18 && Math.abs(p.y - (it.y + 10)) < 16)
                {
                    it.alive = false;
                    aliveCount--;
                    this.score++;

                    if (this.score >= this.nextTimeBonus)
                    {
                        this.timeLeft = this.maxTime;
                        this.nextTimeBonus += this.bonusStep;
                        this.bonusStep += 60;
                        this.particles.explode(20, 44, 140);
                    }

                    this.refreshHud();
                }
            }

            if (aliveCount < 18)
            {
                this.restockBargains();
            }

            //  Update 3 rival bargain hunters
            const pFloor = this.nearestFloorIndex(p.y);

            for (let i = 0; i < this.hunters.length; i++)
            {
                const h = this.hunters[i];

                if (h.climbing)
                {
                    const step = Math.sign(h.targetY - h.y) * 105 * dt;
                    h.y += step;
                    if (Math.abs(h.targetY - h.y) < 4)
                    {
                        h.y = h.targetY;
                        h.climbing = false;
                        h.dir = p.x < h.x ? -1 : 1;
                    }
                }
                else
                {
                    h.x += h.dir * h.speed * dt;
                    if (h.x <= this.storeLeft + 22)
                    {
                        h.x = this.storeLeft + 22;
                        h.dir = 1;
                    }
                    else if (h.x >= this.storeRight - 22)
                    {
                        h.x = this.storeRight - 22;
                        h.dir = -1;
                    }

                    //  Decide whether to take a staircase toward the player's floor
                    const hFloor = this.nearestFloorIndex(h.y);
                    for (let s = 0; s < this.stairs.length; s++)
                    {
                        const st = this.stairs[s];
                        if (Math.abs(h.x - st.x) < 5 && hFloor >= st.minF && hFloor <= st.maxF)
                        {
                            const wantUp = pFloor < hFloor && hFloor > st.minF;
                            const wantDown = pFloor > hFloor && hFloor < st.maxF;
                            if ((wantUp || wantDown) && Math.random() < 0.55)
                            {
                                h.x = st.x;
                                h.climbing = true;
                                h.targetY = this.floorY(wantUp ? hFloor - 1 : hFloor + 1);
                                break;
                            }
                        }
                    }
                }

                //  Contact capture check
                if (Phaser.Math.Distance.Between(p.x, p.y, h.x, h.y) < 22)
                {
                    this.triggerLoss('CAPTURED BY A RIVAL SHOPPER!');
                    return;
                }

                //  Ray-gun range & fair telegraph lock-on!
                const sameFloor = this.isOnFloor(p.y) && !h.climbing && this.nearestFloorIndex(h.y) === pFloor;
                if (sameFloor && Math.abs(p.x - h.x) <= h.range)
                {
                    h.charge += delta;
                    if (h.charge >= 520)
                    {
                        this.beams.push({ x1: h.x, y1: h.y - 12, x2: p.x, y2: p.y - 12, color: h.color, timer: 320 });
                        this.triggerLoss('ZAPPED BY A TOY-DEPT RAY GUN!');
                        return;
                    }
                }
                else
                {
                    h.charge = Math.max(0, h.charge - delta * 2);
                }
            }
        }

        this.renderStore(time);
    }

    renderStore (time)
    {
        const sg = this.storeGraphics;
        const ig = this.itemGraphics;
        const ag = this.actorGraphics;
        const fg = this.fxGraphics;
        sg.clear();
        ig.clear();
        ag.clear();
        fg.clear();

        //  Dynamic department-store color shift as timer ticks down
        const floorThemes = [ 0x38bdf8, 0x34d399, 0xfbbf24, 0xf472b6, 0xa78bfa ];
        const timeRatio = Phaser.Math.Clamp(this.timeLeft / this.maxTime, 0, 1);
        const accent = floorThemes[(this.paletteShift + Math.floor((1 - timeRatio) * 4)) % floorThemes.length];

        //  Building cross-section backdrop
        sg.fillLinearGradient(this.storeLeft, 72, this.storeLeft, 536, [ 0x1a2442, 0x0e1326 ]);
        sg.fillRoundedRect(this.storeLeft, 72, this.storeRight - this.storeLeft, 464, 10);
        sg.lineStyle(2.5, accent, 0.8);
        sg.strokeRoundedRect(this.storeLeft, 72, this.storeRight - this.storeLeft, 464, 10);

        //  Floors
        for (let f = 0; f < this.numFloors; f++)
        {
            const fy = this.floorY(f);
            sg.fillStyle(accent, 0.72);
            sg.fillRect(this.storeLeft + 2, fy, this.storeRight - this.storeLeft - 4, 5);
        }

        //  Staircases
        for (let i = 0; i < this.stairs.length; i++)
        {
            const st = this.stairs[i];
            const y1 = this.floorY(st.minF);
            const y2 = this.floorY(st.maxF);
            sg.lineStyle(2.5, 0xe2e8f0, 0.8);
            sg.lineBetween(st.x - 14, y1, st.x - 14, y2);
            sg.lineBetween(st.x + 14, y1, st.x + 14, y2);
            sg.lineStyle(2, 0x94a3b8, 0.75);
            for (let ry = y1 + 8; ry < y2; ry += 10)
            {
                sg.lineBetween(st.x - 14, ry, st.x + 14, ry);
            }
        }

        //  Left-side vertical rainbow timer bar
        sg.fillStyle(0x1e293b, 0.9);
        sg.fillRoundedRect(32, 86, 24, 444, 10);
        const barH = Math.max(8, 438 * timeRatio);
        const barCol = timeRatio < 0.25 ? 0xf43f5e : accent;
        sg.fillLinearGradient(32, 528 - barH, 32, 528, [ 0xfef08a, barCol ]);
        sg.fillRoundedRect(35, 527 - barH, 18, barH, 7);
        sg.lineStyle(1.5, 0xffffff, 0.45);
        sg.strokeRoundedRect(32, 86, 24, 444, 10);

        //  Draw bargain sale items
        const pulse = 0.7 + 0.3 * Math.sin(time * 0.008);
        for (let i = 0; i < this.items.length; i++)
        {
            const it = this.items[i];
            if (!it.alive)
            {
                continue;
            }
            ig.fillStyle(0xfef08a, pulse);
            ig.fillRoundedRect(it.x - 5, it.y - 5, 10, 10, 3);
            ig.fillStyle(0xf59e0b, 1);
            ig.fillCircle(it.x, it.y, 2.5);
        }

        //  Draw player shopper (cyan-white)
        const p = this.player;
        ag.fillRadialGradient(p.x - 2, p.y - 16, 2, 15, [ 0xe0f2fe, 0x06b6d4 ]);
        ag.fillRoundedRect(p.x - 9, p.y - 24, 18, 22, 6);
        ag.fillStyle(0xfffbeb, 1);
        ag.fillCircle(p.x, p.y - 27, 7);
        ag.fillStyle(0x0f172a, 1);
        ag.fillCircle(p.x + p.facing * 3, p.y - 28, 1.8);

        //  Draw 3 rival shoppers + ray-gun telegraph lines
        for (let i = 0; i < this.hunters.length; i++)
        {
            const h = this.hunters[i];
            ag.fillRadialGradient(h.x - 2, h.y - 16, 2, 15, [ 0xffffff, h.color ]);
            ag.fillRoundedRect(h.x - 10, h.y - 24, 20, 22, 6);
            ag.fillStyle(h.color, 1);
            ag.fillCircle(h.x, h.y - 27, 7);
            ag.fillStyle(0xfef08a, 1);
            ag.fillCircle(h.x - 2.5, h.y - 28, 2);
            ag.fillCircle(h.x + 2.5, h.y - 28, 2);

            if (h.charge > 40)
            {
                const alpha = Phaser.Math.Clamp(h.charge / 520, 0.25, 0.95);
                fg.lineStyle(2, h.color, alpha);
                fg.lineBetween(h.x, h.y - 14, p.x, p.y - 14);
                fg.lineStyle(2, 0xffffff, alpha);
                fg.strokeCircle(h.x, h.y - 14, 12 + (1 - alpha) * 14);
            }
        }

        //  Laser / slingshot beams
        for (let i = 0; i < this.beams.length; i++)
        {
            const b = this.beams[i];
            fg.lineStyle(5, b.color, 0.95);
            fg.lineBetween(b.x1, b.y1, b.x2, b.y2);
            fg.lineStyle(2, 0xffffff, 0.95);
            fg.lineBetween(b.x1, b.y1, b.x2, b.y2);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0c1122',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
