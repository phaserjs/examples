class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
        this.load.image('slime', 'assets/sprites/slime.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x4e6485);

        this.center = { x: 400, y: 300 };
        this.portals = [
            { name: 'W1: Forest', x: 165, y: 170, icon: 'mushroom', scale: 0.72, color: 0x4ade80, cleared: true },
            { name: 'W2: Cavern', x: 635, y: 170, icon: 'slime', scale: 1.0, color: 0xf97316, cleared: true },
            { name: 'W3: Cosmos', x: 165, y: 430, icon: 'ufo', scale: 1.8, color: 0x38bdf8, cleared: false },
            { name: 'W4: Crystal', x: 635, y: 430, icon: 'diamond', scale: 1.4, color: 0xc084fc, cleared: false }
        ];

        //  Draw cobblestone radial paths & central hub plaza ring
        this.hubGfx = this.add.graphics();
        this.drawHubFloor();

        this.sparkles = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'green', 'white' ],
            speed: { min: 35, max: 130 },
            scale: { start: 0.42, end: 0 },
            lifespan: 520,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(12);

        //  Create interactive stage portals around the hub
        for (let i = 0; i < this.portals.length; i++)
        {
            const p = this.portals[i];
            p.frame = this.add.rectangle(p.x, p.y, 136, 98, 0x0f172a, 0.9)
                .setStrokeStyle(3, p.cleared ? 0x4ade80 : p.color)
                .setInteractive({ useHandCursor: true });

            this.add.image(p.x, p.y - 8, p.icon).setScale(p.scale).setDepth(3);

            this.add.text(p.x, p.y + 34, p.name, {
                fontFamily: 'Arial',
                fontSize: '13px',
                fontStyle: 'bold',
                color: '#f8fafc'
            }).setOrigin(0.5).setDepth(4);

            p.badge = this.add.text(p.x, p.y - 62, '', {
                fontFamily: 'monospace',
                fontSize: '12px',
                fontStyle: 'bold',
                backgroundColor: '#0b1220dd',
                padding: { x: 8, y: 3 }
            }).setOrigin(0.5).setDepth(5);

            p.starIcon = this.add.image(p.x + 52, p.y - 34, 'star').setScale(0.28).setDepth(5);

            p.frame.on('pointerdown', () =>
            {
                this.manual = true;
                this.walkToPortal(i);
            });
        }

        //  Central Hub progress badge
        this.progressText = this.add.text(400, 300, '', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#ffd166',
            align: 'center'
        }).setOrigin(0.5).setDepth(4);

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('player', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });
            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'player', frame: 4 } ],
                frameRate: 20
            });
            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('player', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        this.player = this.add.sprite(400, 300, 'player', 4).setScale(1.25).setDepth(10);
        this.updateHubProgress();

        //  Header & Footer
        this.add.text(400, 26, 'Hub World', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0c1220',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.statusText = this.add.text(400, 62, 'Central Hub Plaza  |  2 / 4 Worlds Cleared', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#7dd3fc',
            backgroundColor: '#0b1220dd',
            padding: { x: 12, y: 4 }
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Click any world portal (or walk with Arrows / WASD) to enter & clear stages', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');

        this.manual = false;
        this.demoIdx = 2;
        this.walkTween = null;

        //  Auto-demo: stride out from the central ring toward W3 right away
        this.walkToPortal(2);
    }

    drawHubFloor ()
    {
        const g = this.hubGfx;
        g.clear();

        //  Radial stone pathways from central hub to all 4 portals
        for (const p of this.portals)
        {
            g.lineStyle(22, 0x1e293b, 0.9);
            g.lineBetween(400, 300, p.x, p.y);
            g.lineStyle(3, p.cleared ? 0x4ade80 : 0x64748b, 0.75);
            g.lineBetween(400, 300, p.x, p.y);
        }

        //  Central hub compass medallion
        g.fillStyle(0x162033, 0.96);
        g.fillCircle(400, 300, 74);
        g.lineStyle(4, 0xffd166, 0.9);
        g.strokeCircle(400, 300, 74);
        g.lineStyle(1.5, 0x64748b, 0.6);
        g.strokeCircle(400, 300, 58);
    }

    updateHubProgress ()
    {
        let clearedCount = 0;
        for (const p of this.portals)
        {
            if (p.cleared) clearedCount++;
            p.frame.setStrokeStyle(3, p.cleared ? 0x4ade80 : p.color);
            p.badge.setText(p.cleared ? '★ CLEARED' : 'OPEN PORTAL')
                .setColor(p.cleared ? '#4ade80' : '#fbbf24');
            p.starIcon.setVisible(p.cleared);
        }
        this.progressText.setText(`HUB\n${clearedCount} / ${this.portals.length} ★`);
        this.drawHubFloor();
    }

    walkToPortal (idx)
    {
        if (this.walkTween) this.walkTween.stop();

        const p = this.portals[idx];
        this.statusText.setText(`Heading from Hub → ${p.name}...`).setColor('#7dd3fc');
        this.playDirectionAnim(p.x - this.player.x);

        this.walkTween = this.tweens.add({
            targets: this.player,
            x: p.x,
            y: p.y + 8,
            duration: 1100,
            ease: 'Sine.InOut',
            onComplete: () =>
            {
                p.cleared = true;
                this.sparkles.explode(18, p.x, p.y);
                this.updateHubProgress();
                this.player.anims.play('dude-turn', true);
                this.statusText.setText(`Cleared ${p.name}! Returning to Central Hub...`).setColor('#4ade80');

                this.walkTween = this.tweens.add({
                    targets: this.player,
                    x: this.center.x,
                    y: this.center.y,
                    delay: 350,
                    duration: 950,
                    ease: 'Sine.InOut',
                    onStart: () => this.playDirectionAnim(this.center.x - this.player.x),
                    onComplete: () =>
                    {
                        this.walkTween = null;
                        this.player.anims.play('dude-turn', true);
                        if (!this.manual)
                        {
                            this.demoIdx = (this.demoIdx + 1) % this.portals.length;
                            if (this.demoIdx === 0)
                            {
                                this.portals[2].cleared = false;
                                this.portals[3].cleared = false;
                                this.demoIdx = 2;
                                this.updateHubProgress();
                            }
                            this.time.delayedCall(300, () =>
                            {
                                if (!this.manual) this.walkToPortal(this.demoIdx);
                            });
                        }
                    }
                });
            }
        });
    }

    playDirectionAnim (dx)
    {
        if (dx < -4)
        {
            this.player.anims.play('dude-left', true);
        }
        else if (dx > 4)
        {
            this.player.anims.play('dude-right', true);
        }
        else
        {
            this.player.anims.play('dude-turn', true);
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        let vx = 0;
        let vy = 0;

        if (this.cursors.left.isDown || this.wasd.A.isDown) vx = -1;
        else if (this.cursors.right.isDown || this.wasd.D.isDown) vx = 1;
        if (this.cursors.up.isDown || this.wasd.W.isDown) vy = -1;
        else if (this.cursors.down.isDown || this.wasd.S.isDown) vy = 1;

        if (vx !== 0 || vy !== 0)
        {
            this.manual = true;
            if (this.walkTween)
            {
                this.walkTween.stop();
                this.walkTween = null;
            }
            if (vx !== 0 && vy !== 0)
            {
                const inv = 1 / Math.SQRT2;
                vx *= inv;
                vy *= inv;
            }
            this.player.x = Phaser.Math.Clamp(this.player.x + vx * 230 * dt, 70, 730);
            this.player.y = Phaser.Math.Clamp(this.player.y + vy * 230 * dt, 100, 520);

            if (vx < -0.1)
            {
                this.player.anims.play('dude-left', true);
            }
            else if (vx > 0.1)
            {
                this.player.anims.play('dude-right', true);
            }
            else
            {
                this.player.anims.play('dude-turn', true);
            }

            for (const p of this.portals)
            {
                if (!p.cleared && Phaser.Math.Distance.Between(this.player.x, this.player.y, p.x, p.y) < 52)
                {
                    p.cleared = true;
                    this.sparkles.explode(18, p.x, p.y);
                    this.updateHubProgress();
                    this.statusText.setText(`Cleared ${p.name}! Hub updated.`).setColor('#4ade80');
                }
            }
        }
        else if (this.manual && !this.walkTween)
        {
            this.player.anims.play('dude-turn', true);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#161f30',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
