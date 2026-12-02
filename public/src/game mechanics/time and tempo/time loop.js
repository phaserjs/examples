class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('gem', 'assets/sprites/gem.png');
        this.load.image('saw', 'assets/sprites/saw.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 520, 800, 160, 0x0f172a, 0.94);
        this.add.rectangle(400, 442, 800, 5, 0x6366f1);

        //  Title
        this.add.text(400, 26, 'Time Loop', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top-left: ITEMS (resets every loop) vs KNOWLEDGE (carries over!)
        this.add.rectangle(165, 92, 270, 62, 0x1e1b2e, 0.92).setStrokeStyle(2, 0xf87171);
        this.add.text(44, 70, 'ITEMS  (LOST ON LOOP RESET)', { font: 'bold 11px Arial', fill: '#fca5a5' });
        this.itemsText = this.add.text(44, 94, 'Gem x1  (Temporary)', { font: 'bold 15px Arial', fill: '#f8fafc' });

        this.add.rectangle(465, 92, 290, 62, 0x1e1b2e, 0.92).setStrokeStyle(2, 0xfacc15);
        this.add.text(334, 70, 'KNOWLEDGE  (KEPT ACROSS LOOPS)', { font: 'bold 11px Arial', fill: '#fde047' });
        this.knowledgeText = this.add.text(334, 94, '1. Trap Spot   2. ???', { font: 'bold 14px Arial', fill: '#fde047' });

        //  Top-right: Circular Doom / Loop Clock
        this.clockX = 716;
        this.clockY = 104;
        this.clockGfx = this.add.graphics();
        this.loopLabel = this.add.text(716, 160, 'LOOP #2', {
            font: 'bold 15px Arial',
            fill: '#c084fc',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);
        this.clockSeconds = this.add.text(716, 104, '6.5s', { font: 'bold 16px Arial', fill: '#ffffff' }).setOrigin(0.5);

        //  Rewind button
        const rwBtn = this.add.rectangle(716, 194, 118, 28, 0x3b0764, 0.95)
            .setStrokeStyle(2, 0xc084fc)
            .setInteractive({ useHandCursor: true });
        this.add.text(716, 194, 'Rewind (R)', { font: 'bold 12px Arial', fill: '#f3e8ff' }).setOrigin(0.5);
        rwBtn.on('pointerdown', () => this.triggerLoopReset());

        //  World elements along the ruin track (y = 442)
        this.groundY = 442;
        this.gem = this.add.image(200, this.groundY - 34, 'gem').setScale(0.5);
        this.saw = this.add.image(345, this.groundY - 18, 'saw').setScale(0.42);
        this.trapMarker = this.add.text(345, 210, '! KNOWN TRAP\nAUTO-VAULT', {
            font: 'bold 13px Arial',
            fill: '#fde047',
            align: 'center',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.gate = this.add.image(525, this.groundY - 46, 'crate').setScale(1.1, 1.45).setTint(0x818cf8);
        this.gateMarker = this.add.text(525, this.groundY - 114, 'LOCKED VAULT\nCODE: ???', {
            font: 'bold 12px Arial',
            fill: '#fca5a5',
            align: 'center',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.vaultStar = this.add.image(685, this.groundY - 42, 'star').setScale(0.44);
        this.tweens.add({ targets: this.vaultStar, y: this.groundY - 54, duration: 850, yoyo: true, repeat: -1 });

        //  Knight animations
        this.anims.create({
            key: 'run',
            frames: this.anims.generateFrameNames('knight', { prefix: 'run/frame', start: 0, end: 7, zeroPad: 4 }),
            frameRate: 13,
            repeat: -1
        });
        this.knight = this.add.sprite(110, this.groundY, 'knight', 'run/frame0000').setOrigin(0.5, 1).setScale(2.2);
        this.knight.play('run');

        //  Flash overlay for dramatic time rewind
        this.flash = this.add.rectangle(400, 300, 800, 600, 0xffffff, 0).setDepth(20);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'white' ],
            speed: { min: 60, max: 190 },
            lifespan: 500,
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(15);

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.92).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'ARROWS to Move  |  SPACE to Jump  |  R to Rewind  |  Notice Items Reset Each Loop, Knowledge Persists!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyR = this.input.keyboard.addKey('R');
        this.input.keyboard.on('keydown', () => { this.autoDemo = false; });

        //  Start on Loop #2 with Trap Knowledge already persisted so mechanics read immediately!
        this.loopCount = 2;
        this.loopDuration = 7.5;
        this.knownTrap = true;
        this.knownCode = false;
        this.autoDemo = true;
        this.resetWorldState(true);
    }

    resetWorldState (preAdvance)
    {
        this.loopRemaining = preAdvance ? 6.6 : this.loopDuration;
        this.tempGems = preAdvance ? 1 : 0;
        this.gateOpened = false;
        this.vy = 0;
        this.onGround = true;

        this.knight.setPosition(preAdvance ? 235 : 95, this.groundY);
        this.gem.setVisible(!preAdvance);
        this.gate.setAlpha(1).setY(this.groundY - 46);
        this.refreshHud();
    }

    refreshHud ()
    {
        this.loopLabel.setText(`LOOP #${this.loopCount}`);
        this.itemsText.setText(this.tempGems > 0 ? `Gem x${this.tempGems}  (Resets at 0s)` : 'Empty  (Reset by Loop!)')
            .setColor(this.tempGems > 0 ? '#f8fafc' : '#f87171');

        const k1 = this.knownTrap ? '[✓] Trap Spot' : '[?] ???';
        const k2 = this.knownCode ? '[✓] Code: 42' : '[?] ???';
        this.knowledgeText.setText(`${k1}    ${k2}`);

        this.trapMarker.setVisible(this.knownTrap);
        this.gateMarker.setText(this.knownCode ? '! CODE 42 KNOWN\nAUTO-UNLOCK' : 'LOCKED VAULT\nCODE: ???')
            .setColor(this.knownCode ? '#4ade80' : '#fca5a5');
    }

    triggerLoopReset ()
    {
        this.loopCount++;
        this.flash.setAlpha(0.9);
        this.tweens.add({ targets: this.flash, alpha: 0, duration: 550, ease: 'Cubic.easeOut' });
        this.resetWorldState(false);

        const banner = this.add.text(400, 225, `TIME REWOUND -> LOOP #${this.loopCount}\nITEMS LOST, KNOWLEDGE KEPT!`, {
            font: 'bold 24px Arial',
            fill: '#e9d5ff',
            align: 'center',
            stroke: '#3b0764',
            strokeThickness: 6
        }).setOrigin(0.5).setDepth(18);
        this.tweens.add({ targets: banner, y: 185, alpha: 0, duration: 1400, onComplete: () => banner.destroy() });
    }

    drawLoopClock ()
    {
        const g = this.clockGfx;
        g.clear();
        const pct = this.loopRemaining / this.loopDuration;

        g.fillStyle(0x1e1b2e, 0.92);
        g.fillCircle(this.clockX, this.clockY, 42);
        g.lineStyle(6, 0x334155, 1);
        g.strokeCircle(this.clockX, this.clockY, 36);

        const col = pct < 0.3 ? 0xef4444 : 0xc084fc;
        g.lineStyle(6, col, 1);
        g.beginPath();
        g.arc(this.clockX, this.clockY, 36, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2, false);
        g.strokePath();

        this.clockSeconds.setText(`${this.loopRemaining.toFixed(1)}s`).setColor(pct < 0.3 ? '#f87171' : '#ffffff');
    }

    update (time, delta)
    {
        if (Phaser.Input.Keyboard.JustDown(this.keyR))
        {
            this.triggerLoopReset();
            return;
        }

        const dt = delta / 1000;
        this.saw.angle += 240 * dt;

        //  Tick loop countdown
        this.loopRemaining -= dt;
        if (this.loopRemaining <= 0)
        {
            this.triggerLoopReset();
            return;
        }
        this.drawLoopClock();

        //  Movement (auto-demo advances forward using accumulated knowledge)
        let vx = 0;
        if (this.autoDemo)
        {
            vx = 145;
            if (this.knownTrap && this.onGround && this.knight.x > 280 && this.knight.x < 312)
            {
                this.vy = -490;
                this.onGround = false;
            }
        }
        else
        {
            if (this.cursors.left.isDown)
            {
                vx = -190;
            }
            else if (this.cursors.right.isDown)
            {
                vx = 190;
            }
            if ((this.cursors.up.isDown || this.cursors.space.isDown) && this.onGround)
            {
                this.vy = -510;
                this.onGround = false;
            }
        }

        const nextX = Phaser.Math.Clamp(this.knight.x + vx * dt, 55, 730);
        if (!this.gateOpened && nextX > 480)
        {
            if (this.knownCode)
            {
                this.gateOpened = true;
                this.sparks.explode(18, this.gate.x, this.gate.y);
                this.tweens.add({ targets: this.gate, y: this.groundY - 140, alpha: 0, duration: 350 });
            }
            else
            {
                this.knownCode = true;
                this.refreshHud();
                this.sparks.explode(16, this.gate.x, this.gate.y);
                const pop = this.add.text(this.gate.x, this.gate.y - 72, 'LEARNED CODE: 42!\n(KEPT NEXT LOOP)', {
                    font: 'bold 14px Arial',
                    fill: '#fde047',
                    align: 'center',
                    stroke: '#000000',
                    strokeThickness: 4
                }).setOrigin(0.5);
                this.tweens.add({ targets: pop, y: pop.y - 34, alpha: 0, duration: 1100, onComplete: () => pop.destroy() });
                this.knight.x = 478;
            }
        }
        else
        {
            this.knight.x = nextX;
        }
        if (vx !== 0)
        {
            this.knight.setFlipX(vx < 0);
        }

        //  Gravity
        if (!this.onGround)
        {
            this.vy += 1280 * dt;
            this.knight.y += this.vy * dt;
            if (this.knight.y >= this.groundY)
            {
                this.knight.y = this.groundY;
                this.vy = 0;
                this.onGround = true;
            }
        }

        //  Collect temporary gem (will disappear next loop!)
        if (this.gem.visible && Math.abs(this.knight.x - this.gem.x) < 34)
        {
            this.gem.setVisible(false);
            this.tempGems++;
            this.sparks.explode(10, this.gem.x, this.gem.y);
            this.refreshHud();
        }

        //  Reached time vault goal
        if (this.gateOpened && Math.abs(this.knight.x - this.vaultStar.x) < 38)
        {
            this.sparks.explode(26, this.vaultStar.x, this.vaultStar.y);
            this.knownCode = false;
            this.triggerLoopReset();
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
