class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky4.png');
        this.load.image('mountains', 'assets/skies/mountains-tile.png');
        this.load.image('platform', 'assets/sprites/platform.png');
        this.load.spritesheet('hero', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'sky');
        this.add.tileSprite(400, 360, 800, 260, 'mountains').setAlpha(0.8);

        //  Ground floor (extends cleanly to bottom edge)
        this.add.rectangle(400, 542, 800, 120, 0x4d321c);
        this.add.rectangle(400, 484, 800, 18, 0x22c55e);

        //  Title
        this.add.text(400, 26, 'Collectibles', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top Collection HUD with individual star slots
        this.add.rectangle(400, 82, 740, 56, 0x0f172a, 0.88).setStrokeStyle(2, 0xfacc15);
        this.add.image(70, 82, 'star').setScale(0.36);
        this.countText = this.add.text(102, 82, '0 / 8 STARS', {
            font: 'bold 22px Arial',
            fill: '#fde047'
        }).setOrigin(0, 0.5);

        this.hudSlots = [];
        for (let i = 0; i < 8; i++)
        {
            const slot = this.add.image(330 + i * 44, 82, 'star').setScale(0.3);
            slot.setTint(0x334155).setTintMode(Phaser.TintModes.FILL).setAlpha(0.75);
            this.hudSlots.push(slot);
        }

        const resetBtn = this.add.rectangle(712, 82, 92, 32, 0x1e293b)
            .setStrokeStyle(2, 0x64748b)
            .setInteractive({ useHandCursor: true });
        this.add.text(712, 82, 'RESET', { font: 'bold 13px Arial', fill: '#e2e8f0' }).setOrigin(0.5);
        resetBtn.on('pointerdown', () => this.resetLevel());

        //  Tiered level platforms
        this.platforms = [
            { x: 145, y: 405, w: 190 },
            { x: 400, y: 340, w: 200 },
            { x: 655, y: 405, w: 190 },
            { x: 245, y: 245, w: 180 },
            { x: 555, y: 245, w: 180 }
        ];
        for (const p of this.platforms)
        {
            this.add.image(p.x, p.y, 'platform').setDisplaySize(p.w, 18).setTint(0x4ade80);
        }

        //  Star spawn positions scattered across platforms & ground
        this.starCoords = [
            { x: 110, y: 364 },
            { x: 195, y: 204 },
            { x: 300, y: 204 },
            { x: 400, y: 298 },
            { x: 515, y: 204 },
            { x: 605, y: 204 },
            { x: 685, y: 364 },
            { x: 400, y: 444 }
        ];

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            speed: { min: 70, max: 210 },
            lifespan: 500,
            scale: { start: 0.36, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('hero', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });
            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'hero', frame: 4 } ],
                frameRate: 20
            });
            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('hero', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        this.hero = this.add.sprite(110, 380, 'hero', 4).setScale(1.05);
        this.stars = [];
        this.collected = 0;
        this.autoDemo = true;
        this.targetPos = null;
        this.completeBanner = null;

        this.resetLevel();

        //  Pre-collect first 2 stars so HUD immediately displays partial progress
        this.collectStar(this.stars[0], true);
        this.collectStar(this.stars[1], true);
        this.hero.setPosition(235, 222);

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'WASD / Arrows to Move  |  Click Any Star to Leap & Collect  |  Find All 8 Stars', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
    }

    resetLevel ()
    {
        for (const s of this.stars)
        {
            s.destroy();
        }
        this.stars = [];
        this.collected = 0;
        this.targetPos = null;

        if (this.completeBanner)
        {
            this.completeBanner.destroy();
            this.completeBanner = null;
        }

        for (const slot of this.hudSlots)
        {
            slot.setTint(0x334155).setTintMode(Phaser.TintModes.FILL).setAlpha(0.75).setScale(0.3);
        }

        this.starCoords.forEach((pt, idx) =>
        {
            const star = this.add.image(pt.x, pt.y, 'star').setScale(0.42).setInteractive({ useHandCursor: true });
            star.setData('baseY', pt.y);
            star.setData('phase', idx * 0.8);
            star.setData('collected', false);
            star.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.targetPos = { x: star.x, y: star.y };
            });
            this.stars.push(star);
        });

        this.hero.setPosition(90, 456);
        this.hero.anims.play('dude-turn');
        this.countText.setText('0 / 8 STARS').setColor('#fde047');
    }

    collectStar (star, instant)
    {
        if (!star || star.getData('collected'))
        {
            return;
        }

        star.setData('collected', true);
        const slotIdx = this.collected;
        this.collected++;
        this.countText.setText(`${this.collected} / 8 STARS`);

        const slot = this.hudSlots[slotIdx];
        if (instant)
        {
            star.setVisible(false);
            slot.clearTint().setAlpha(1);
            return;
        }

        this.sparks.explode(16, star.x, star.y);

        //  Fly collected star up to its HUD counter slot
        this.tweens.add({
            targets: star,
            x: slot.x,
            y: slot.y,
            scale: 0.3,
            angle: 360,
            duration: 460,
            ease: 'Cubic.easeInOut',
            onComplete: () =>
            {
                star.setVisible(false);
                slot.clearTint().setAlpha(1);
                this.tweens.add({
                    targets: slot,
                    scale: { from: 0.45, to: 0.3 },
                    duration: 200,
                    ease: 'Back.easeOut'
                });
            }
        });

        if (this.collected === 8)
        {
            this.countText.setColor('#4ade80');
            this.completeBanner = this.add.text(400, 148, '★  ALL COLLECTIBLES FOUND!  ★', {
                font: 'bold 26px Arial',
                fill: '#4ade80',
                stroke: '#000000',
                strokeThickness: 5
            }).setOrigin(0.5);

            if (this.autoDemo)
            {
                this.time.delayedCall(1500, () => this.resetLevel());
            }
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        //  Bob & shimmer remaining stars
        for (const s of this.stars)
        {
            if (!s.getData('collected'))
            {
                s.y = s.getData('baseY') + Math.sin(time * 0.004 + s.getData('phase')) * 7;
                s.angle = Math.sin(time * 0.003 + s.getData('phase')) * 12;
            }
        }

        //  Manual keyboard movement
        let mx = 0;
        let my = 0;
        if (this.cursors.left.isDown || this.wasd.A.isDown) mx -= 1;
        if (this.cursors.right.isDown || this.wasd.D.isDown) mx += 1;
        if (this.cursors.up.isDown || this.wasd.W.isDown) my -= 1;
        if (this.cursors.down.isDown || this.wasd.S.isDown) my += 1;

        let animDir = 0;

        if (mx !== 0 || my !== 0)
        {
            this.autoDemo = false;
            this.targetPos = null;
            this.hero.x = Phaser.Math.Clamp(this.hero.x + mx * 280 * dt, 40, 760);
            this.hero.y = Phaser.Math.Clamp(this.hero.y + my * 280 * dt, 145, 456);
            animDir = mx;
        }
        else if (this.targetPos)
        {
            const dx = this.targetPos.x - this.hero.x;
            const dy = this.targetPos.y - this.hero.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 8)
            {
                this.hero.x += (dx / dist) * 320 * dt;
                this.hero.y += (dy / dist) * 320 * dt;
                if (Math.abs(dx) > 4)
                {
                    animDir = Math.sign(dx);
                }
            }
            else
            {
                this.targetPos = null;
            }
        }
        else if (this.autoDemo)
        {
            const next = this.stars.find((s) => !s.getData('collected'));
            if (next)
            {
                const dx = next.x - this.hero.x;
                const dy = next.y - this.hero.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 4)
                {
                    this.hero.x += (dx / dist) * 210 * dt;
                    this.hero.y += (dy / dist) * 210 * dt;
                    if (Math.abs(dx) > 4)
                    {
                        animDir = Math.sign(dx);
                    }
                }
            }
        }

        if (animDir < 0)
        {
            this.hero.anims.play('dude-left', true);
        }
        else if (animDir > 0)
        {
            this.hero.anims.play('dude-right', true);
        }
        else
        {
            this.hero.anims.play('dude-turn');
        }

        //  Check pickup proximity
        for (const s of this.stars)
        {
            if (!s.getData('collected') && Phaser.Math.Distance.Between(this.hero.x, this.hero.y, s.x, s.y) < 34)
            {
                this.collectStar(s, false);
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
