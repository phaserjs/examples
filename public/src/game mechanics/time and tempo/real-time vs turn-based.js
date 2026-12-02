class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('orbBlue', 'assets/sprites/orb-blue.png');
        this.load.image('orbRed', 'assets/sprites/orb-red.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x64748b);
        this.add.rectangle(400, 300, 800, 600, 0x0b1120, 0.55);

        //  Title
        this.add.text(400, 26, 'Real-Time vs Turn-Based', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Split-screen center divider
        this.add.rectangle(400, 302, 4, 466, 0x475569);

        //  LEFT PANEL: REAL-TIME (continuous simulation)
        this.add.rectangle(200, 82, 340, 40, 0x0c4a6e, 0.9).setStrokeStyle(2, 0x38bdf8);
        this.add.text(200, 82, 'REAL-TIME  (WORLD NEVER WAITS)', { font: 'bold 14px Arial', fill: '#e0f2fe' }).setOrigin(0.5);

        this.rtArena = this.add.rectangle(200, 315, 340, 360, 0x0f172a, 0.72).setStrokeStyle(2, 0x1e3a5f);
        this.rtTimerText = this.add.text(200, 122, 'CLOCK: 0.00s  (60 FPS CONTINUOUS)', { font: 'bold 12px Arial', fill: '#7dd3fc' }).setOrigin(0.5);

        this.rtTrail = this.add.graphics();
        this.rtHero = this.add.image(110, 270, 'monsters', 'hero-warrior').setScale(0.52);
        this.rtEnemy = this.add.image(290, 360, 'monsters', 'ogre').setScale(0.52);
        this.rtTarget = { x: 110, y: 270 };
        this.rtShots = [];
        this.rtShotTimer = 0;

        //  RIGHT PANEL: TURN-BASED (discrete steps)
        this.add.rectangle(600, 82, 340, 40, 0x713f12, 0.9).setStrokeStyle(2, 0xfbbf24);
        this.add.text(600, 82, 'TURN-BASED  (WORLD WAITS FOR YOU)', { font: 'bold 14px Arial', fill: '#fef3c7' }).setOrigin(0.5);

        this.turnText = this.add.text(600, 122, 'TURN 1  —  YOUR TURN', { font: 'bold 14px Arial', fill: '#4ade80' }).setOrigin(0.5);

        //  6 x 5 tactical grid on the right
        this.cell = 54;
        this.gridX = 438;
        this.gridY = 165;
        this.gridGfx = this.add.graphics();

        this.tbHeroCell = { c: 1, r: 2 };
        this.tbEnemyCell = { c: 4, r: 2 };
        this.tbTurn = 1;
        this.tbPhase = 'PLAYER';
        this.autoDemoTimer = 0;

        const hp = this.cellToXY(this.tbHeroCell);
        const ep = this.cellToXY(this.tbEnemyCell);
        this.tbHero = this.add.image(hp.x, hp.y, 'monsters', 'hero-mage').setScale(0.48);
        this.tbEnemy = this.add.image(ep.x, ep.y, 'monsters', 'skeletalwarrior').setScale(0.48);

        //  End Turn button on right side
        const endBtn = this.add.rectangle(600, 474, 165, 34, 0x854d0e, 0.95)
            .setStrokeStyle(2, 0xfbbf24)
            .setInteractive({ useHandCursor: true });
        this.add.text(600, 474, 'END TURN (SPACE)', { font: 'bold 13px Arial', fill: '#fef08a' }).setOrigin(0.5);
        endBtn.on('pointerdown', () => this.finishPlayerTurn());

        //  Sparks
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow' ],
            speed: { min: 40, max: 140 },
            lifespan: 350,
            scale: { start: 0.32, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Input: click left arena to steer RT hero, click right grid to take a turn
        this.input.on('pointerdown', (p) =>
        {
            if (p.x > 30 && p.x < 370 && p.y > 135 && p.y < 495)
            {
                this.rtAuto = false;
                this.rtTarget.x = Phaser.Math.Clamp(p.x, 58, 342);
                this.rtTarget.y = Phaser.Math.Clamp(p.y, 165, 465);
            }
            else if (this.tbPhase === 'PLAYER')
            {
                const c = Math.floor((p.x - this.gridX) / this.cell);
                const r = Math.floor((p.y - this.gridY) / this.cell);
                if (c >= 0 && c < 6 && r >= 0 && r < 5)
                {
                    const dist = Math.abs(c - this.tbHeroCell.c) + Math.abs(r - this.tbHeroCell.r);
                    if (dist >= 1 && dist <= 2 && !(c === this.tbEnemyCell.c && r === this.tbEnemyCell.r))
                    {
                        this.tbAuto = false;
                        this.moveTurnHero(c, r);
                    }
                }
            }
        });

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.tbAuto = false;
            this.finishPlayerTurn();
        });

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.9).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'LEFT: Click Arena to Move in Real-Time  |  RIGHT: Click Highlighted Tile or SPACE to Step Turns', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.rtAuto = true;
        this.tbAuto = true;
        this.elapsed = 0;
        this.drawTurnGrid();
        //  Spawn initial real-time shots so the left panel is immediately dynamic
        this.spawnRtShots();
    }

    cellToXY (cell)
    {
        return {
            x: this.gridX + cell.c * this.cell + this.cell * 0.5,
            y: this.gridY + cell.r * this.cell + this.cell * 0.5
        };
    }

    drawTurnGrid ()
    {
        this.gridGfx.clear();
        for (let c = 0; c < 6; c++)
        {
            for (let r = 0; r < 5; r++)
            {
                const x = this.gridX + c * this.cell;
                const y = this.gridY + r * this.cell;
                const dist = Math.abs(c - this.tbHeroCell.c) + Math.abs(r - this.tbHeroCell.r);
                const reachable = this.tbPhase === 'PLAYER' && dist >= 1 && dist <= 2 && !(c === this.tbEnemyCell.c && r === this.tbEnemyCell.r);
                this.gridGfx.fillStyle(reachable ? 0x166534 : 0x0f172a, reachable ? 0.55 : 0.78);
                this.gridGfx.fillRect(x + 2, y + 2, this.cell - 4, this.cell - 4);
                this.gridGfx.lineStyle(1, reachable ? 0x4ade80 : 0x334155, 0.9);
                this.gridGfx.strokeRect(x + 2, y + 2, this.cell - 4, this.cell - 4);
            }
        }
    }

    moveTurnHero (c, r)
    {
        this.tbPhase = 'ANIM';
        this.tbHeroCell = { c, r };
        const pos = this.cellToXY(this.tbHeroCell);
        this.drawTurnGrid();
        this.tweens.add({
            targets: this.tbHero,
            x: pos.x,
            y: pos.y,
            duration: 240,
            ease: 'Quad.easeOut',
            onComplete: () => this.runEnemyTurn()
        });
    }

    finishPlayerTurn ()
    {
        if (this.tbPhase === 'PLAYER')
        {
            this.runEnemyTurn();
        }
    }

    runEnemyTurn ()
    {
        this.tbPhase = 'ENEMY';
        this.turnText.setText(`TURN ${this.tbTurn}  —  ENEMY TURN`).setColor('#f87171');
        this.drawTurnGrid();

        this.time.delayedCall(380, () =>
        {
            const dc = Math.sign(this.tbHeroCell.c - this.tbEnemyCell.c);
            const dr = Math.sign(this.tbHeroCell.r - this.tbEnemyCell.r);
            const nc = Phaser.Math.Clamp(this.tbEnemyCell.c + (dc !== 0 ? dc : 0), 0, 5);
            const nr = Phaser.Math.Clamp(this.tbEnemyCell.r + (dc === 0 ? dr : 0), 0, 4);
            if (!(nc === this.tbHeroCell.c && nr === this.tbHeroCell.r))
            {
                this.tbEnemyCell = { c: nc, r: nr };
            }
            const pos = this.cellToXY(this.tbEnemyCell);
            this.tweens.add({
                targets: this.tbEnemy,
                x: pos.x,
                y: pos.y,
                duration: 260,
                ease: 'Quad.easeOut',
                onComplete: () =>
                {
                    this.tbTurn++;
                    this.tbPhase = 'PLAYER';
                    this.turnText.setText(`TURN ${this.tbTurn}  —  YOUR TURN`).setColor('#4ade80');
                    this.drawTurnGrid();
                }
            });
        });
    }

    spawnRtShots ()
    {
        const a1 = Phaser.Math.Angle.Between(this.rtHero.x, this.rtHero.y, this.rtEnemy.x, this.rtEnemy.y);
        const s1 = this.add.image(this.rtHero.x, this.rtHero.y, 'orbBlue').setScale(0.75);
        s1.vx = Math.cos(a1) * 190;
        s1.vy = Math.sin(a1) * 190;
        this.rtShots.push(s1);

        const s2 = this.add.image(this.rtEnemy.x, this.rtEnemy.y, 'orbRed').setScale(0.75);
        s2.vx = -Math.cos(a1) * 165;
        s2.vy = -Math.sin(a1) * 165;
        this.rtShots.push(s2);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.elapsed += dt;
        this.rtTimerText.setText(`CLOCK: ${this.elapsed.toFixed(2)}s  (60 FPS CONTINUOUS)`);

        //  Left: continuous real-time motion
        if (this.rtAuto)
        {
            this.rtTarget.x = 135 + Math.cos(this.elapsed * 1.8) * 65;
            this.rtTarget.y = 265 + Math.sin(this.elapsed * 2.4) * 70;
        }
        this.rtHero.x = Phaser.Math.Linear(this.rtHero.x, this.rtTarget.x, Math.min(1, dt * 6));
        this.rtHero.y = Phaser.Math.Linear(this.rtHero.y, this.rtTarget.y, Math.min(1, dt * 6));

        this.rtEnemy.x = 265 + Math.sin(this.elapsed * 1.5) * 62;
        this.rtEnemy.y = 355 + Math.cos(this.elapsed * 2.1) * 75;

        this.rtTrail.clear();
        this.rtTrail.lineStyle(2, 0x38bdf8, 0.35);
        this.rtTrail.strokeCircle(135, 265, 65);

        this.rtShotTimer += dt;
        if (this.rtShotTimer > 0.75)
        {
            this.rtShotTimer = 0;
            this.spawnRtShots();
        }

        for (let i = this.rtShots.length - 1; i >= 0; i--)
        {
            const s = this.rtShots[i];
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            if (s.x < 36 || s.x > 364 || s.y < 140 || s.y > 490)
            {
                this.sparks.explode(5, s.x, s.y);
                s.destroy();
                this.rtShots.splice(i, 1);
            }
        }

        //  Right: gentle auto-demo stepping every 2.2s if user hasn't clicked
        if (this.tbAuto && this.tbPhase === 'PLAYER')
        {
            this.autoDemoTimer += dt;
            if (this.autoDemoTimer > 2.0)
            {
                this.autoDemoTimer = 0;
                const nc = this.tbHeroCell.c === 1 ? 2 : 1;
                const nr = this.tbHeroCell.r === 2 ? 1 : 2;
                this.moveTurnHero(nc, nr);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
