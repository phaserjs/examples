class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/deep-space.jpg');
        this.load.image('ship', 'assets/sprites/xenon2_ship.png');
        this.load.image('orbB', 'assets/sprites/orb-blue.png');
        this.load.image('orbG', 'assets/sprites/orb-green.png');
        this.load.image('mine', 'assets/sprites/spikedball.png');
        this.load.atlas('darkui', 'assets/ui/dark-ui.png', 'assets/ui/dark-ui.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bg = this.add.tileSprite(400, 300, 800, 600, 'bg');
        this.add.grid(400, 345, 740, 360, 40, 40, 0x0f172a, 0.35, 0x1e3a5f, 0.45);

        //  Title
        this.add.text(400, 26, 'Combo Multiplier', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top HUD: Score, Giant Multiplier Badge, Combo Decay Bar
        this.add.rectangle(400, 108, 740, 96, 0x0f172a, 0.9).setStrokeStyle(2, 0x334155);

        this.add.text(68, 78, 'SCORE', { font: 'bold 13px Arial', fill: '#94a3b8' });
        this.scoreText = this.add.text(68, 100, '1,250', { font: 'bold 30px Arial', fill: '#f8fafc' });

        this.multText = this.add.text(400, 96, 'x4', {
            font: 'bold 54px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5);

        this.add.text(400, 134, 'STREAK TIMER', { font: 'bold 11px Arial', fill: '#94a3b8' }).setOrigin(0.5);
        this.add.image(400, 147, 'darkui', 'track-empty').setDisplaySize(240, 12);
        this.timerBar = this.add.image(280, 147, 'darkui', 'track-rainbow').setOrigin(0, 0.5).setDisplaySize(195, 12);

        //  Interactive "Take Hit" test button
        const hitBtn = this.add.rectangle(680, 108, 148, 44, 0x991b1b, 0.95)
            .setStrokeStyle(2, 0xf87171)
            .setInteractive({ useHandCursor: true });
        this.add.text(680, 108, 'TAKE HIT (H)', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        hitBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.takeHit();
        });

        //  Arena entities
        this.ship = this.add.image(400, 472, 'ship').setScale(1.1);
        this.beam = this.add.graphics();
        this.targets = [];
        this.mines = [];

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'green', 'white' ],
            speed: { min: 90, max: 240 },
            lifespan: 500,
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.redFlash = this.add.rectangle(400, 300, 800, 600, 0xef4444, 0).setDepth(20);

        //  Pre-seed an exciting x4 streak so the thumbnail immediately shows an active multiplier
        this.score = 1250;
        this.multiplier = 4;
        this.comboTimer = 2.6;
        this.maxComboTime = 3.2;
        this.autoDemo = true;
        this.autoTimer = 0.25;
        this.demoHits = 0;

        for (let i = 0; i < 7; i++)
        {
            this.spawnTarget();
        }
        for (let i = 0; i < 2; i++)
        {
            this.spawnMine(160 + i * 480, 260 + i * 90);
        }

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Click Orbs to Build Multiplier (x1 → x8)  |  Click Red Mines or Press H to Break Combo', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.keyH = this.input.keyboard.addKey('H');
        this.updateMultiplierUI();
    }

    spawnTarget ()
    {
        const x = Phaser.Math.Between(90, 710);
        const y = Phaser.Math.Between(195, 420);
        const key = Math.random() < 0.5 ? 'orbB' : 'orbG';
        const orb = this.add.image(x, y, key).setScale(1.65).setInteractive({ useHandCursor: true });
        orb.setData('vx', Phaser.Math.Between(-75, 75) || 55);
        orb.setData('vy', Phaser.Math.Between(-55, 55) || 40);
        orb.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.destroyTarget(orb);
        });
        this.targets.push(orb);
    }

    spawnMine (x, y)
    {
        const mine = this.add.image(x, y, 'mine').setScale(0.45).setTint(0xf87171).setInteractive({ useHandCursor: true });
        mine.setData('vx', Phaser.Math.Between(-65, 65) || 45);
        mine.setData('vy', Phaser.Math.Between(-45, 45) || -40);
        mine.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.takeHit();
        });
        this.mines.push(mine);
    }

    destroyTarget (orb)
    {
        const idx = this.targets.indexOf(orb);
        if (idx === -1)
        {
            return;
        }

        //  Draw brief laser line from ship to orb
        this.beam.clear();
        this.beam.lineStyle(4, 0x38bdf8, 0.9);
        this.beam.lineBetween(this.ship.x, this.ship.y - 20, orb.x, orb.y);
        this.time.delayedCall(120, () => this.beam.clear());

        this.multiplier = Math.min(8, this.multiplier + 1);
        this.comboTimer = this.maxComboTime;
        const pts = 50 * this.multiplier;
        this.score += pts;
        this.scoreText.setText(this.score.toLocaleString());

        this.sparks.explode(18, orb.x, orb.y);
        const pop = this.add.text(orb.x, orb.y, `+${pts} (x${this.multiplier})`, {
            font: 'bold 18px Arial',
            fill: this.getMultColor(),
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.tweens.add({
            targets: pop,
            y: orb.y - 42,
            alpha: 0,
            duration: 750,
            onComplete: () => pop.destroy()
        });

        orb.destroy();
        this.targets.splice(idx, 1);
        this.spawnTarget();
        this.updateMultiplierUI();
    }

    takeHit ()
    {
        this.multiplier = 1;
        this.comboTimer = 0;
        this.updateMultiplierUI();

        this.cameras.main.shake(180, 0.012);
        this.redFlash.setAlpha(0.38);
        this.tweens.add({ targets: this.redFlash, alpha: 0, duration: 350 });

        const warn = this.add.text(400, 310, 'HIT!  MULTIPLIER RESET TO x1', {
            font: 'bold 28px Arial',
            fill: '#f87171',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5);
        this.tweens.add({
            targets: warn,
            y: 265,
            alpha: 0,
            duration: 1000,
            onComplete: () => warn.destroy()
        });
    }

    getMultColor ()
    {
        const palette = [ '#94a3b8', '#38bdf8', '#4ade80', '#fde047', '#fb923c', '#f472b6', '#c084fc', '#fef08a' ];
        return palette[Math.min(palette.length - 1, this.multiplier - 1)];
    }

    updateMultiplierUI ()
    {
        this.multText.setText(`x${this.multiplier}`).setColor(this.getMultColor());
        const targetScale = 0.85 + this.multiplier * 0.06;
        this.tweens.add({
            targets: this.multText,
            scale: { from: targetScale * 1.28, to: targetScale },
            duration: 200,
            ease: 'Back.easeOut'
        });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.bg.tilePositionY -= 24 * dt;

        if (Phaser.Input.Keyboard.JustDown(this.keyH))
        {
            this.autoDemo = false;
            this.takeHit();
        }

        //  Bounce orbs and spinning mines inside arena
        for (const o of this.targets)
        {
            o.x += o.getData('vx') * dt;
            o.y += o.getData('vy') * dt;
            if (o.x < 60 || o.x > 740) o.setData('vx', -o.getData('vx'));
            if (o.y < 185 || o.y > 435) o.setData('vy', -o.getData('vy'));
        }
        for (const m of this.mines)
        {
            m.x += m.getData('vx') * dt;
            m.y += m.getData('vy') * dt;
            m.angle += 110 * dt;
            if (m.x < 60 || m.x > 740) m.setData('vx', -m.getData('vx'));
            if (m.y < 185 || m.y > 435) m.setData('vy', -m.getData('vy'));
        }

        //  Combo timer decay
        if (this.multiplier > 1)
        {
            this.comboTimer = Math.max(0, this.comboTimer - dt);
            if (this.comboTimer === 0)
            {
                this.multiplier = 1;
                this.updateMultiplierUI();
            }
        }
        const ratio = this.comboTimer / this.maxComboTime;
        this.timerBar.setDisplaySize(Math.max(2, 240 * ratio), 12);

        //  Auto-demo builds streak up to x7, then showcases a hit reset
        if (this.autoDemo)
        {
            this.autoTimer -= dt;
            if (this.autoTimer <= 0 && this.targets.length > 0)
            {
                this.demoHits++;
                if (this.demoHits === 5)
                {
                    this.takeHit();
                    this.demoHits = 0;
                    this.autoTimer = 1.2;
                }
                else
                {
                    this.destroyTarget(this.targets[0]);
                    this.autoTimer = 0.55;
                }
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#090d1a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
